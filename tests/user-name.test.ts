import { randomBytes } from "node:crypto";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { admin, app } from "./helpers";
import { auth, handleAuthRequest } from "../src/server/auth";
import { createFamilyWithOwnerInvitation } from "../src/server/admin";
import { registerWithInvitation } from "../src/server/onboarding";
import { resetRateLimits } from "../src/server/ratelimit";
import { USER_NAME_MAX, cleanUserName } from "../src/lib/user-name";

const sfx = Math.random().toString(36).slice(2, 8);
const mail = (k: string) => `${k}-${sfx}@example.test`;
// Random per run: no credential literal in the repository.
const PW = "Tst-" + randomBytes(12).toString("base64url");
const headers = new Headers({ "x-forwarded-for": "203.0.113.19" });

const families: string[] = [];
const emails: string[] = [];

afterEach(() => resetRateLimits());
afterAll(async () => {
  await admin.family.deleteMany({ where: { id: { in: families } } });
  await admin.user.deleteMany({ where: { email: { in: emails } } });
  await app.$disconnect();
  await admin.$disconnect();
});

async function signedIn(key: string, name: string) {
  const email = mail(key);
  emails.push(email);
  const fam = await createFamilyWithOwnerInvitation(admin, { name: `Familie Muster ${sfx}`, ownerEmail: email });
  families.push(fam.familyId);
  const { userId } = await registerWithInvitation({ token: fam.token, name, phrase: PW }, headers);
  const r = await auth.api.signInEmail({ body: { email, password: PW }, headers, returnHeaders: true });
  const cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  return { userId, session: new Headers({ ...Object.fromEntries(headers), cookie }) };
}

describe("cleanUserName", () => {
  it("turns line breaks and other control characters into single spaces", () => {
    expect(cleanUserName("  Max\r\nMuster\u0007 \t Jr. ")).toBe("Max Muster Jr.");
    expect(cleanUserName("A B\u0085C")).toBe("A B C");
  });

  it("cuts at USER_NAME_MAX whole characters", () => {
    expect(cleanUserName("x".repeat(500))).toHaveLength(USER_NAME_MAX);
    const emoji = cleanUserName("😀".repeat(150));
    expect(Array.from(emoji)).toHaveLength(USER_NAME_MAX);
    expect(emoji).toBe("😀".repeat(USER_NAME_MAX));
  });

  it("leaves ordinary names alone", () => {
    expect(cleanUserName("Olga Muster-Owner")).toBe("Olga Muster-Owner");
  });
});

describe("account name limits", () => {
  it("registration stores the cleaned name", async () => {
    const { userId } = await signedIn("reg", "Olga\nMuster");
    expect((await admin.user.findUniqueOrThrow({ where: { id: userId } })).name).toBe("Olga Muster");
  });

  it("the HTTP route /update-user is not served, even with a valid session", async () => {
    const { userId, session } = await signedIn("http", "Olga Muster");
    for (const path of ["update-user", "update-user/", "UPDATE-USER"]) {
      const res = await handleAuthRequest(
        new Request(`http://localhost:3000/api/auth/${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: "http://localhost:3000", "x-plan4ju-client-ip": "192.0.2.60", cookie: session.get("cookie")! },
          body: JSON.stringify({ name: "y".repeat(5000) }),
        }),
      );
      expect(res.status).toBe(404);
    }
    expect((await admin.user.findUniqueOrThrow({ where: { id: userId } })).name).toBe("Olga Muster");
  });

  it("any other name update is limited by the database hook", async () => {
    const { userId, session } = await signedIn("api", "Olga Muster");
    await auth.api.updateUser({ body: { name: "z".repeat(300) + "\nBcc: x" }, headers: session });
    const name = (await admin.user.findUniqueOrThrow({ where: { id: userId } })).name;
    expect(name).toBe("z".repeat(USER_NAME_MAX));
  });
});
