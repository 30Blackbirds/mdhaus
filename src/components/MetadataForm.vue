<script setup lang="ts">
import { onUnmounted, ref, useId, watch } from "vue";
import { GTButton } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import {
  applyFrontMatterFields,
  emptyFrontMatterFields,
  parseFrontMatterDocument,
  type FrontMatterFields,
} from "../lib/frontMatter";

const props = defineProps<{
  source: string;
  readonly: boolean;
}>();

const emit = defineEmits<{ apply: [source: string] }>();

const { t } = useI18n();
const id = useId();
const fields = ref<FrontMatterFields>(emptyFrontMatterFields());
const hasFrontMatter = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

const INPUTS = [
  { field: "title", type: "text" },
  { field: "date", type: "date" },
  { field: "author", type: "text" },
  { field: "tags", type: "text" },
] as const;

function apply() {
  const next = applyFrontMatterFields(props.source, fields.value);
  if (next !== props.source) {
    emit("apply", next);
  }
}

// Wait for a pause, so the YAML block is not rewritten for every letter.
function applySoon() {
  clearTimeout(timer);
  timer = setTimeout(apply, 250);
}

function insert() {
  fields.value = { ...emptyFrontMatterFields(), date: new Date().toISOString().slice(0, 10) };
  apply();
}

watch(
  () => props.source,
  (source) => {
    clearTimeout(timer);
    const parsed = parseFrontMatterDocument(source);
    hasFrontMatter.value = parsed.hasFrontMatter;
    fields.value = { ...parsed.fields };
  },
  { immediate: true },
);

onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <form v-if="hasFrontMatter" class="metadata" @submit.prevent="apply">
    <div v-for="{ field, type } in INPUTS" :key="field" class="gt-input-field">
      <label class="gt-input-label" :for="`${id}-${field}`">{{ t(`frontMatter.${field}Label`) }}</label>
      <input
        :id="`${id}-${field}`"
        v-model="fields[field]"
        :type="type"
        class="gt-input gt-input--sm"
        autocomplete="off"
        :readonly="readonly"
        @input="applySoon"
      />
      <span v-if="field === 'tags'" class="mh-hint mh-hint--small">{{ t("frontMatter.tagsHint") }}</span>
    </div>
    <p class="mh-hint mh-hint--small">{{ t("frontMatter.note") }}</p>
  </form>
  <template v-else>
    <p class="mh-hint metadata__empty">{{ t("frontMatter.emptyHint") }}</p>
    <GTButton size="sm" variant="outlined" :disabled="readonly" @click="insert">
      {{ t("frontMatter.insert") }}
    </GTButton>
  </template>
</template>

<style scoped lang="scss">
.metadata {
  display: flex;
  flex-direction: column;
  gap: 10px;

  &__empty {
    margin: 4px 4px 10px;
  }
}
</style>
