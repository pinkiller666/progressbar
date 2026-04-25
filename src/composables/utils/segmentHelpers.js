export function createSegment(type, duration) {
    return {
        type,
        duration,
        tasks: [],
    }
}

export function getSegmentsTotalDuration(segments) {
    return segments.reduce((sum, segment) => {
        return sum + segment.duration
    }, 0)
}

export function getSegmentStartMinutes(segments, index) {
    let start = 0

    for (let i = 0; i < index; i += 1) {
        start += segments[i].duration
    }

    return start
}

export function getNextSegmentType(segments) {
    if (segments.length === 0) {
        return 'work'
    }

    const lastSegment = segments[segments.length - 1]

    if (lastSegment.type === 'work') {
        return 'rest'
    }

    return 'work'
}