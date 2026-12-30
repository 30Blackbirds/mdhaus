<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useI18n } from "../i18n/useI18n";
import { findCachedContentMatches } from "../lib/fileTree";
import { basename, displayFolder, relativePath } from "../lib/paths";
import { findSnippets, type SearchSnippet } from "../lib/searchSnippets";

const props = defineProps<{
  workspaceRoot: string;
  workspaceFiles: string[];
  cacheRevision: number;
  getCachedContents: () => Record<string, string>;
  readSources: (paths: readonly string[]) => Promise<Record<string, string>>;
}>();

const emit = defineEmits<{
  /** `line` is null when only the file name matched. */
  select: [path: string, line: number | null];
}>();

interface SearchResult {
  path: string;
  snippets: SearchSnippet[];
}

const MIN_LENGTH = 2;
const DELAY_MS = 300;
/** Text is only read for the first files, so a common word does not load the whole folder. */
const MAX_RESULTS = 100;

const query = defineModel<string>("query", { required: true });
const results = shallowRef<SearchResult[]>([]);
const searching = ref(false);
const input = ref<HTMLInputElement | null>(null);
const { t } = useI18n();

const needle = computed(() => query.value.trim().toLowerCase());
const tooShort = computed(() => needle.value.length < MIN_LENGTH);

let generation = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

async function findPaths(text: string): Promise<string[]> {
  const cached = props.getCachedContents();
  const matches = findCachedContentMatches(cached, text);
  const onDisk = await invoke<string[]>("search_markdown_content", {
    root: props.workspaceRoot,
    query: text,
  }).catch(() => []);
  for (const path of onDisk) {
    // Open files are searched as they are in the editor, not as they are on disk.
    if (!(path in cached)) {
      matches.add(path);
    }
  }

  return props.workspaceFiles.filter(
    (path) =>
      matches.has(path) || relativePath(path, props.workspaceRoot).toLowerCase().includes(text),
  );
}

async function search() {
  const current = ++generation;
  const text = needle.value;
  const paths = (await findPaths(text)).slice(0, MAX_RESULTS);
  if (current !== generation) {
    return;
  }
  const sources = await props.readSources(paths);
  if (current !== generation) {
    return;
  }
  results.value = paths.map((path) => ({ path, snippets: findSnippets(sources[path] ?? "", text) }));
  searching.value = false;
}

watch(
  [needle, () => props.cacheRevision, () => props.workspaceFiles],
  () => {
    clearTimeout(timer);
    generation += 1;
    if (tooShort.value) {
      results.value = [];
      searching.value = false;
      return;
    }
    searching.value = true;
    timer = setTimeout(() => void search(), DELAY_MS);
  },
  { immediate: true },
);

onMounted(() => input.value?.focus());
onUnmounted(() => {
  clearTimeout(timer);
  generation += 1;
});

defineExpose({ focus: () => input.value?.select() });
</script>

<template>
  <header class="search__header">
    <h2>{{ t("search.title") }}</h2>
    <input
      ref="input"
      v-model="query"
      type="search"
      class="gt-input gt-input--sm"
      autocomplete="off"
      spellcheck="false"
      :aria-label="t('search.label')"
    />
  </header>

  <div class="search__results" aria-live="polite">
    <p v-if="tooShort" class="mh-hint">{{ t("search.tooShort") }}</p>
    <p v-else-if="results.length === 0" class="mh-hint">
      {{ searching ? t("search.searching") : t("search.none") }}
    </p>
    <template v-else>
      <p class="mh-hint mh-hint--small">
        {{ results.length === 1 ? t("search.oneFile") : t("search.files", { count: results.length }) }}
      </p>
      <button
        v-for="result in results"
        :key="result.path"
        type="button"
        class="mh-row mh-row--stacked"
        @click="emit('select', result.path, result.snippets[0]?.line ?? null)"
      >
        <span>
          <strong>{{ basename(result.path) }}</strong>
          <span class="mh-row__detail"> {{ displayFolder(result.path, workspaceRoot) }}</span>
        </span>
        <span v-for="snippet in result.snippets" :key="snippet.line" class="search__snippet">
          …{{ snippet.before }}<mark>{{ snippet.match }}</mark>{{ snippet.after }}
        </span>
      </button>
    </template>
  </div>
</template>

<style scoped lang="scss">
.search {
  &__header {
    padding: 10px 10px 8px;

    h2 {
      margin: 0 0 6px 4px;
      font-size: 13px;
      font-weight: 700;
    }
  }

  &__results {
    flex: 1;
    min-height: 0;
    padding: 0 10px 12px;
    overflow: auto;

    p {
      margin: 4px 4px 8px;
    }

    strong {
      font-weight: 600;
    }
  }

  &__snippet {
    overflow: hidden;
    color: var(--color-text-secondary);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

mark {
  padding: 0 1px;
  background: var(--color-warning-light);
  color: var(--color-text);
}
</style>
