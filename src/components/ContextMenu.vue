<script setup lang="ts">
import { ref } from "vue";
import { GTContextMenu } from "@grundtone/vue";
import { useMenuSections, type MenuSection } from "../composables/useMenuSections";

const props = withDefaults(
  defineProps<{
    /** What to offer for the element that was pressed. */
    sections: (target: HTMLElement) => MenuSection[];
    name: string;
    width?: number;
  }>(),
  { width: 270 },
);

const emit = defineEmits<{ open: [target: HTMLElement]; close: [] }>();

const shown = ref<MenuSection[]>([]);
const { groups, onSelect } = useMenuSections(() => shown.value);

function onOpen(target: HTMLElement) {
  shown.value = props.sections(target);
  emit("open", target);
}
</script>

<template>
  <GTContextMenu
    class="mh-menu"
    :style="{ '--menu-width': `${width}px` }"
    :groups="groups"
    :aria-label="name"
    @open="onOpen"
    @close="emit('close')"
    @select="onSelect"
  >
    <slot />
  </GTContextMenu>
</template>
