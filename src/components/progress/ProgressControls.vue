<template>
  <div class="controls">
    <div class="main-controls">
      <button
          class="add-button"
          type="button"
          :disabled="!canAddSegment"
          @click="$emit('add-segment')"
      >
        {{ addSegmentLabel }}
      </button>

      <button
          class="run-button"
          type="button"
          :disabled="!isRunning && !canStartGrowth"
          @click="$emit('toggle-running')"
      >
        {{ isRunning ? '■' : '▶' }}
      </button>

    </div>

    <div class="status">
      {{ statusText }}
    </div>
  </div>
  <div ref="settingsWrapperRef" class="settings-wrapper" >
    <button
        class="settings-button"
        type="button"
        @click.stop="handleSettingsClick"
    >
      ⚙
    </button>

    <div v-if="showSettings" class="settings-popover" @click.stop>
      <ProgressBarSettings
          :total-minutes="totalMinutes"
          @apply-total-time="emitApplyTotalTime"
          @reset-progress="$emit('reset-progress')"
      />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import ProgressBarSettings from './ProgressBarSettings.vue'

const props = defineProps({
  totalMinutes: {
    type: Number,
    required: true,
  },
  freeSpace: {
    type: Number,
    required: true,
  },
  isRunning: {
    type: Boolean,
    required: true,
  },
  canStartGrowth: {
    type: Boolean,
    required: true,
  },
  canAddSegment: {
    type: Boolean,
    required: true,
  },
  sessionStartLabel: {
    type: String,
    required: true,
  },
  statusText: {
    type: String,
    required: true,
  },
  addSegmentLabel: {
    type: String,
    required: true,
  },
  showSettings: {
    type: Boolean,
    required: true,
  },
})

const settingsWrapperRef = ref(null)

defineExpose({
  settingsWrapperRef,
})

const emit = defineEmits([
  'apply-total-time',
  'add-segment',
  'toggle-running',
  'reset-progress',
  'toggle-settings',
])


function emitApplyTotalTime(nextTotalMinutes) {
  emit('apply-total-time', nextTotalMinutes)
  emit('toggle-settings')
}

function handleSettingsClick() {
  console.log('settings button clicked')
  emit('toggle-settings')
}
</script>

<style scoped>
.controls {
  position: relative;
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.main-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.add-button,
.run-button,
.settings-button {
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 15px;
  cursor: pointer;
  color: white;
  background: #111827;
}

.run-button {
  min-width: 56px;
  padding: 10px 14px;
  font-size: 18px;
  line-height: 1;
}

.settings-button {
  min-width: 44px;
  padding: 10px 12px;
  font-size: 17px;
  line-height: 1;
}

.add-button:disabled,
.run-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.status {
  font-size: 14px;
  color: #4b5563;
}

.settings-wrapper {
  position: absolute;
  right: 0;
  bottom: 0;
}

.settings-popover {
  position: absolute;
  bottom: calc(100% + 10px); /* вверх */
  right: 0;                  /* по правому краю кнопки */
  z-index: 100;
  transform: translateX(-50%); /* сдвиг влево на ширину панели */
}
</style>