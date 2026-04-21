<template>
  <div class="segment-info">
    <h2 class="segment-info-title">
      Сегмент {{ segmentIndex + 1 }} ({{ segment.type }})
    </h2>

    <p class="segment-info-row">
      <strong>Начало:</strong>
      <span>{{ segmentStartLabel }}</span>

      <template v-if="canEditStartTime">
        <input
          class="segment-start-input"
          :value="startTimeInput"
          type="time"
          @input="$emit('update:start-time-input', $event.target.value)"
        >
        <button
          class="segment-start-apply-button"
          type="button"
          @click="$emit('apply-start-time')"
        >
          Применить
        </button>
      </template>
    </p>

    <p class="segment-info-row">
      <strong>Завершение:</strong>
      <span>{{ segmentEndLabel }}</span>
    </p>

    <p class="segment-info-row">
      <strong>Продолжительность:</strong>
      <span>{{ segmentDurationLabel }}</span>
    </p>

    <div class="task-controls">
      <input
        v-model="taskText"
        class="task-input"
        type="text"
        placeholder="Что я делал?"
        @keydown.enter.prevent="submitTask"
      >
      <button class="task-add-button" type="button" @click="submitTask">
        Добавить задачу
      </button>
    </div>

    <p v-if="!segment.tasks.length" class="task-empty">Задачи пока не внесены</p>

    <ul v-else class="task-list">
      <li v-for="(task, taskIndex) in segment.tasks" :key="taskIndex">
        <span>{{ task }}</span>
        <button
          class="task-delete-button"
          type="button"
          @click="$emit('remove-task', taskIndex)"
        >
          Удалить
        </button>
      </li>
    </ul>

    <div class="segment-info-actions">
      <button
        class="delete-selected-button"
        type="button"
        @click="$emit('delete-segment')"
      >
        Удалить сегмент
      </button>

      <button
        class="close-info-button"
        type="button"
        @click="$emit('close')"
      >
        Закрыть
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  segment: {
    type: Object,
    required: true,
  },
  segmentIndex: {
    type: Number,
    required: true,
  },
  segmentStartLabel: {
    type: String,
    required: true,
  },
  segmentEndLabel: {
    type: String,
    required: true,
  },
  segmentDurationLabel: {
    type: String,
    required: true,
  },
  canEditStartTime: {
    type: Boolean,
    required: true,
  },
  startTimeInput: {
    type: String,
    default: '',
  },
})

const emit = defineEmits([
  'update:start-time-input',
  'apply-start-time',
  'add-task',
  'remove-task',
  'delete-segment',
  'close',
])

const taskText = ref('')

function submitTask() {
  const value = taskText.value.trim()

  if (!value) {
    return
  }

  emit('add-task', value)
  taskText.value = ''
}
</script>

<style scoped>
.segment-info {
  margin-top: 18px;
  border: 1px solid #d1d5db;
  border-radius: 14px;
  padding: 16px;
  background: white;
  box-shadow: 0 8px 24px rgba(17, 24, 39, 0.08);
}

.segment-info-title {
  margin: 0 0 12px;
  font-size: 18px;
}

.segment-info-row {
  margin: 0 0 8px;
  font-size: 14px;
  color: #374151;
}

.segment-info-row strong {
  color: #111827;
}

.segment-info-actions,
.task-controls {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.segment-start-input,
.task-input {
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 15px;
  box-sizing: border-box;
}

.segment-start-input {
  width: 110px;
  margin-left: 8px;
}

.task-input {
  width: min(360px, 100%);
}

.delete-selected-button,
.close-info-button,
.task-add-button,
.segment-start-apply-button,
.task-delete-button {
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 15px;
  cursor: pointer;
  color: white;
  background: #111827;
}

.task-delete-button {
  padding: 6px 10px;
  font-size: 13px;
  background: #b91c1c;
}

.delete-selected-button {
  background: #b91c1c;
}

.task-list {
  margin: 12px 0 0;
  padding-left: 20px;
}

.task-list li {
  margin-bottom: 8px;
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.task-empty {
  margin-top: 12px;
  font-size: 14px;
  color: #6b7280;
}
</style>