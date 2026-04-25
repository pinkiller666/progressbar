<template>
  <div class="settings-panel">
    <h2 class="settings-title">Настройки прогресс-бара</h2>

    <div class="settings-section">
      <h3 class="section-title">Общее время</h3>

      <div class="time-inputs">
        <label>
          Часы
          <input v-model.number="hours" type="number" min="0" step="1">
        </label>

        <label>
          Минуты
          <input v-model.number="minutes" type="number" min="0" max="59" step="1">
        </label>
      </div>

      <button class="apply-button" type="button" @click="emitApplyTotalTime">
        Применить
      </button>

      <button
          class="reset-button"
          type="button"
          @click="$emit('reset-progress')"
      >
        Сбросить день
      </button>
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
})

const emit = defineEmits([
  'apply-total-time',
])

const hours = ref(0)
const minutes = ref(0)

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
.settings-panel {
  width: min(420px, 100%);
  padding: 20px;
  border-radius: 20px;
  background: white;
  box-shadow: 0 18px 60px rgba(17, 24, 39, 0.18);
}

.settings-title {
  margin: 0 0 18px;
  font-size: 20px;
  color: #111827;
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-title {
  margin: 0;
  font-size: 15px;
  color: #374151;
}

.time-inputs {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.time-inputs label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 14px;
  color: #374151;
}

.time-inputs input {
  width: 120px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  padding: 10px 12px;
  font-size: 15px;
}

.apply-button {
  align-self: flex-start;
  border: none;
  border-radius: 12px;
  padding: 10px 16px;
  font-size: 15px;
  cursor: pointer;
  color: white;
  background: #111827;
}

.reset-button {
  align-self: flex-start;
  border: none;
  border-radius: 12px;
  padding: 10px 16px;
  font-size: 15px;
  cursor: pointer;
  color: white;
  background: #b91c1c;
}
</style>