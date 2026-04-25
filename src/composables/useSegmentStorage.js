const STORAGE_KEY = 'segment_progress_bar_state_v1'
const MOSCOW_TIME_ZONE = 'Europe/Moscow'

function getTodayMoscowDateString(dateValue = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: MOSCOW_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(dateValue)
}

export function useSegmentStorage() {
    function saveState(state) {
        const payload = {
            dateMoscow: getTodayMoscowDateString(),
            ...state,
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    }

    function loadState() {
        const rawState = localStorage.getItem(STORAGE_KEY)

        if (!rawState) {
            return null
        }

        try {
            const parsed = JSON.parse(rawState)
            const today = getTodayMoscowDateString()

            if (parsed.dateMoscow !== today) {
                clearState()
                return null
            }

            return parsed
        } catch {
            clearState()
            return null
        }
    }

    function clearState() {
        localStorage.removeItem(STORAGE_KEY)
    }

    return {
        saveState,
        loadState,
        clearState,
    }
}