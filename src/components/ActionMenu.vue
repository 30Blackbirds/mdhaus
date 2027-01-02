<script setup lang="ts">
import { ref, watch } from "vue";
import { GTOverflowMenu } from "@grundtone/vue";
import { useMenuSections, type MenuSection } from "../composables/useMenuSections";

const props = withDefaults(
  defineProps<{
    sections: MenuSection[];
    name: string;
    align?: "left" | "center" | "right";
    width?: number;
    /** Place the panel in the window, for a menu inside something that scrolls. */
    floating?: boolean;
  }>(),
  { align: "left", width: 270, floating: false },
);

const open = defineModel<boolean>("open", { default: false });
const { groups, onSelect } = useMenuSections(() => (open.value ? props.sections : []));

const menu = ref<InstanceType<typeof GTOverflowMenu> | null>(null);
const position = ref({});

watch(open, (isOpen) => {
  const trigger = (menu.value?.$el as HTMLElement | undefined)?.getBoundingClientRect();
  if (isOpen && props.floating && trigger) {
    const left = Math.max(12, Math.min(trigger.left, window.innerWidth - props.width - 12));
    position.value = { "--menu-left": `${left}px`, "--menu-top": `${trigger.bottom + 4}px` };
  }
});
</script>

<template>
  <GTOverflowMenu
    ref="menu"
    v-model:open="open"
    class="mh-menu"
    :class="[`mh-menu--${align}`, { 'mh-menu--floating': floating }]"
    :style="{ '--menu-width': `${width}px`, ...position }"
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

  &--square :deep(.gt-overflow-menu__trigger) {
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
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

  &--floating :deep(.gt-overflow-menu__panel) {
    position: fixed !important;
    top: var(--menu-top) !important;
    bottom: auto !important;
    left: var(--menu-left) !important;
  }
}
</style>
