import { formatQuantity } from "@/lib/recipes";
import { CATEGORIES, CATEGORY_ICONS, type Category } from "@/lib/shopping-categories";

export type ItemTextData = {
  name: string;
  quantity: number | null;
  unit: string | null;
  category: Category;
  done: boolean;
};

// Small text behind the product: note, shops and recipe. The shop the entry is grouped under is left out,
// the group heading already names it (customer feedback on 0.9.5); other shops of the entry stay.
export function itemMeta(
  item: { note: string | null; shopIds: string[]; fromRecipes: string[] },
  shops: { id: string; name: string }[],
  groupShopId = "",
) {
  const shopNames = shops.filter((s) => s.id !== groupShopId && item.shopIds.includes(s.id)).map((s) => s.name);
  return [item.note, shopNames.length ? shopNames.join(", ") : null, item.fromRecipes.length ? `aus Rezept ${item.fromRecipes.map((t) => `„${t}“`).join(", ")}` : null]
    .filter(Boolean)
    .join(" · ");
}

export const amount = (i: Pick<ItemTextData, "quantity" | "unit">) => [formatQuantity(i.quantity), i.unit].filter(Boolean).join(" ");

// Compact line (customer wish #29): pictogram of the category in front of every entry, open or done,
// then amount and name, note and shops small behind.
// Spans only: the text sits inside a <summary>, which only takes phrasing content.
export function ItemText({ item, meta }: { item: ItemTextData; meta: string }) {
  return (
    <span className="flex min-w-0 items-baseline gap-2">
      <span className="shrink-0 text-base leading-none" role="img" aria-label={CATEGORIES[item.category]} title={CATEGORIES[item.category]} data-testid="item-icon">
        {CATEGORY_ICONS[item.category]}
      </span>
      <span className={`min-w-0 break-words ${item.done ? "text-stone-500 line-through" : ""}`}>
        {amount(item) ? <span className="font-medium tabular-nums">{amount(item)} </span> : null}
        <span data-testid="item-name">{item.name}</span>
        {meta ? <span className="ml-1 text-xs text-stone-500">{meta}</span> : null}
      </span>
    </span>
  );
}
