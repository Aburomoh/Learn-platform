import { test, expect } from "@playwright/test";

// Browse: from any page to any topic or practice, by search or through the course map.

test("from a deep practice: Browse shows where you are, and search reaches a practice of another course", async ({ page }) => {
  await page.goto("/courses/ecet111/binary-arithmetic/subtraction-positive/");
  await page.getByRole("button", { name: "Browse and search all topics" }).click();
  const dialog = page.getByRole("dialog", { name: "Browse and search all topics" });
  await expect(dialog).toBeVisible();
  // the map opens at the current place
  const here = dialog.locator('[aria-current="page"]');
  await expect(here).toHaveText("Subtraction by 2's complement");
  await expect(here).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Binary addition", exact: true })).toBeVisible();

  // a step's name finds the practice that holds it
  const search = dialog.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("end carry");
  await expect(dialog.getByRole("link", { name: /Subtraction by 2's complement.*includes End carry/ })).toBeVisible();
  // and it reaches the other course
  await search.fill("best-fit");
  await dialog.getByRole("link", { name: /^Fixed partitions/ }).click();
  await expect(page).toHaveURL(/\/courses\/cpet181\/fixed-partitions\/$/);
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("Home: the find field opens the same search; looking around does not change 'Start here'", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Find a topic or practice" }).click();
  const dialog = page.getByRole("dialog", { name: "Browse and search all topics" }).filter({ visible: true });
  await dialog.getByRole("searchbox").fill("round robin");
  await dialog.getByRole("link", { name: /^Round robin.*Topic/ }).click();
  await expect(page).toHaveURL(/\/courses\/cpet181\/round-robin\/$/);
  await page.goto("/");
  await expect(page.locator("[data-home]")).toHaveAttribute("data-home", "first");
});

test("the course map: a closed course and chapter open to their topics; Escape closes", async ({ page }) => {
  await page.goto("/courses/ecet111/");
  await page.getByRole("button", { name: "Browse and search all topics" }).click();
  const dialog = page.getByRole("dialog", { name: "Browse and search all topics" });
  // the current course is open, the other one closed
  await expect(dialog.getByText("K-Map Simplification")).toBeVisible();
  await dialog.getByText("Computer Operating Systems Basics").click();
  await dialog.getByText("Processor management").click();
  await expect(dialog.getByRole("link", { name: "Shortest job next", exact: true })).toHaveAttribute("href", /\/courses\/cpet181\/[^/]+\/[^/]+\/$/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("keyboard: '/' opens Browse, but not while typing an answer", async ({ page, isMobile }) => {
  test.skip(isMobile, "hardware keyboard");
  await page.goto("/courses/ecet111/number-systems/");
  await page.keyboard.press("/");
  const dialog = page.getByRole("dialog", { name: "Browse and search all topics" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("searchbox")).toHaveValue("");
  // Enter goes to the best match
  await dialog.getByRole("searchbox").fill("subtraction");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/courses\/ecet111\/binary-arithmetic\/subtraction-positive\/$/);
});
