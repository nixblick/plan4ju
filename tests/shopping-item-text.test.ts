import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ItemText, itemMeta, type ItemTextData } from "@/app/einkauf/item-text";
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

// Customer feedback on 0.9.5: the small text behind the product does not repeat the shop of the group heading.
describe("small text behind the product", () => {
  const shops = [
    { id: "s1", name: "Supermarkt" },
    { id: "s2", name: "Drogerie" },
  ];
  const item = { note: "die milde", shopIds: ["s1", "s2"], fromRecipes: [] as string[] };

  it("leaves out the shop of the group heading and keeps the others", () => {
    expect(itemMeta(item, shops, "s1")).toBe("die milde · Drogerie");
    expect(itemMeta({ ...item, shopIds: ["s1"] }, shops, "s1")).toBe("die milde");
  });

  it("names all shops where there is no shop heading (done entries, group without shop)", () => {
    expect(itemMeta(item, shops)).toBe("die milde · Supermarkt, Drogerie");
    expect(itemMeta({ note: null, shopIds: [], fromRecipes: ["Curry"] }, shops, "ohne")).toBe("aus Rezept „Curry“");
  });
});
