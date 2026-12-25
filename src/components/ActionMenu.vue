<script setup lang="ts">
import { computed, nextTick } from "vue";
import { GTOverflowMenu, type OverflowMenuGroup, type OverflowMenuItem } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { shortcutName, shortcutText } from "../lib/shortcutText";

export interface MenuAction {
  label: string;
  run: () => unknown;
  description?: string;
  icon?: string;
  danger?: boolean;
}

export interface MenuSection {
  label?: string;
  /** Command ids and one-off actions, in the order they are shown. */
  items: (string | MenuAction)[];
}

const props = withDefaults(
  defineProps<{
    sections: MenuSection[];
    name: string;
    align?: "left" | "center" | "right";
    width?: number;
  }>(),
  { align: "left", width: 270 },
);

const open = defineModel<boolean>("open", { default: false });
const commands = useCommands();

const DANGER = new Set(["file.delete"]);

const groups = computed<OverflowMenuGroup[]>(() =>
  open.value
    ? props.sections
        .map((section, sectionIndex) => ({
          label: section.label,
          items: section.items
            .filter((item) => typeof item !== "string" || commands.isVisible(item))
            .map((item, index): OverflowMenuItem => {
              if (typeof item !== "string") {
                const { run: _run, ...rest } = item;
                return { ...rest, value: `${sectionIndex}:${index}` };
              }
              const command = commands.find(item);
              const chord = command.shortcuts?.[0];
              return {
                label: commands.label(item),
                value: item,
                icon: command.icon,
                danger: DANGER.has(item),
                disabled: !commands.isEnabled(item),
                ...(chord ? { hint: shortcutText(chord), hintLabel: shortcutName(chord) } : {}),
              };
            }),
        }))
        .filter((section) => section.items.length > 0)
    : [],
);

async function onSelect(item: OverflowMenuItem) {
  const [section, index] = String(item.value).split(":").map(Number);
  const action = index === undefined ? undefined : props.sections[section!]?.items[index];

  // The menu hands focus back to its button; a dialog or search field must open after that.
  await nextTick();
  if (action && typeof action !== "string") {
    action.run();
  } else {
    commands.run(String(item.value));
  }
}
</script>

<template>
  <GTOverflowMenu
    v-model:open="open"
    class="mh-menu"
    :class="`mh-menu--${align}`"
    :style="{ '--menu-width': `${width}px` }"
    :groups="groups"
    :aria-label="name"
    @select="onSelect"
  >
    <template #trigger="{ open: isOpen }">
      <slot :open="isOpen" />
    </template>
  </GTOverflowMenu>
</template>

<style scoped lang="scss">
.mh-menu {
  min-width: 0;

  :deep(.gt-overflow-menu__trigger) {
    justify-content: flex-start;
    gap: 6px;
    min-width: 0;
    max-width: 100%;
    height: 32px;
    min-height: 0;
    padding: 0 10px;
    border: 1px solid transparent;
    color: var(--color-text);
    font-size: 13px;
    font-weight: 400;
    white-space: nowrap;
  }

  &--bordered :deep(.gt-overflow-menu__trigger) {
    border-color: var(--color-border-medium);
  }

  &--square :deep(.gt-overflow-menu__trigger) {
    justify-content: center;
    width: 26px;
    height: 26px;
    padding: 0;
  }

  :deep(.gt-overflow-menu__panel) {
    width: var(--menu-width);
    max-width: calc(100vw - 24px);
    padding: 6px;
    border-color: var(--color-border-light);
    border-radius: var(--radius-lg);
    background: var(--color-surface-raised);
  }

  // Grundtone places the panel by where the button is in the window; these menus have a fixed side.
  &--left :deep(.gt-overflow-menu__panel) {
    right: auto !important;
    left: 0 !important;
  }

  &--right :deep(.gt-overflow-menu__panel) {
    right: 0 !important;
    left: auto !important;
  }

  &--center :deep(.gt-overflow-menu__panel) {
    right: auto !important;
    left: 50% !important;
    transform: translateX(-50%);
  }

  :deep(.gt-overflow-menu__list) {
    padding: 0;
  }

  :deep(.gt-overflow-menu__separator) {
    margin: 6px 4px;
    border-color: var(--color-border-light);
  }

  :deep(.gt-overflow-menu__group-label) {
    padding: 4px 10px;
    color: var(--color-text-secondary);
  }

  :deep(.gt-overflow-menu__link) {
    gap: 10px;
    min-height: 34px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    font-size: 13px;
  }

  :deep(.gt-overflow-menu__link--danger) {
    color: var(--color-error-dark);
  }

  :deep(.gt-overflow-menu__link--rich) {
    min-height: 40px;
    padding: 4px 10px;
    line-height: 1.25;
  }

  :deep(.gt-overflow-menu__description) {
    overflow: hidden;
    color: var(--color-text-secondary);
    font-size: 11px;
    text-overflow: ellipsis;
  }

  :deep(.gt-overflow-menu__icon) {
    width: 16px;
    height: 16px;
  }

  // Grundtone has no icon for every item; keep the texts in one column.
  :deep(.gt-overflow-menu__list:has(.gt-overflow-menu__icon)
      .gt-overflow-menu__link:not(:has(.gt-overflow-menu__icon)))::before {
    flex: none;
    width: 16px;
    content: "";
  }

  :deep(.gt-overflow-menu__hint) {
    padding: 2px 6px;
    border: 1px solid var(--color-border-medium);
    border-bottom-width: 2px;
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    color: var(--color-text-secondary);
    font-family: var(--font-family-mono);
    font-size: 11px;
  }
}
</style>
