<template>
  <div class="page">
    <div class="panel">
      <ProgressBar
          :segments="segments"
          :total-minutes="totalMinutes"
          :selected-segment-index="selectedSegmentIndex"
          :dragging-handle-index="draggingHandleIndex"
          :is-running="isRunning"
          :selected-segment="selectedSegment"
          :active-segment="activeSegment"
          @select-segment="selectSegment"
          @start-handle-drag="startHandleDrag"
      />

      <ProgressControls
          :total-minutes="totalMinutes"
          :free-space="freeSpace"
          :is-running="isRunning"
          :can-start-growth="canStartGrowth"
          :can-add-segment="canAddSegment"
          :session-start-label="sessionStartLabel"
          :status-text="statusText"
          :add-segment-label="addSegmentLabel"
          @apply-total-time="applyTotalTime"
          @add-segment="addSegment"
          @toggle-running="toggleRunning"
          @reset-progress="resetProgress"
      />

      <SegmentInfoPanel
        v-if="selectedSegment"
        :segment="selectedSegment"
        :segment-index="selectedSegmentIndex"
        :segment-start-label="selectedSegmentStartLabel"
        :segment-end-label="selectedSegmentEndLabel"
        :segment-duration-label="selectedSegmentDurationLabel"
        :can-edit-start-time="canEditSelectedStartTime"
        :start-time-input="startTimeInput"
        @update:start-time-input="startTimeInput = $event"
        @apply-start-time="applyFirstSegmentStartTime"
        @add-task="addTaskToSelectedSegment"
        @remove-task="removeTaskFromSelectedSegment"
        @delete-segment="removeSelectedSegment"
        @close="clearSelectedSegment"
      />
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import ProgressBar from '@/components/progress/ProgressBar.vue'
import ProgressControls from '@/components/progress/ProgressControls.vue'
import SegmentInfoPanel from '@/components/progress/SegmentInfoPanel.vue'
import { useSegmentProgress } from '@/composables/useSegmentProgress'

const {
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
  toggleRunning,
  removeSelectedSegment,
  addTaskToSelectedSegment,
  removeTaskFromSelectedSegment,
  applyFirstSegmentStartTime,
  addSegmentLabel,
  resetProgress,
  activeSegment,
} = useSegmentProgress()

onMounted(() => {
  init()
})

onBeforeUnmount(() => {
  cleanup()
})
</script>

<style scoped>
.page {
  margin-top: 10rem;
  padding: 0 40px 40px;
  display: flex;
  justify-content: center;
}

.panel {
  width: 800px;
  max-width: 100%;
}

@media (max-width: 640px) {
  .page {
    margin-top: 2rem;
    padding: 0 16px 24px;
  }
}
</style>