import { expect, test } from "@playwright/test";
import {
  api,
  createCleanup,
  photoFile,
  signInAsAdmin,
  uniqueName,
  useEnglish,
} from "./support";

test.describe("asset map", () => {
  test.beforeEach(async ({ page }) => {
    await useEnglish(page);
  });

  test("shows status markers, details, and filtered results", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const cleanup = createCleanup();
    const token = uniqueName("Map pair");
    const categoryName = uniqueName("Map category");
    const goodName = `${token} good`;
    const outName = `${token} out of service`;
    let categoryId: string | undefined;
    let goodId: string | undefined;
    let outId: string | undefined;
    let goodAssetNumber = "";
    let outAssetNumber = "";

    try {
      await signInAsAdmin(page);
      const adminApi = api(page);

      const category = await adminApi.createCategory({ name: categoryName });
      categoryId = cleanup.category(category.id);

      const good = await adminApi.createAsset({
        name: goodName,
        categoryId: category.id,
        status: "good",
        location: { lat: 24.7136, lng: 46.6753 },
        photo: photoFile(),
      });
      goodId = cleanup.asset(good.id);
      goodAssetNumber = good.assetNumber;

      const out = await adminApi.createAsset({
        name: outName,
        categoryId: category.id,
        status: "out_of_service",
        location: { lat: 24.8, lng: 46.7 },
        photo: photoFile(),
      });
      outId = cleanup.asset(out.id);
      outAssetNumber = out.assetNumber;

      await page.goto("/map");

      await expect(
        page.getByRole("application", { name: "Asset map" }),
      ).toBeVisible();
      const legend = page.getByRole("region", { name: "Status legend" });
      await expect(legend).toBeVisible();
      for (const status of ["Good", "Needs maintenance", "Out of service"]) {
        await expect(legend.getByText(status, { exact: true })).toBeVisible();
      }

      const goodMarker = page.getByLabel(
        `${goodAssetNumber} \u2014 ${goodName}`,
        { exact: true },
      );
      const outMarker = page.getByLabel(`${outAssetNumber} \u2014 ${outName}`, {
        exact: true,
      });
      const searchInput = page.getByLabel("Search assets");

      await searchInput.fill(goodName);
      await expect(page.getByText("Assets shown: 1")).toBeVisible();
      await expect(goodMarker).toBeVisible();
      await expect(outMarker).toHaveCount(0);

      // The demo seed (TASK-066) adds 300 assets, so search by the shared token
      // instead of clearing the search and expecting a globally empty feed.
      await searchInput.fill(token);
      await expect(page.getByText("Assets shown: 2")).toBeVisible();
      await expect(goodMarker).toBeVisible();
      await expect(outMarker).toBeVisible();

      await goodMarker.click();
      const details = page.getByRole("dialog", { name: "Asset details" });
      await expect(details).toBeVisible();
      await expect(details.getByText(goodAssetNumber)).toBeVisible();
      await expect(details.getByText(goodName)).toBeVisible();
      await expect(details.getByText(categoryName)).toBeVisible();
      await expect(details.getByText("Good", { exact: true })).toBeVisible();

      await details.getByRole("button", { name: "Close" }).click();
      await expect(details).toHaveCount(0);

      await page.getByRole("combobox", { name: "Status" }).click();
      await page.getByRole("option", { name: "Out of service" }).click();
      await expect(page.getByText("Assets shown: 1")).toBeVisible();
      await expect(outMarker).toBeVisible();
      await expect(goodMarker).toHaveCount(0);

      // Keep the shared search token applied so only the two test assets return.
      await page.getByRole("combobox", { name: "Status" }).click();
      await page.getByRole("option", { name: "All statuses" }).click();
      await expect(page.getByText("Assets shown: 2")).toBeVisible();
      await expect(goodMarker).toBeVisible();
      await expect(outMarker).toBeVisible();

      await searchInput.fill(uniqueName("No map match"));
      await expect(
        page.getByText("No assets match these filters."),
      ).toBeVisible();
      await expect(goodMarker).toHaveCount(0);
      await expect(outMarker).toHaveCount(0);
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
    expect(categories.map((category) => category.id)).not.toContain(categoryId);
  });
});
