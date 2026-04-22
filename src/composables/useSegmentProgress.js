import { computed, ref } from 'vue'

const APP_MODES = {
  WORK: 'work',
  TEST_THREE_SEGMENTS: 'test_three_segments',
  TEST_START_EMPTY: 'test_start_empty',
}

const currentMode = APP_MODES.TEST_START_EMPTY
const STORAGE_KEY = 'segment_progress_bar_state_v1'
const MOSCOW_TIME_ZONE = 'Europe/Moscow'

const minSeg = 1
const minStep = 1

export function useSegmentProgress() {
  const segments = ref([])
  const totalMinutes = ref(360)
  const selectedSegmentIndex = ref(null)
  const draggingHandleIndex = ref(null)
  const isRunning = ref(false)
  const startTimeInput = ref('')
  const sessionStartTime = ref(null)

  let growthIntervalId = null

  const selectedSegment = computed(() => {
    if (selectedSegmentIndex.value === null) {
      return null
    }

    return segments.value[selectedSegmentIndex.value] ?? null
  })

  const freeSpace = computed(() => {
    return totalMinutes.value - getArrSum()
  })

  const canAddSegment = computed(() => {
    return freeSpace.value >= minSeg
  })

  const canRemoveLastSegment = computed(() => {
    return segments.value.length > 0
  })

  const canStartGrowth = computed(() => {
    if (isRunning.value || freeSpace.value < minStep) {
      return false
    }

    if (segments.value.length > 0) {
      return true
    }

    return shouldCreateFirstSegmentOnStart()
  })

  const sessionStartLabel = computed(() => {
    if (sessionStartTime.value === null) {
      return 'Не начато'
    }

    return formatClockTime(sessionStartTime.value)
  })

  const statusText = computed(() => {
    const runningText = isRunning.value ? 'Идёт' : 'Остановлено'

    if (freeSpace.value >= minSeg) {
      return `Всего: ${formatMinutes(totalMinutes.value)} · Оставшееся время: ${formatMinutes(freeSpace.value)} · Начало сессии: ${sessionStartLabel.value} · ${runningText}`
    }

    return `Всего: ${formatMinutes(totalMinutes.value)} · Оставшееся время: ${formatMinutes(freeSpace.value)}. Нет места для нового сегмента · Начало сессии: ${sessionStartLabel.value} · ${runningText}`
  })

  const selectedSegmentStartLabel = computed(() => {
    if (selectedSegmentIndex.value === null) {
      return ''
    }

    const startMinutes = getSegmentStartMinutes(selectedSegmentIndex.value)
    return getAbsoluteSegmentTime(startMinutes)
  })

  const selectedSegmentEndLabel = computed(() => {
    if (selectedSegmentIndex.value === null || !selectedSegment.value) {
      return ''
    }

    const startMinutes = getSegmentStartMinutes(selectedSegmentIndex.value)
    return getAbsoluteSegmentTime(startMinutes + selectedSegment.value.duration)
  })

  const selectedSegmentDurationLabel = computed(() => {
    if (!selectedSegment.value) {
      return ''
    }

    return formatMinutes(selectedSegment.value.duration)
  })

  const canEditSelectedStartTime = computed(() => {
    return selectedSegmentIndex.value === 0 && sessionStartTime.value !== null
  })

  function init() {
    setupSegmentsForMode()
    syncStartInput()
    renderAfterStateChange()

    document.addEventListener('mousemove', onGlobalPointerMove)
    document.addEventListener('mouseup', stopHandleDrag)
    document.addEventListener('touchmove', onGlobalTouchMove, { passive: false })
    document.addEventListener('touchend', stopHandleDrag)

    if (isRunning.value) {
      startAutoGrowth()
    }
  }

  function cleanup() {
    stopAutoGrowth()

    document.removeEventListener('mousemove', onGlobalPointerMove)
    document.removeEventListener('mouseup', stopHandleDrag)
    document.removeEventListener('touchmove', onGlobalTouchMove)
    document.removeEventListener('touchend', stopHandleDrag)
  }

  function createSegment(type, duration = minSeg) {
    return {
      type,
      duration,
      tasks: [],
    }
  }

  function getTodayMoscowDateString(dateValue = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: MOSCOW_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dateValue)
  }

  function saveState() {
    const payload = {
      dateMoscow: getTodayMoscowDateString(),
      totalMinutes: totalMinutes.value,
      segments: segments.value,
      selectedSegmentIndex: selectedSegmentIndex.value,
      isRunning: isRunning.value,
      sessionStartTime: sessionStartTime.value ? sessionStartTime.value.toISOString() : null,
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }

  function clearStoredState() {
    localStorage.removeItem(STORAGE_KEY)
  }

  function loadState() {
    const rawState = localStorage.getItem(STORAGE_KEY)

    if (!rawState) {
      return false
    }

    try {
      const parsedState = JSON.parse(rawState)
      const todayMoscow = getTodayMoscowDateString()

      if (parsedState.dateMoscow !== todayMoscow) {
        clearStoredState()
        return false
      }

      if (!Array.isArray(parsedState.segments)) {
        clearStoredState()
        return false
      }

      segments.value = parsedState.segments.map((segmentData) => ({
        type: segmentData.type === 'rest' ? 'rest' : 'work',
        duration: typeof segmentData.duration === 'number' ? segmentData.duration : minSeg,
        tasks: Array.isArray(segmentData.tasks)
          ? segmentData.tasks.filter((task) => typeof task === 'string')
          : [],
      }))

      totalMinutes.value = typeof parsedState.totalMinutes === 'number'
        ? parsedState.totalMinutes
        : totalMinutes.value

      selectedSegmentIndex.value = typeof parsedState.selectedSegmentIndex === 'number'
        ? parsedState.selectedSegmentIndex
        : null

      isRunning.value = Boolean(parsedState.isRunning)

      if (typeof parsedState.sessionStartTime === 'string') {
        sessionStartTime.value = new Date(parsedState.sessionStartTime)
      } else {
        sessionStartTime.value = null
      }

      return true
    } catch {
      clearStoredState()
      return false
    }
  }

  function setupSegmentsForMode() {
    if (loadState()) {
      return
    }

    if (currentMode === APP_MODES.TEST_THREE_SEGMENTS) {
      segments.value = [
        createSegment('work', 20),
        createSegment('rest', 20),
        createSegment('work', 30),
      ]
      return
    }

    segments.value = []
  }

  function shouldCreateFirstSegmentOnStart() {
    return currentMode === APP_MODES.TEST_START_EMPTY || currentMode === APP_MODES.WORK
  }

  function getArrSum() {
    return segments.value.reduce((sum, segment) => sum + segment.duration, 0)
  }

  function formatMinutes(totalValue) {
    const hours = Math.floor(totalValue / 60)
    const minutes = totalValue % 60

    if (hours === 0) {
      return `${minutes} min`
    }

    if (minutes === 0) {
      return `${hours} h`
    }

    return `${hours} h ${minutes} min`
  }

  function formatClockTime(dateValue) {
    return dateValue.toLocaleTimeString('ru-RU', {
      timeZone: MOSCOW_TIME_ZONE,
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function formatTimeInputValue(dateValue) {
    return dateValue.toLocaleTimeString('en-GB', {
      timeZone: MOSCOW_TIME_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  function getSegmentStartMinutes(index) {
    let start = 0

    for (let i = 0; i < index; i += 1) {
      start += segments.value[i].duration
    }

    return start
  }

  function getAbsoluteSegmentDate(offsetMinutes) {
    if (sessionStartTime.value === null) {
      return null
    }

    return new Date(sessionStartTime.value.getTime() + offsetMinutes * 60 * 1000)
  }

  function getAbsoluteSegmentTime(offsetMinutes) {
    if (sessionStartTime.value === null) {
      return formatMinutes(offsetMinutes)
    }

    const absoluteTime = getAbsoluteSegmentDate(offsetMinutes)
    return formatClockTime(absoluteTime)
  }

  function syncStartInput() {
    if (canEditSelectedStartTime.value && sessionStartTime.value) {
      startTimeInput.value = formatTimeInputValue(sessionStartTime.value)
      return
    }

    startTimeInput.value = ''
  }

  function renderAfterStateChange() {
    syncStartInput()
    saveState()
  }

  function selectSegment(index) {
    selectedSegmentIndex.value = index
    renderAfterStateChange()
  }

  function clearSelectedSegment() {
    selectedSegmentIndex.value = null
    renderAfterStateChange()
  }

  function applyTotalTime(nextTotalMinutes) {
    const arrSum = getArrSum()

    if (nextTotalMinutes < arrSum) {
      return
    }

    if (nextTotalMinutes < minSeg) {
      return
    }

    totalMinutes.value = nextTotalMinutes
    renderAfterStateChange()
  }

  function getNextSegmentType() {
    if (segments.value.length === 0) {
      return 'work'
    }

    const lastSegment = segments.value[segments.value.length - 1]
    return lastSegment.type === 'work' ? 'rest' : 'work'
  }

  function addSegment() {
    if (freeSpace.value < minSeg) {
      return
    }

    segments.value.push(createSegment(getNextSegmentType(), minSeg))
    selectedSegmentIndex.value = segments.value.length - 1
    renderAfterStateChange()
  }

  function removeLastSegment() {
    if (segments.value.length === 0) {
      return
    }

    segments.value.pop()

    if (
      selectedSegmentIndex.value !== null &&
      selectedSegmentIndex.value >= segments.value.length
    ) {
      selectedSegmentIndex.value = null
    }

    renderAfterStateChange()
  }

  function removeSelectedSegment() {
    if (selectedSegmentIndex.value === null) {
      return
    }

    segments.value.splice(selectedSegmentIndex.value, 1)
    selectedSegmentIndex.value = null
    renderAfterStateChange()
  }

  function addTaskToSelectedSegment(taskText) {
    if (selectedSegmentIndex.value === null || !selectedSegment.value) {
      return
    }

    selectedSegment.value.tasks.push(taskText)
    renderAfterStateChange()
  }

  function removeTaskFromSelectedSegment(taskIndex) {
    if (selectedSegmentIndex.value === null || !selectedSegment.value) {
      return
    }

    selectedSegment.value.tasks.splice(taskIndex, 1)
    renderAfterStateChange()
  }

  function startGrowth() {
    if (!canStartGrowth.value) {
      return
    }

    if (segments.value.length === 0 && shouldCreateFirstSegmentOnStart()) {
      segments.value.push(createSegment('work', minSeg))
      selectedSegmentIndex.value = 0
    }

    if (sessionStartTime.value === null) {
      sessionStartTime.value = new Date()
    }

    isRunning.value = true
    startAutoGrowth()
    renderAfterStateChange()
  }

  function stopGrowth() {
    isRunning.value = false
    stopAutoGrowth()
    renderAfterStateChange()
  }

  function growRightmostSegment() {
    if (freeSpace.value < minStep) {
      stopGrowth()
      return
    }

    const rightmostIndex = segments.value.length - 1
    segments.value[rightmostIndex].duration += minStep
    renderAfterStateChange()
  }

  function startAutoGrowth() {
    stopAutoGrowth()

    growthIntervalId = window.setInterval(() => {
      growRightmostSegment()
    }, 60000)
  }

  function stopAutoGrowth() {
    if (growthIntervalId !== null) {
      clearInterval(growthIntervalId)
      growthIntervalId = null
    }
  }

  function applyFirstSegmentStartTime() {
    if (!canEditSelectedStartTime.value || !startTimeInput.value.includes(':')) {
      return
    }

    const [hoursText, minutesText] = startTimeInput.value.split(':')
    const nextHours = Number(hoursText)
    const nextMinutes = Number(minutesText)

    if (!Number.isFinite(nextHours) || !Number.isFinite(nextMinutes)) {
      return
    }

    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: MOSCOW_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(sessionStartTime.value)

    const year = parts.find((part) => part.type === 'year')?.value
    const month = parts.find((part) => part.type === 'month')?.value
    const day = parts.find((part) => part.type === 'day')?.value

    sessionStartTime.value = new Date(
      `${year}-${month}-${day}T${String(nextHours).padStart(2, '0')}:${String(nextMinutes).padStart(2, '0')}:00+03:00`
    )

    renderAfterStateChange()
  }

  function startHandleDrag(index) {
    draggingHandleIndex.value = index
  }

  function stopHandleDrag() {
    draggingHandleIndex.value = null
  }

  function getPointerClientX(event) {
    if (typeof event.clientX === 'number') {
      return event.clientX
    }

    if (event.touches && event.touches[0]) {
      return event.touches[0].clientX
    }

    if (event.changedTouches && event.changedTouches[0]) {
      return event.changedTouches[0].clientX
    }

    return null
  }

  function applyHandleMovement(clientX) {
    if (draggingHandleIndex.value === null || clientX === null) {
      return
    }

    const progressBar = document.querySelector('.progress-bar')

    if (!progressBar) {
      return
    }

    const handleIndex = draggingHandleIndex.value
    const barRect = progressBar.getBoundingClientRect()

    let newLeft = clientX - barRect.left

    if (newLeft < 0) {
      newLeft = 0
    }

    if (newLeft > barRect.width) {
      newLeft = barRect.width
    }

    let rawValue = (newLeft / barRect.width) * totalMinutes.value
    let snappedValue = Math.round(rawValue / minStep) * minStep

    if (snappedValue < 0) {
      snappedValue = 0
    }

    if (snappedValue > totalMinutes.value) {
      snappedValue = totalMinutes.value
    }

    let leftSum = 0

    for (let i = 0; i < handleIndex; i += 1) {
      leftSum += segments.value[i].duration
    }

    if (handleIndex < segments.value.length - 1) {
      const pairSum =
        segments.value[handleIndex].duration +
        segments.value[handleIndex + 1].duration

      let newCurrent = snappedValue - leftSum
      let newNext = pairSum - newCurrent

      if (newCurrent < minSeg) {
        newCurrent = minSeg
        newNext = pairSum - newCurrent
      }

      if (newNext < minSeg) {
        newNext = minSeg
        newCurrent = pairSum - newNext
      }

      segments.value[handleIndex].duration = newCurrent
      segments.value[handleIndex + 1].duration = newNext
    } else {
      let newLast = snappedValue - leftSum
      const maxLast = totalMinutes.value - leftSum

      if (newLast < minSeg) {
        newLast = minSeg
      }

      if (newLast > maxLast) {
        newLast = maxLast
      }

      segments.value[handleIndex].duration = newLast
    }

    renderAfterStateChange()
  }

  function onGlobalPointerMove(event) {
    applyHandleMovement(getPointerClientX(event))
  }

  function onGlobalTouchMove(event) {
    if (draggingHandleIndex.value === null) {
      return
    }

    event.preventDefault()
    applyHandleMovement(getPointerClientX(event))
  }

  const addSegmentLabel = computed(() => {
  if (segments.value.length === 0) {
    return 'Начать работать'
  }

  const lastSegment = segments.value[segments.value.length - 1]

  if (lastSegment.type === 'work') {
    return 'Пойти на отдых'
  }

  return 'Начать работать'
})

  return {
    segments,
    totalMinutes,
    selectedSegmentIndex,
    selectedSegment,
    draggingHandleIndex,
    isRunning,
    freeSpace,
    canStartGrowth,
    canAddSegment,
    canRemoveLastSegment,
    sessionStartLabel,
    statusText,
    selectedSegmentStartLabel,
    selectedSegmentEndLabel,
    selectedSegmentDurationLabel,
    canEditSelectedStartTime,
    startTimeInput,

    init,
    cleanup,

    selectSegment,
    clearSelectedSegment,
    startHandleDrag,
    applyTotalTime,
    addSegment,
    removeLastSegment,
    removeSelectedSegment,
    startGrowth,
    stopGrowth,
    addTaskToSelectedSegment,
    removeTaskFromSelectedSegment,
    applyFirstSegmentStartTime,
    addSegmentLabel,
  }
}