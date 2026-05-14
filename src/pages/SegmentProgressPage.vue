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
          ref="progressBarRef"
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
          :show-settings="showSettings"
          @toggle-settings="showSettings = !showSettings"
          ref="progressControlsRef"
      />

      <SegmentInfoPanel
          v-if="selectedSegment"
          ref="segmentInfoRef"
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
import { onBeforeUnmount, onMounted, ref } from 'vue'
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
  document.addEventListener('click', handleDocumentClick)
})

onBeforeUnmount(() => {
  cleanup()
  document.removeEventListener('click', handleDocumentClick)
})

const showSettings = ref(false)

function closeFloatingPanels() {
  clearSelectedSegment()
  showSettings.value = false
}

const progressBarRef = ref(null)
const progressControlsRef = ref(null)
const segmentInfoRef = ref(null)

function isClickInsideComponent(componentRef, event) {
  const element = componentRef.value?.$el

  if (!element) {
    return false
  }

  return element.contains(event.target)
}

function handleDocumentClick(event) {
  const clickedInsideProgressBar = isClickInsideComponent(progressBarRef, event)
  const clickedInsideControls = isClickInsideComponent(progressControlsRef, event)
  const clickedInsideSegmentInfo = isClickInsideComponent(segmentInfoRef, event)
  const clickedInsideSettings = isClickInsideSettings(event)

  if (
      clickedInsideProgressBar ||
      clickedInsideControls ||
      clickedInsideSegmentInfo ||
      clickedInsideSettings
  ) {
    return
  }

  closeFloatingPanels()
}

function isClickInsideSettings(event) {
  const element = progressControlsRef.value?.settingsWrapperRef

  if (!element) {
    return false
  }

  return element.contains(event.target)
}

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