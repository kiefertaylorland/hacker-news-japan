import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@sentry/nextjs/config", () => ({ withSentryConfig: (config: unknown) => config }));

afterEach(() => {
  vi.resetModules();
});

async function hostRedirect() {
  const { default: config } = await import("../../next.config");
  const rules = await config.redirects!();
  expect(rules).toHaveLength(1);
  return rules[0];
}

// Next.js matches a `has` host value as `^value$` against the lower-cased host without its port.
function matchesHost(value: string, host: string) {
  return new RegExp(`^${value}$`).test(host);
}

describe("old production host redirect", () => {
  it("permanently redirects every path to the same path on the new host", async () => {
    const rule = await hostRedirect();
    expect(rule.source).toBe("/:path*");
    expect(rule.destination).toBe("https://japannews.kieferland.dev/:path*");
    expect(rule).toMatchObject({ permanent: true });
    expect(rule).not.toHaveProperty("statusCode");
  });

  it("applies only to the exact old production host", async () => {
    const rule = await hostRedirect();
    expect(rule.missing).toBeUndefined();
    expect(rule.has).toHaveLength(1);
    const [condition] = rule.has!;
    expect(condition.type).toBe("host");
    const value = condition.value!;

    expect(matchesHost(value, "hacker-news-japan.vercel.app")).toBe(true);
    for (const host of [
      "japannews.kieferland.dev",
      "localhost",
      "hacker-news-japan-git-main-kiefer-lands-projects.vercel.app",
      "hacker-news-japan-abc123-kiefer-lands-projects.vercel.app",
      "hacker-news-japanxvercel.app",
      "hacker-news-japan.vercel.app.example.com",
      "www.hacker-news-japan.vercel.app",
    ]) {
      expect(matchesHost(value, host), host).toBe(false);
    }
  });
});
