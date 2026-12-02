import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("advisor responds to scenarios, inputs, and privacy settings", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/lab");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("AI Architecture");

  await page.getByLabel("Example scenario").selectOption("enterprise-docs");
  await expect(page.locator(".result-headline")).toContainText("its own copy");
  await expect(page.locator(".figures")).toContainText("6 machines");

  await page.getByRole("radio", { name: /Must stay on premises/ }).check();
  const cloud = page.locator(".option").filter({ hasText: "Cloud" });
  await expect(cloud).toContainText("Ruled out");

  const people = page.getByLabel("People with access");
  await people.fill("");
  await expect(page.getByText("Enter a number from 1 to 1,000,000.")).toBeVisible();
  await people.fill("100");
  await expect(page.getByText("Enter a number from 1 to 1,000,000.")).toHaveCount(0);

  await page.getByText("View costs as a table").click();
  await expect(page.locator(".table-toggle table").first()).toBeVisible();

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByLabel("People with access")).toHaveValue("2000");
  expect(errors).toEqual([]);
});

test("unverified benchmarks never appear in the public build", async ({ page }) => {
  await page.goto("/lab");
  await expect(page.locator(".lab-perf")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("Unverified");
});

test("lab and case study pages pass accessibility checks", async ({ page }) => {
  for (const path of ["/lab", "/work/ai-architecture-advisor"]) {
    await page.goto(path);
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(results.violations, path).toEqual([]);
  }
});

test("case study page links back and expands sections", async ({ page }) => {
  await page.goto("/work/ai-architecture-advisor");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("AI Architecture Advisor");
  await page.getByText("Technical decisions").click();
  await expect(page.getByText("Formulas, not a language model")).toBeVisible();
  await page.getByRole("link", { name: "AI Lab" }).click();
  await expect(page).toHaveURL(/\/lab$/);
});

test("no page is wider than the smallest phone screen", async ({ browser }) => {
  // A plain 320px window, which can't stretch to fit wide content.
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await context.newPage();
  for (const path of ["/", "/lab", "/work/ai-architecture-advisor"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, path).toBeLessThanOrEqual(320);
  }
  await context.close();
});
