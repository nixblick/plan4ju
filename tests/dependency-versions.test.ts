// Guards the npm overrides in package.json (#34): prisma 6 pulls effect and deepmerge-ts in
// versions with known high advisories (GHSA-7589-6fvf-x4pw, GHSA-ggr8-5vv4-36mx).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function installedVersion(pkg: string): number[] {
  const file = join(process.cwd(), "node_modules", pkg, "package.json");
  const { version } = JSON.parse(readFileSync(file, "utf8")) as { version: string };
  return (version.split("-")[0] ?? "").split(".").map(Number);
}

function atLeast(actual: number[], min: number[]): boolean {
  for (let i = 0; i < min.length; i++) {
    const a = actual[i] ?? 0;
    const m = min[i] ?? 0;
    if (a !== m) return a > m;
  }
  return true;
}

describe("patched transitive dependencies", () => {
  it("effect is at least 3.22.1 (ReDoS in Schema.TemplateLiteral)", () => {
    expect(installedVersion("effect").join(".")).toSatisfy((v: string) =>
      atLeast(v.split(".").map(Number), [3, 22, 1]),
    );
  });

  it("deepmerge-ts is at least 8.0.0 (stack exhaustion on recursive graphs)", () => {
    expect(installedVersion("deepmerge-ts").join(".")).toSatisfy((v: string) =>
      atLeast(v.split(".").map(Number), [8, 0, 0]),
    );
  });
});
