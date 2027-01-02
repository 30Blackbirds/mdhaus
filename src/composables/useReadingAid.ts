import { onBeforeUnmount, onMounted, watch, type Ref } from "vue";
import { READING_HEIGHT, readingLine, readingParts, readingStops } from "../lib/readingAid";

export const DIMMED_CLASS = "is-dimmed";

const STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
const SCROLL_KEYS = ["PageDown", "PageUp", "Home", "End", " "];

/**
 * Dims everything but the paragraph that is being read. It follows the scrolling, and the up and down
 * arrows, a click and the Tab key choose a paragraph.
 */
export function useReadingAid(options: {
  scroller: Ref<HTMLElement | null>;
  article: Ref<HTMLElement | null>;
  enabled: () => boolean;
}) {
  const { scroller, article, enabled } = options;
  let parts: HTMLElement[] = [];
  let stops: HTMLElement[][] = [];
  let current = 0;
  /** A paragraph was chosen, so it stays until the user scrolls. */
  let chosen = false;
  let frame = 0;

  /** Top and bottom of a stop, measured from the top of the scrolled content. */
  function edges(stop: HTMLElement[]) {
    const offset = scroller.value!.scrollTop - scroller.value!.getBoundingClientRect().top;
    return {
      top: stop[0]!.getBoundingClientRect().top + offset,
      bottom: stop[stop.length - 1]!.getBoundingClientRect().bottom + offset,
    };
  }

  function light(index: number) {
    current = index;
    const lit = new Set(stops[index]);
    for (const part of parts) {
      part.classList.toggle(DIMMED_CLASS, !lit.has(part));
    }
  }

  function follow() {
    const view = scroller.value;
    if (!view || chosen || stops.length === 0) {
      return;
    }
    const line = readingLine({
      scrollTop: view.scrollTop,
      scrollMax: view.scrollHeight - view.clientHeight,
      height: view.clientHeight,
      start: edges(stops[0]!).top,
      end: edges(stops[stops.length - 1]!).bottom,
    });
    const next = stops.findIndex((stop) => edges(stop).top > line + 1);
    light(next < 0 ? stops.length - 1 : Math.max(0, next - 1));
  }

  /** Looks at the document again: call it when the text has been drawn. */
  function refresh() {
    parts.forEach((part) => part.classList.remove(DIMMED_CLASS));
    parts = enabled() && article.value ? readingParts(article.value) : [];
    stops = readingStops(parts);
    chosen = false;
    follow();
  }

  /** Lights the paragraph that an element is in. */
  function choose(target: EventTarget | null) {
    const index = stops.findIndex((stop) => stop.some((part) => part.contains(target as Node | null)));
    if (index >= 0) {
      chosen = true;
      light(index);
    }
  }

  function scrollBy(distance: number) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.value!.scrollBy({ top: distance, behavior: calm ? "auto" : "smooth" });
  }

  /** False when there is nothing further that way, so the key scrolls as usual. */
  function step(direction: number): boolean {
    const view = scroller.value!;
    const visible = { top: view.scrollTop, bottom: view.scrollTop + view.clientHeight };
    const now = edges(stops[current]!);
    const tall = now.bottom - now.top > view.clientHeight;
    if (tall && (direction > 0 ? now.bottom > visible.bottom : now.top < visible.top)) {
      chosen = true;
      scrollBy(direction * view.clientHeight * READING_HEIGHT);
      return true;
    }
    const stop = stops[current + direction];
    if (!stop) {
      return false;
    }
    chosen = true;
    light(current + direction);
    const { top, bottom } = edges(stop);
    // A tall one starts near the top of the window, with some air above it.
    const middle = top + Math.min(bottom - top, view.clientHeight * 0.6) / 2;
    scrollBy(middle - view.clientHeight * READING_HEIGHT - view.scrollTop);
    return true;
  }

  function onKeydown(event: KeyboardEvent) {
    if (stops.length === 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
      return;
    }
    const direction = STEPS[event.key];
    if (direction && step(direction)) {
      event.preventDefault();
    } else if (direction || SCROLL_KEYS.includes(event.key)) {
      chosen = false;
    }
  }

  function onUserScroll() {
    chosen = false;
  }

  /** On the view itself and not on the text: the scroll bar. */
  function onPointerdown(event: PointerEvent) {
    if (event.target === scroller.value) {
      chosen = false;
    }
  }

  function followSoon() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(follow);
  }

  const onChoose = (event: Event) => choose(event.target);

  onMounted(() => {
    const view = scroller.value!;
    view.addEventListener("scroll", followSoon, { passive: true });
    view.addEventListener("wheel", onUserScroll, { passive: true });
    view.addEventListener("pointerdown", onPointerdown);
    view.addEventListener("keydown", onKeydown);
    view.addEventListener("click", onChoose);
    view.addEventListener("focusin", onChoose);
    window.addEventListener("resize", followSoon);
  });

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", followSoon);
  });

  watch(enabled, refresh, { flush: "post" });

  return { refresh, choose };
}
