import { expect, test, type Locator } from "@playwright/test";
import {
  api,
  createCleanup,
  photoFile,
  signInAsAdmin,
  uniqueName,
  useEnglish,
} from "./support";

async function readNumber(locator: Locator): Promise<number> {
  const text = await locator.innerText();
  return Number(text.replace(/[^\d.-]/g, ""));
}

test.describe("dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test("shows the total, every status, and every category with exact counts", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const cleanup = createCleanup();
    const populatedCategoryName = uniqueName("Dashboard category");
    const emptyCategoryName = uniqueName("Empty category");
    const goodName = uniqueName("Dashboard good asset");
    const outName = uniqueName("Dashboard out asset");
    let populatedCategoryId: string | undefined;
    let emptyCategoryId: string | undefined;
    let goodId: string | undefined;
    let outId: string | undefined;

    try {
      await signInAsAdmin(page);
      const adminApi = api(page);

      const populatedCategory = await adminApi.createCategory({
        name: populatedCategoryName,
      });
      populatedCategoryId = cleanup.category(populatedCategory.id);

      const emptyCategory = await adminApi.createCategory({
        name: emptyCategoryName,
      });
      emptyCategoryId = cleanup.category(emptyCategory.id);

      const good = await adminApi.createAsset({
        name: goodName,
        categoryId: populatedCategory.id,
        status: "good",
        location: { lat: 24.7136, lng: 46.6753 },
        photo: photoFile(),
      });
      goodId = cleanup.asset(good.id);

      const out = await adminApi.createAsset({
        name: outName,
        categoryId: populatedCategory.id,
        status: "out_of_service",
        location: { lat: 24.8, lng: 46.7 },
        photo: photoFile(),
      });
      outId = cleanup.asset(out.id);

      await page.goto("/dashboard");
      await page.waitForURL((url) => url.pathname === "/");
      await expect(
        page.getByRole("heading", { name: "Dashboard" }),
      ).toBeVisible();
      await expect(page.getByText(/^Welcome, .+\.$/)).toBeVisible();
      await expect(
        page.getByText("System Admin", { exact: true }),
      ).toBeVisible();
      const quickLinks = page.getByRole("region", { name: "Quick access" });
      await expect(quickLinks.getByRole("link", { name: "Assets" })).toBeVisible();
      await expect(quickLinks.getByRole("link", { name: "Map" })).toBeVisible();
      await expect(quickLinks.getByRole("link", { name: "Users" })).toBeVisible();
      await expect(
        quickLinks.getByRole("link", { name: "Categories" }),
      ).toBeVisible();
      await expect(
        quickLinks.getByRole("link", { name: "Dashboard" }),
      ).toHaveCount(0);

      const totalCard = page.getByTestId("kpi-total");
      await expect(totalCard).toBeVisible();
      const total = await readNumber(totalCard.locator("p span"));
      expect(total).toBeGreaterThanOrEqual(2);

      const statusTable = page.getByTestId("status-table");
      await expect(statusTable).toBeVisible();

      const statusCounts: Record<string, number> = {};
      for (const label of ["Good", "Needs maintenance", "Out of service"]) {
        const row = statusTable.getByRole("row").filter({ hasText: label });
        await expect(row).toHaveCount(1);
        statusCounts[label] = await readNumber(row.locator("td").last());
      }

      expect(statusCounts.Good).toBeGreaterThanOrEqual(1);
      expect(statusCounts["Out of service"]).toBeGreaterThanOrEqual(1);
      expect(total).toBe(
        statusCounts.Good +
          statusCounts["Needs maintenance"] +
          statusCounts["Out of service"],
      );

      const categoryTable = page.getByTestId("category-table");
      await expect(categoryTable).toBeVisible();

      const populatedRow = categoryTable
        .getByRole("row")
        .filter({ hasText: populatedCategoryName });
      await expect(populatedRow).toHaveCount(1);
      expect(await readNumber(populatedRow.locator("td").last())).toBe(2);

      const emptyRow = categoryTable
        .getByRole("row")
        .filter({ hasText: emptyCategoryName });
      await expect(emptyRow).toHaveCount(1);
      expect(await readNumber(emptyRow.locator("td").last())).toBe(0);

      await expect(
        page.getByText(
          "No assets are registered yet. Every category and status is shown with 0.",
        ),
      ).toHaveCount(0);
    } finally {
      await cleanup.run(page);
    }

    const adminApi = api(page);
    await expect(adminApi.getAsset(goodId!)).rejects.toMatchObject({
      status: 404,
    });
    await expect(adminApi.getAsset(outId!)).rejects.toMatchObject({
      status: 404,
    });
    const categories = await adminApi.getCategories();
    const categoryIds = categories.map((category) => category.id);
    expect(categoryIds).not.toContain(populatedCategoryId);
    expect(categoryIds).not.toContain(emptyCategoryId);
  });
});
