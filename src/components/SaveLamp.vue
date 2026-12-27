<script setup lang="ts">
import { GTStatusLamp } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import type { SaveState } from "../lib/saveState";

defineProps<{
  state: SaveState;
  /** Show the words next to the lamp. They are always there for screen readers. */
  labelled?: boolean;
}>();

const LAMPS = { unsaved: "error", saved: "ok", uncommitted: "idle", committed: "ok" } as const;

const { t } = useI18n();
</script>

<template>
  <GTStatusLamp
    class="mh-lamp"
    :class="`mh-lamp--${state}`"
    size="sm"
    :state="LAMPS[state]"
    :label="t(`saveState.${state}`)"
    :label-hidden="!labelled"
    state-label=""
    :title="labelled ? undefined : t(`saveState.${state}`)"
  />
</template>

<style lang="scss">
.gt-status-lamp.mh-lamp {
  /* Holds the hidden label. Without it, a long file list makes the whole window scroll. */
  position: relative;
  flex: none;
  gap: 8px;
  color: inherit;
  font-size: inherit;
  line-height: inherit;

  &--unsaved {
    --gt-status-lamp-color: var(--unsaved);
  }

  &--uncommitted {
    --gt-status-lamp-color: var(--color-text-secondary);
  }

  .gt-status-lamp__dot {
    border-color: var(--gt-status-lamp-color);
  }

  // On the gold of the selected row every lamp gets a ring in the surface colour.
  .mh-row--active & .gt-status-lamp__dot {
    box-shadow: 0 0 0 2px var(--color-surface);
  }

  .mh-row--active &--uncommitted .gt-status-lamp__dot {
    background: var(--color-surface);
  }
}
</style>
