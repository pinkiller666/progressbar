import { computed, ref } from 'vue'
import { useSegmentStorage } from './useSegmentStorage'
import {
  formatMinutes,
} from './utils/timeFormatters'
import { useSegmentDrag } from './useSegmentDrag'
import {
  createSegment,
  getSegmentsTotalDuration,
  getSegmentStartMinutes,
  getNextSegmentType,
} from './utils/segmentHelpers'
import { useSessionTime } from './useSessionTime'

const APP_MODES = {
  WORK: 'work',
  TEST_THREE_SEGMENTS: 'test_three_segments',
  TEST_START_EMPTY: 'test_start_empty',
}

const currentMode = APP_MODES.TEST_START_EMPTY
const { saveState, loadState } = useSegmentStorage()

const minSeg = 1
const minStep = 1

export function useSegmentProgress() {
  const segments = ref([])
  const totalMinutes = ref(360)
  const selectedSegmentIndex = ref(null)
  const draggingHandleIndex = ref(null)
  const isRunning = ref(false)
  const runningSegmentIndex = ref(null)
  const runningSegmentBaseDuration = ref(0)
  const runningStartedAt = ref(null)
  const nowTick = ref(Date.now())

  let growthIntervalId = null

  const shouldResumeAfterDrag = ref(false)

  const selectedSegment = computed(() => {
    if (selectedSegmentIndex.value === null) {
      return null
    }

    return segments.value[selectedSegmentIndex.value] ?? null
  })

  const {
    sessionStartTime,
    startTimeInput,

    sessionStartLabel,
    canEditSelectedStartTime,
    selectedSegmentStartLabel,
    selectedSegmentEndLabel,
    selectedSegmentDurationLabel,

    syncStartInput,
    setSessionStartTime,
    ensureSessionStarted,
    applyFirstSegmentStartTime: applyFirstSegmentStartTimeBase,
  } = useSessionTime({
    selectedSegmentIndex,
    selectedSegment,
    getSegmentStartMinutes: (index) => {
      return getSegmentStartMinutes(segments.value, index)
    },
  })

  const freeSpace = computed(() => {
    return totalMinutes.value - getSegmentsTotalDuration(segments.value)
  })

  const canAddSegment = computed(() => {
    return freeSpace.value >= minSeg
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

  const statusText = computed(() => {
    const runningText = isRunning.value ? 'Идёт' : 'Остановлено'

    if (freeSpace.value >= minSeg) {
      return `Всего: ${formatMinutes(totalMinutes.value)} · Оставшееся время: ${formatMinutes(freeSpace.value)} · Начало сессии: ${sessionStartLabel.value} · ${runningText}`
    }

    return `Всего: ${formatMinutes(totalMinutes.value)} · Оставшееся время: ${formatMinutes(freeSpace.value)}. Нет места для нового сегмента · Начало сессии: ${sessionStartLabel.value} · ${runningText}`
  })

  function init() {
    setupSegmentsForMode()
    syncAfterChange()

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

  function shouldCreateFirstSegmentOnStart() {
    return currentMode === APP_MODES.TEST_START_EMPTY || currentMode === APP_MODES.WORK
  }

  function selectSegment(index) {
    selectedSegmentIndex.value = index

    syncStartInput()
    persist()
  }

  function clearSelectedSegment() {
    selectedSegmentIndex.value = null

    syncStartInput()
    persist()
  }

  function applyTotalTime(nextTotalMinutes) {
    const arrSum = getSegmentsTotalDuration(segments.value)

    if (nextTotalMinutes < arrSum) {
      return
    }

    if (nextTotalMinutes < minSeg) {
      return
    }

    totalMinutes.value = nextTotalMinutes

    syncStartInput()
    persist()
  }

  function addSegment() {
    if (freeSpace.value < minSeg) {
      return
    }

    segments.value.push(
        createSegment(getNextSegmentType(segments.value), minSeg)
    )

    selectedSegmentIndex.value = segments.value.length - 1

    if (!isRunning.value) {
      startGrowth()
      return
    }

    runningSegmentIndex.value = segments.value.length - 1
    runningSegmentBaseDuration.value = segments.value.at(-1).duration
    runningStartedAt.value = new Date()

    syncAfterChange()
  }

  function removeSelectedSegment() {
    if (selectedSegmentIndex.value === null) {
      return
    }

    segments.value.splice(selectedSegmentIndex.value, 1)
    selectedSegmentIndex.value = null

    syncStartInput()
    persist()
  }

  function syncAfterChange() {
    syncStartInput()
    persist()
  }

  function addTaskToSelectedSegment(taskText) {
    if (selectedSegmentIndex.value === null || !selectedSegment.value) {
      return
    }

    selectedSegment.value.tasks.push(taskText)

    syncStartInput()
    persist()
  }

  function removeTaskFromSelectedSegment(taskIndex) {
    if (selectedSegmentIndex.value === null || !selectedSegment.value) {
      return
    }

    selectedSegment.value.tasks.splice(taskIndex, 1)

    syncStartInput()
    persist()
  }

  function startGrowth() {
    if (!canStartGrowth.value) {
      return
    }

    if (segments.value.length === 0 && shouldCreateFirstSegmentOnStart()) {
      segments.value.push(createSegment('work', minSeg))
      selectedSegmentIndex.value = 0
    }

    ensureSessionStarted()

    const activeIndex = segments.value.length - 1

    runningSegmentIndex.value = activeIndex
    runningSegmentBaseDuration.value = segments.value[activeIndex].duration
    runningStartedAt.value = new Date()

    isRunning.value = true
    startAutoGrowth()

    syncAfterChange()
  }

  function startAutoGrowth() {
    stopAutoGrowth()

    growthIntervalId = window.setInterval(() => {
      nowTick.value = Date.now()
      syncRunningSegmentDuration()
    }, 1000)
  }

  function stopAutoGrowth() {
    if (growthIntervalId !== null) {
      clearInterval(growthIntervalId)
      growthIntervalId = null
    }
  }

  function stopGrowth() {
    syncRunningSegmentDuration()

    isRunning.value = false
    stopAutoGrowth()

    runningSegmentIndex.value = null
    runningSegmentBaseDuration.value = 0
    runningStartedAt.value = null

    syncAfterChange()
  }

  function syncRunningSegmentDuration() {
    if (draggingHandleIndex.value !== null) {
      return
    }
    if (!isRunning.value) {
      return
    }

    if (runningSegmentIndex.value === null || runningStartedAt.value === null) {
      return
    }

    const segment = segments.value[runningSegmentIndex.value]

    if (!segment) {
      stopGrowth()
      return
    }

    const elapsedMs = nowTick.value - runningStartedAt.value.getTime()
    const elapsedMinutes = Math.floor(elapsedMs / 60000)
    const nextDuration = runningSegmentBaseDuration.value + elapsedMinutes

    const usedByOtherSegments = segments.value.reduce((sum, currentSegment, index) => {
      if (index === runningSegmentIndex.value) {
        return sum
      }

      return sum + currentSegment.duration
    }, 0)

    const maxDuration = totalMinutes.value - usedByOtherSegments

    if (nextDuration >= maxDuration) {
      segment.duration = maxDuration
      stopGrowth()
      return
    }

    segment.duration = Math.max(minSeg, nextDuration)
    syncAfterChange()
  }

  function toggleRunning() {
    if (isRunning.value) {
      stopGrowth()
      return
    }

    startGrowth()
  }

  function setupSegmentsForMode() {
    const stored = loadState()

    if (!stored) {
      segments.value = []
      return
    }

    if (Array.isArray(stored.segments)) {
      segments.value = stored.segments
    }

    totalMinutes.value = stored.totalMinutes ?? totalMinutes.value
    selectedSegmentIndex.value = stored.selectedSegmentIndex ?? null
    isRunning.value = Boolean(stored.isRunning)

    if (stored.sessionStartTime) {
      setSessionStartTime(new Date(stored.sessionStartTime))
    }

    runningSegmentIndex.value =
        typeof stored.runningSegmentIndex === 'number'
            ? stored.runningSegmentIndex
            : null

    runningSegmentBaseDuration.value =
        typeof stored.runningSegmentBaseDuration === 'number'
            ? stored.runningSegmentBaseDuration
            : 0

    runningStartedAt.value = stored.runningStartedAt
        ? new Date(stored.runningStartedAt)
        : null

    if (isRunning.value) {
      nowTick.value = Date.now()
      syncRunningSegmentDuration()
    }
  }

  function applyFirstSegmentStartTime() {
    const isApplied = applyFirstSegmentStartTimeBase()

    if (!isApplied) {
      return
    }

    persist()
  }

  function persist() {
    saveState({
      totalMinutes: totalMinutes.value,
      segments: segments.value,
      selectedSegmentIndex: selectedSegmentIndex.value,
      isRunning: isRunning.value,
      sessionStartTime: sessionStartTime.value
          ? sessionStartTime.value.toISOString()
          : null,

      runningSegmentIndex: runningSegmentIndex.value,
      runningSegmentBaseDuration: runningSegmentBaseDuration.value,
      runningStartedAt: runningStartedAt.value
          ? runningStartedAt.value.toISOString()
          : null,
    })
  }

  function resetProgress() {
    stopAutoGrowth()

    segments.value = []
    selectedSegmentIndex.value = null
    draggingHandleIndex.value = null
    isRunning.value = false

    runningSegmentIndex.value = null
    runningSegmentBaseDuration.value = 0
    runningStartedAt.value = null

    setSessionStartTime(null)
    nowTick.value = Date.now()
    syncAfterChange()
  }

  const {
    startHandleDrag: startHandleDragBase,
    stopHandleDrag: stopHandleDragBase,
    onGlobalPointerMove,
    onGlobalTouchMove,
  } = useSegmentDrag({
    draggingHandleIndex,
    segments,
    totalMinutes,
    minSeg,
    minStep,
    syncAfterChange,
  })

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

  const activeSegment = computed(() => {
    if (segments.value.length === 0) {
      return null
    }

    if (isRunning.value && runningSegmentIndex.value !== null) {
      return segments.value[runningSegmentIndex.value]
    }

    return segments.value[segments.value.length - 1]
  })

  function startHandleDrag(index) {
    shouldResumeAfterDrag.value = isRunning.value

    if (isRunning.value) {
      stopGrowth()
    }

    startHandleDragBase(index)
  }

  function stopHandleDrag() {
    stopHandleDragBase()

    if (shouldResumeAfterDrag.value) {
      shouldResumeAfterDrag.value = false
      startGrowth()
      return
    }

    shouldResumeAfterDrag.value = false
  }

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
    sessionStartLabel,
    statusText,
    addSegmentLabel,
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
    toggleRunning,
    removeSelectedSegment,
    addTaskToSelectedSegment,
    removeTaskFromSelectedSegment,
    applyFirstSegmentStartTime,
    resetProgress,
    activeSegment,
  }
}