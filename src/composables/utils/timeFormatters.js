export const MOSCOW_TIME_ZONE = 'Europe/Moscow'

export function formatMinutes(totalValue) {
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

export function formatClockTime(dateValue) {
    return dateValue.toLocaleTimeString('ru-RU', {
        timeZone: MOSCOW_TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
    })
}

export function formatTimeInputValue(dateValue) {
    return dateValue.toLocaleTimeString('en-GB', {
        timeZone: MOSCOW_TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    })
}