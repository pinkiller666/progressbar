import { computed, ref } from 'vue'
import {
    MOSCOW_TIME_ZONE,
    formatClockTime,
    formatMinutes,
    formatTimeInputValue,
} from './utils/timeFormatters'

export function useSessionTime({
                                   selectedSegmentIndex,
                                   selectedSegment,
                                   getSegmentStartMinutes,
                               }) {
    const sessionStartTime = ref(null)
    const startTimeInput = ref('')

    const sessionStartLabel = computed(() => {
        if (sessionStartTime.value === null) {
            return 'Не начато'
        }

        return formatClockTime(sessionStartTime.value)
    })

    const canEditSelectedStartTime = computed(() => {
        return selectedSegmentIndex.value === 0 && sessionStartTime.value !== null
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

    function setSessionStartTime(dateValue) {
        sessionStartTime.value = dateValue
    }

    function ensureSessionStarted() {
        if (sessionStartTime.value === null) {
            sessionStartTime.value = new Date()
        }
    }

    function applyFirstSegmentStartTime() {
        if (!canEditSelectedStartTime.value || !startTimeInput.value.includes(':')) {
            return false
        }

        const [hoursText, minutesText] = startTimeInput.value.split(':')
        const nextHours = Number(hoursText)
        const nextMinutes = Number(minutesText)

        if (!Number.isFinite(nextHours) || !Number.isFinite(nextMinutes)) {
            return false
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

        syncStartInput()

        return true
    }

    return {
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
        applyFirstSegmentStartTime,
    }
}