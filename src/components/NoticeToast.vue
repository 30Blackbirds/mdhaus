<script setup lang="ts">
import { GTButton, GTIcon } from "@grundtone/vue";
import type { Notice, NoticeKind } from "../composables/useNotice";
import { useI18n } from "../i18n/useI18n";

const props = defineProps<{ notice: Notice | null }>();
const emit = defineEmits<{ dismiss: [] }>();
const { t } = useI18n();

const ICONS: Record<NoticeKind, string> = {
  success: "check-circle",
  error: "alert-circle",
  info: "info-circle",
};

function runAction() {
  const action = props.notice?.action;
  emit("dismiss");
  action?.run();
}
</script>

<template>
  <!-- Above dialogs, so a rejected file name can be read while its dialog is open. -->
  <Teleport to="body">
    <div class="notice-region" role="status">
      <div v-if="notice" :key="notice.id" class="notice" :class="`notice--${notice.kind}`">
        <GTIcon :name="ICONS[notice.kind]" size="sm" class="notice__icon" />
        <span class="notice__message">{{ notice.message }}</span>
        <GTButton v-if="notice.action" size="sm" variant="outlined" @click="runAction">
          {{ notice.action.label }}
        </GTButton>
        <button
          type="button"
          class="mh-button mh-button--square mh-button--small"
          :aria-label="t('notices.close')"
          @click="emit('dismiss')"
        >
          <GTIcon name="close" size="sm" />
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
.notice-region {
  position: fixed;
  bottom: 44px;
  left: 50%;
  z-index: var(--z-toast, 1080);
  max-width: min(560px, calc(100vw - 32px));
  transform: translateX(-50%);
}

.notice {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 10px 10px 14px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
  color: var(--color-text);
  font-family: var(--font-family-base);
  font-size: 13px;
  box-shadow: var(--shadow-hard);

  &__message {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  &__icon {
    color: var(--color-info);
  }

  &--success &__icon {
    color: var(--color-success-dark);
  }

  &--error &__icon {
    color: var(--color-error-dark);
  }

  :deep(.gt-btn) {
    flex: none;
  }
}
</style>
