import { computed, nextTick } from "vue";
import type { OverflowMenuGroup, OverflowMenuItem } from "@grundtone/vue";
import { shortcutName, shortcutText } from "../lib/shortcutText";
import { useCommands } from "./useCommands";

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

const DANGER = new Set(["file.delete"]);

/** Commands and one-off actions as the items of a Grundtone menu, and what choosing one does. */
export function useMenuSections(sections: () => MenuSection[]) {
  const commands = useCommands();

  const groups = computed<OverflowMenuGroup[]>(() =>
    sections()
      .map((section, sectionIndex) => ({
        label: section.label,
        items: section.items.flatMap((item, index): OverflowMenuItem[] => {
          if (typeof item !== "string") {
            const { run: _run, ...rest } = item;
            return [{ ...rest, value: `${sectionIndex}:${index}` }];
          }
          if (!commands.isVisible(item)) {
            return [];
          }
          const command = commands.find(item);
          const chord = command.shortcuts?.[0];
          return [
            {
              label: commands.label(item),
              value: item,
              icon: command.icon,
              danger: DANGER.has(item),
              disabled: !commands.isEnabled(item),
              ...(chord ? { hint: shortcutText(chord), hintLabel: shortcutName(chord) } : {}),
            },
          ];
        }),
      }))
      .filter((section) => section.items.length > 0),
  );

  async function onSelect(item: OverflowMenuItem) {
    const [section, index] = String(item.value).split(":").map(Number);
    const action = index === undefined ? undefined : sections()[section!]?.items[index];

    // The menu hands focus back to where it was; a dialog or search field must open after that.
    await nextTick();
    if (action && typeof action !== "string") {
      action.run();
    } else {
      commands.run(String(item.value));
    }
  }

  return { groups, onSelect };
}
