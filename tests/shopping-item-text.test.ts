import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ItemText, type ItemTextData } from "@/app/einkauf/item-text";
import { CATEGORIES, CATEGORY_ICONS } from "@/lib/shopping-categories";

// #29, scenario 2: every entry of the shopping list shows its category pictogram in front of the
// product, open entries as well as those in the "Erledigt" box.
const base: ItemTextData = { name: "Gouda", quantity: 1, unit: "Stück", category: "KAESE", done: false };

describe("shopping list line (#29)", () => {
  for (const done of [false, true]) {
    it(`shows the category pictogram in front of the name (${done ? "done" : "open"})`, () => {
      const html = renderToStaticMarkup(createElement(ItemText, { item: { ...base, done }, meta: "" }));
      expect(html).toContain('data-testid="item-icon"');
      expect(html).toContain(CATEGORY_ICONS[base.category]);
      expect(html).toContain(`aria-label="${CATEGORIES[base.category]}"`);
      expect(html.indexOf('data-testid="item-icon"')).toBeLessThan(html.indexOf('data-testid="item-name"'));
    });
  }
});
