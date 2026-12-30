import { onUnmounted, shallowRef } from "vue";

export type NoticeKind = "success" | "error" | "info";

export interface NoticeAction {
  label: string;
  run: () => unknown;
}

export interface Notice {
  id: number;
  kind: NoticeKind;
  message: string;
  action?: NoticeAction;
}

export type Notify = (kind: NoticeKind, message: string, action?: NoticeAction) => void;

const VISIBLE_MS = 4200;

/** The message at the bottom of the window. A new one replaces it; errors stay until closed. */
export function useNotice() {
  const notice = shallowRef<Notice | null>(null);
  let nextId = 1;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function dismiss() {
    clearTimeout(timer);
    notice.value = null;
  }

  const notify: Notify = (kind, message, action) => {
    clearTimeout(timer);
    notice.value = { id: nextId++, kind, message, action };
    if (kind !== "error") {
      timer = setTimeout(dismiss, VISIBLE_MS);
    }
  };

  onUnmounted(() => clearTimeout(timer));

  return { notice, notify, dismiss };
}
