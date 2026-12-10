import { randomBytes } from "node:crypto";
import { hash } from "@node-rs/argon2";
import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";

// Customer feedback on 0.9.5: the shopping list still needed sideways swiping on a phone. A realistic list
// (several shops, entries in more than one shop, long names, notes) must fit 320, 375 and 390 px without
// horizontal scrolling, also with the add panel and an edit panel open. Test data is invented.
const run = randomBytes(4).toString("hex");
const admin = new PrismaClient({ datasourceUrl: process.env.DATABASE_ADMIN_URL });
const who = { name: "Anna Muster", email: `anna-eb-${run}@example.test`, phrase: randomBytes(12).toString("base64url") };
let familyId = "";

const ITEMS: { name: string; quantity?: number; unit?: string; note?: string; shops: string[] }[] = [
  { name: "Butter", quantity: 2, unit: "Stück", shops: ["Supermarkt"] },
  { name: "Pfefferminztee", quantity: 1, shops: ["Supermarkt", "Drogerie"] },
  { name: "Schlagsahne", quantity: 2, shops: ["Supermarkt"] },
  { name: "Vollkornspaghetti", quantity: 500, unit: "g", note: "die dünnen", shops: ["Supermarkt"] },
  { name: "Sonnencreme Lichtschutzfaktor 50", shops: ["Drogerie"] },
  { name: "Feuchttücher", shops: ["Drogerie", "Supermarkt"] },
  { name: "Glühbirnen E27", quantity: 4, shops: ["Baumarkt"] },
  { name: "Holzschrauben", quantity: 1, unit: "Schachtel", shops: ["Baumarkt"] },
  { name: "Teelichter", quantity: 100, shops: ["Möbelhaus"] },
  { name: "Mineralwasser still", quantity: 2, unit: "Kisten", shops: ["Getränkemarkt", "Supermarkt"] },
  { name: "Apfelschorle", quantity: 1, unit: "Kiste", shops: ["Getränkemarkt"] },
  { name: "Rinderhackfleisch", quantity: 400, unit: "g", shops: ["Supermarkt"] },
  { name: "Bananen", quantity: 6, shops: ["Supermarkt"] },
  { name: "Gouda mittelalt", quantity: 250, unit: "g", note: "am Stück", shops: ["Supermarkt"] },
  { name: "Druckerpapier", shops: [] },
  { name: "Superlangesproduktohneleerzeichenzumtestendesumbruchs", shops: ["Supermarkt", "Drogerie", "Baumarkt"] },
];

async function noOverflow(p: Page, label: string) {
  const r = await p.evaluate(() => {
    const client = document.documentElement.clientWidth;
    const wide = [...document.querySelectorAll("body *")]
      .filter((e) => e.getBoundingClientRect().right > client + 0.5 && e.getClientRects().length)
      .slice(0, 5)
      .map((e) => `${e.tagName.toLowerCase()}.${(e as HTMLElement).className}`.slice(0, 120));
    return { scroll: document.documentElement.scrollWidth, client, wide };
  });
  expect(r.scroll, `${label}: ${r.scroll} > ${r.client} ${r.wide.join(" | ")}`).toBeLessThanOrEqual(r.client);
}

test.beforeAll(async () => {
  const fam = await admin.family.create({ data: { name: `Familie Muster ${run}`, timezone: "Europe/Berlin" } });
  familyId = fam.id;
  const u = await admin.user.create({ data: { id: `anna-eb-${run}`, name: who.name, email: who.email, emailVerified: true } });
  await admin.account.create({
    data: { id: `acc-anna-eb-${run}`, accountId: u.id, providerId: "credential", userId: u.id, password: await hash(who.phrase, { memoryCost: 19456, timeCost: 2, parallelism: 1 }) },
  });
  await admin.familyMembership.create({ data: { familyId, userId: u.id, role: "OWNER" } });
  await admin.familyProfile.create({ data: { familyId, displayName: who.name, userId: u.id } });
  const shopNames = ["Supermarkt", "Drogerie", "Baumarkt", "Möbelhaus", "Getränkemarkt"];
  const shops = new Map<string, string>();
  for (const [position, name] of shopNames.entries()) shops.set(name, (await admin.shop.create({ data: { familyId, name, position } })).id);
  for (const i of ITEMS) {
    const item = await admin.shoppingItem.create({ data: { familyId, name: i.name, quantity: i.quantity, unit: i.unit, note: i.note, createdById: u.id } });
    for (const s of i.shops) await admin.shoppingItemShop.create({ data: { familyId, itemId: item.id, shopId: shops.get(s)! } });
  }
});

test.afterAll(async () => {
  await admin.family.deleteMany({ where: { id: familyId } });
  await admin.user.deleteMany({ where: { email: who.email } });
  await admin.$disconnect();
});

// One sign-in for all widths: the sign-in limit (5 per minute) is shared with the other specs of the run.
test("Einkaufsliste ohne seitliches Wischen bei 320, 375 und 390 px", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  await p.goto("/anmelden");
  await p.getByLabel("E-Mail-Adresse").fill(who.email);
  await p.getByLabel("Kennwort").fill(who.phrase);
  await p.getByRole("button", { name: /Anmelden/ }).click();
  await p.getByRole("button", { name: "Öffnen" }).click();
  await expect(p.getByTestId("week")).toBeVisible();
  const drogerie = (await admin.shop.findFirst({ where: { familyId, name: "Drogerie" } }))!.id;

  for (const width of [320, 375, 390]) {
    await p.setViewportSize({ width, height: 844 });
    await p.goto("/einkauf");
    // an entry with several shops shows under each of them (plan4ju-feedback#17)
    await expect(p.getByTestId("open-item")).toHaveCount(ITEMS.reduce((n, i) => n + Math.max(1, i.shops.length), 0));
    const supermarkt = p.getByTestId("shop-group").filter({ has: p.getByRole("heading", { name: "Supermarkt", exact: true }) });
    await noOverflow(p, `${width} Liste`);
    // the row does not repeat the shop of its group heading, other shops stay
    await expect(p.getByTestId("open-item").filter({ hasText: "Schlagsahne" }).getByTestId("item-edit")).not.toContainText("Supermarkt");
    await expect(supermarkt.getByTestId("open-item").filter({ hasText: "Pfefferminztee" }).getByTestId("item-edit")).toContainText("Drogerie");
    await expect(supermarkt.getByTestId("open-item").filter({ hasText: "Pfefferminztee" }).getByTestId("item-edit")).not.toContainText("Supermarkt");
    await p.getByText("+ Eintrag hinzufügen").click();
    await noOverflow(p, `${width} Hinzufügen offen`);
    await supermarkt.getByTestId("open-item").filter({ hasText: "Pfefferminztee" }).getByTestId("item-name").click();
    await expect(p.getByRole("button", { name: "Speichern" })).toBeVisible();
    await noOverflow(p, `${width} Bearbeiten offen`);
    await p.goto(`/einkauf?laden=${drogerie}`);
    await noOverflow(p, `${width} Filter Drogerie`);
  }
  await ctx.close();
});
