<template>
  <div class="controls">
    <div class="time-inputs">
      <label for="hoursInput">Часы</label>
      <input id="hoursInput" v-model.number="hours" type="number" min="0" step="1">

      <label for="minutesInput">Минуты</label>
      <input id="minutesInput" v-model.number="minutes" type="number" min="0" max="59" step="1">

      <button
        class="apply-button"
        type="button"
        @click="emitApplyTotalTime"
      >
        Применить общее время
      </button>
    </div>

    <button
      class="add-button"
      type="button"
      :disabled="!canAddSegment"
      @click="$emit('add-segment')"
    >
      {{ addSegmentLabel }}
    </button>

    <button
      class="remove-button"
      type="button"
      :disabled="!canRemoveLastSegment"
      @click="$emit('remove-last-segment')"
    >
      Удалить последний сегмент
    </button>

    <button
      class="run-button"
      type="button"
      :disabled="!canStartGrowth"
      @click="$emit('start-growth')"
    >
      Старт
    </button>

    <button
      class="run-button"
      type="button"
      :disabled="!isRunning"
      @click="$emit('stop-growth')"
    >
      Стоп
    </button>


    <div class="status">
      {{ statusText }}
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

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
  canRemoveLastSegment: {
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
})

const emit = defineEmits(['apply-total-time', 'add-segment', 'remove-last-segment', 'start-growth', 'stop-growth'])

const hours = ref(Math.floor(props.totalMinutes / 60))
const minutes = ref(props.totalMinutes % 60)

watch(
  () => props.totalMinutes,
  (nextValue) => {
    hours.value = Math.floor(nextValue / 60)
    minutes.value = nextValue % 60
  },
  { immediate: true }
)

const normalizedTotalMinutes = computed(() => {
  const safeHours = Math.max(0, Math.floor(Number(hours.value) || 0))
  const safeMinutes = Math.max(0, Math.floor(Number(minutes.value) || 0))

  return safeHours * 60 + safeMinutes
})

function emitApplyTotalTime() {
  emit('apply-total-time', normalizedTotalMinutes.value)
}

</script>

<style scoped>
.controls {
  margin-top: 18px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.time-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.time-inputs label {
  font-size: 14px;
  color: #374151;
}

.time-inputs input {
  width: 88px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 15px;
  box-sizing: border-box;
}

.apply-button,
.add-button,
.run-button,
.remove-button {
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 15px;
  cursor: pointer;
  color: white;
  background: #111827;
}

.add-button:disabled,
.apply-button:disabled,
.run-button:disabled,
.remove-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.status {
  font-size: 14px;
  color: #4b5563;
  flex-basis: 100%;
}
</style>