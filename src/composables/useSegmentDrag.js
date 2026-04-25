export function useSegmentDrag({
                                   draggingHandleIndex,
                                   segments,
                                   totalMinutes,
                                   minSeg,
                                   minStep,
                                   syncAfterChange,
                               }) {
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

        syncAfterChange()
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

    return {
        startHandleDrag,
        stopHandleDrag,
        onGlobalPointerMove,
        onGlobalTouchMove,
    }
}