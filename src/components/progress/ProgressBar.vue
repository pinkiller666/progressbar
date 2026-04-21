<template>
  <div ref="progressBarRef" class="progress-bar">
    <template v-for="(segment, index) in segments" :key="index">
      <div
        class="segment"
        :class="[
          segment.type,
          { selected: selectedSegmentIndex === index }
        ]"
        :style="{ width: `${(segment.duration / totalMinutes) * 100}%` }"
        @click="$emit('select-segment', index)"
        :title="getSegmentTitle(segment)"
      />

      <div
        class="handle"
        :class="{ dragging: draggingHandleIndex === index }"
        :data-index="index"
        :style="{ left: `${getHandleLeftPx(index)}px` }"
        @mousedown.prevent="$emit('start-handle-drag', index, $event)"
        @touchstart.prevent="$emit('start-handle-drag', index, $event)"
      />
    </template>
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
})

defineEmits(['select-segment', 'start-handle-drag'])

const progressBarRef = ref(null)

const cumulativeDurations = computed(() => {
  let sum = 0

  return props.segments.map((segment) => {
    sum += segment.duration
    return sum
  })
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
  transform: translateY(-2px);
  box-shadow: 0 0 0 3px rgba(17, 24, 39, 0.18) inset;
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
  transform: translateY(-2px);
  box-shadow: 0 0 0 3px rgba(17, 24, 39, 0.18) inset;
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

@media (max-width: 640px) {
  .progress-bar,
  .handle {
    height: 44px;
  }

  .handle {
    width: 18px;
  }
}
</style>