<template>
  <div class="progress-wrapper">
    <div
        v-if="activeSegment"
        class="activity-label"
        :class="activityLabelClass"
    >
      {{ activityLabelText }}
    </div>

    <div ref="progressBarRef" class="progress-bar">
      <template v-for="(segment, index) in segments" :key="index">
        <div
            class="segment"
            :class="[
            segment.type,
            { selected: selectedSegmentIndex === index }
          ]"
            :style="{ width: `${(segment.duration / totalMinutes) * 100}%` }"
            :title="getSegmentTitle(segment)"
            @click.stop="$emit('select-segment', index)"
        />

        <div
            class="handle"
            :class="[
            `handle-${segment.type}`,
            { dragging: draggingHandleIndex === index }
          ]"
            :data-index="index"
            :style="{ left: `${getHandleLeftPx(index)}px` }"
            @mousedown.stop.prevent="handlePointerDown(index, $event)"
            @mouseup.stop
            @touchstart.stop.prevent="handlePointerDown(index, $event)"
            @touchend.stop
            @click.stop="$emit('select-segment', index)"
        />
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  segments: {
    type: Array,
    required: true,
  },
  totalMinutes: {
    type: Number,
    required: true,
  },
  selectedSegmentIndex: {
    type: Number,
    default: null,
  },
  draggingHandleIndex: {
    type: Number,
    default: null,
  },
  isRunning: {
    type: Boolean,
    required: true,
  },
  selectedSegment: {
    type: Object,
    default: null,
  },
  activeSegment: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['select-segment', 'start-handle-drag'])

const progressBarRef = ref(null)

const cumulativeDurations = computed(() => {
  let sum = 0

  return props.segments.map((segment) => {
    sum += segment.duration
    return sum
  })
})

const activityLabelText = computed(() => {
  if (!props.activeSegment) {
    return ''
  }

  if (!props.isRunning) {
    return 'На паузе'
  }

  return props.activeSegment.type === 'work'
      ? 'Ебошу, ебошу!'
      : 'Фух, чилю!'
})

const activityLabelClass = computed(() => {
  if (!props.activeSegment) {
    return ''
  }

  if (!props.isRunning) {
    return 'paused'
  }

  return props.activeSegment.type
})

function getHandleLeftPx(index) {
  if (!progressBarRef.value) {
    return 0
  }

  const cumulative = cumulativeDurations.value[index] ?? 0
  const width = progressBarRef.value.clientWidth

  return width * (cumulative / props.totalMinutes)
}

function getSegmentTitle(segment) {
  if (!segment.tasks || segment.tasks.length === 0) {
    return 'No tasks yet'
  }

  return segment.tasks.join('\n')
}

function handlePointerDown(index, event) {
  emit('select-segment', index)
  emit('start-handle-drag', index, event)
}
</script>

<style scoped>
.progress-bar {
  position: relative;
  width: 100%;
  height: 40px;
  background: transparent;
  border-radius: 12px;
  display: flex;
  outline: 2px solid #374151;
  overflow: hidden;
  touch-action: none;
}

.segment {
  height: 100%;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}

.segment:hover {
  opacity: 0.92;
}

.segment.work {
  background: #ef4444;
}

.segment.rest {
  background: #22c55e;
}

.segment.selected.work {
  background:
    repeating-linear-gradient(
      -45deg,
      rgba(255, 255, 255, 0.3) 0,
      rgba(255, 255, 255, 0.3) 8px,
      rgba(255, 255, 255, 0.08) 8px,
      rgba(255, 255, 255, 0.08) 16px
    ),
    #ef4444;
}

.segment.selected.rest {
  background:
    repeating-linear-gradient(
      -45deg,
      rgba(255, 255, 255, 0.3) 0,
      rgba(255, 255, 255, 0.3) 8px,
      rgba(255, 255, 255, 0.08) 8px,
      rgba(255, 255, 255, 0.08) 16px
    ),
    #22c55e;
}

.handle {
  position: absolute;
  top: 0;
  width: 14px;
  height: 40px;
  transform: translateX(-50%);
  border-radius: 8px;
  background: rgba(17, 24, 39, 0.8);
  cursor: ew-resize;
  z-index: 10;
  user-select: none;
  touch-action: none;
}

.handle:hover {
  background: rgba(17, 24, 39, 0.95);
}

.handle.dragging {
  background: rgba(239, 68, 68, 0.9);
}

.handle.handle-work {
  background: #7f1d1d;
}

.handle.handle-rest {
  background: #166534;
}

.handle.handle-work:hover {
  background: #991b1b;
}

.handle.handle-rest:hover {
  background: #15803d;
}

.handle.dragging {
  background: rgba(17, 24, 39, 0.95);
}

@media (max-width: 640px) {
  .progress-bar,
  .handle {
    height: 44px;
  }

  .handle {
    width: 18px;
  }
}

.activity-label.work {
  background: #b91c1c;
}

.activity-label.rest {
  background: #15803d;
}

@keyframes soft-bounce {
  0% {
    transform: translateY(0);
    opacity: 0.88;
  }

  50% {
    transform: translateY(-4px);
    opacity: 1;
  }

  100% {
    transform: translateY(0);
    opacity: 0.88;
  }
}

.activity-label.paused {
  background: #4b5563;
  animation: none;
}

.progress-wrapper {
  position: relative;
}

.activity-label {
  position: absolute;
  left: 0;
  bottom: calc(100% + 10px);
  z-index: 20;
  width: fit-content;
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 18px;
  font-weight: 700;
  color: white;
  animation: soft-bounce 1.4s ease-in-out infinite;
}
</style>