import { describeKey, isApplePlatform, parseKeys } from "@grundtone/vue";

function describe(chord: string) {
  const apple = isApplePlatform();
  return { apple, keys: parseKeys(chord).map((key) => describeKey(key, apple)) };
}

/** A chord as plain text, e.g. "⇧⌘S" on macOS and "Shift+Ctrl+S" elsewhere. */
export function shortcutText(chord: string): string {
  const { apple, keys } = describe(chord);
  return keys.map((key) => key.symbol).join(apple ? "" : "+");
}

/** The same chord in words, for screen readers. */
export function shortcutName(chord: string): string {
  return describe(chord)
    .keys.map((key) => key.name)
    .join(" ");
}
