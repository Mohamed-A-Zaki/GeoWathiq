import { expect, test, type Page } from "@playwright/test";
import { signInAsAdmin, useEnglish } from "./support";

type BottomTarget = "dash-grid" | "inner-last-child";

interface MainScrollMeasurement {
  bodyOverflow: number;
  clientHeight: number;
  clientWidth: number;
  documentOverflow: number;
  gapAfterMaxScroll: number;
  hasScrollbarClass: boolean;
  maxScroll: number;
  overflowY: string;
  paddingBottom: number;
  scrollHeight: number;
  scrollbarWidth: string;
  scrollTop: number;
  scrollWidth: number;
  supportsThinScrollbar: boolean;
}

interface AssistantLayoutMeasurement {
  documentOverflow: number;
  bodyOverflow: number;
  listClientHeight: number;
  listScrollHeight: number;
  listScrollTop: number;
  mainClientHeight: number;
  mainMaxScroll: number;
  mainScrollHeight: number;
  mainScrollTop: number;
  mainScrollWidthOverflow: number;
  mainPaddingBottom: number;
  workspaceBottomGap: number;
  workspaceHeight: number;
}

/**
 * Measures `<main>`'s scroll range and bottom padding at maximum scroll
 * (TASK-097, DS-025, DS-030). `scroll-behavior` is forced to auto so the
 * measurement is not animated by the shell's smooth scrolling.
 */
async function measureMainScroll(
  page: Page,
  bottomTarget: BottomTarget,
): Promise<MainScrollMeasurement> {
  return page.evaluate((target) => {
    const main = document.querySelector("main");
    if (!(main instanceof HTMLElement)) {
      throw new Error("Main scroll container not found");
    }
    const inner = main.firstElementChild;
    if (!(inner instanceof HTMLElement)) {
      throw new Error("Main inner wrapper not found");
    }
    const bottom =
      target === "dash-grid"
        ? document.querySelector('[data-testid="dash-grid"]')
        : inner.lastElementChild;
    if (!(bottom instanceof HTMLElement)) {
      throw new Error(`Bottom content target not found: ${target}`);
    }

    main.style.scrollBehavior = "auto";
    main.scrollTop = 0;
    const style = getComputedStyle(main);
    const maxScroll = Math.max(0, main.scrollHeight - main.clientHeight);
    main.scrollTop = maxScroll;

    const mainRect = main.getBoundingClientRect();
    const bottomRect = bottom.getBoundingClientRect();

    return {
      bodyOverflow: document.body.scrollWidth - window.innerWidth,
      clientHeight: main.clientHeight,
      clientWidth: main.clientWidth,
      documentOverflow:
        document.documentElement.scrollWidth - window.innerWidth,
      gapAfterMaxScroll: mainRect.bottom - bottomRect.bottom,
      hasScrollbarClass: main.classList.contains("custom-scrollbar"),
      maxScroll,
      overflowY: style.overflowY,
      paddingBottom: Number.parseFloat(style.paddingBottom) || 0,
      scrollHeight: main.scrollHeight,
      scrollbarWidth: style.scrollbarWidth,
      scrollTop: main.scrollTop,
      scrollWidth: main.scrollWidth,
      supportsThinScrollbar: CSS.supports("scrollbar-width", "thin"),
    };
  }, bottomTarget);
}

/**
 * Adds a tall block inside the assistant conversation-list scroller so list
 * height exceeds the workspace without changing persisted data (TASK-097).
 */
async function injectTallConversationList(page: Page): Promise<void> {
  await expect(page.getByText("Loading chats...")).toHaveCount(0);

  const injected = await page.evaluate(() => {
    const aside = document.querySelector(
      '[data-slot="assistant-workspace"] > aside',
    );
    if (!(aside instanceof HTMLElement)) {
      throw new Error("Assistant conversation list pane not found");
    }
    const scroller = Array.from(aside.children).find(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        ["auto", "scroll"].includes(getComputedStyle(child).overflowY),
    );
    if (!scroller) {
      throw new Error("Assistant conversation list scroller not found");
    }
    const probe = document.createElement("div");
    probe.setAttribute("data-testid", "tall-conversation-probe");
    probe.style.height = "12000px";
    probe.style.flexShrink = "0";
    scroller.appendChild(probe);
    return true;
  });

  expect(injected).toBe(true);
}

/** Measures assistant page containment and the conversation list scroll. */
async function measureAssistantLayout(
  page: Page,
): Promise<AssistantLayoutMeasurement> {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    if (!(main instanceof HTMLElement)) {
      throw new Error("Main scroll container not found");
    }
    const workspace = document.querySelector(
      '[data-slot="assistant-workspace"]',
    );
    if (!(workspace instanceof HTMLElement)) {
      throw new Error("Assistant workspace not found");
    }
    const aside = document.querySelector(
      '[data-slot="assistant-workspace"] > aside',
    );
    if (!(aside instanceof HTMLElement)) {
      throw new Error("Assistant conversation list pane not found");
    }
    const scroller = Array.from(aside.children).find(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        ["auto", "scroll"].includes(getComputedStyle(child).overflowY),
    );
    if (!scroller) {
      throw new Error("Assistant conversation list scroller not found");
    }

    main.style.scrollBehavior = "auto";
    main.scrollTop = 0;
    const mainStyle = getComputedStyle(main);
    const mainMaxScroll = Math.max(0, main.scrollHeight - main.clientHeight);

    scroller.scrollTop = 0;
    const listMaxScroll = Math.max(
      0,
      scroller.scrollHeight - scroller.clientHeight,
    );
    scroller.scrollTop = Math.min(300, listMaxScroll);

    main.scrollTop = mainMaxScroll;
    const mainRect = main.getBoundingClientRect();
    const workspaceRect = workspace.getBoundingClientRect();

    return {
      bodyOverflow: document.body.scrollWidth - window.innerWidth,
      documentOverflow:
        document.documentElement.scrollWidth - window.innerWidth,
      listClientHeight: scroller.clientHeight,
      listScrollHeight: scroller.scrollHeight,
      listScrollTop: scroller.scrollTop,
      mainClientHeight: main.clientHeight,
      mainMaxScroll,
      mainPaddingBottom: Number.parseFloat(mainStyle.paddingBottom) || 0,
      mainScrollHeight: main.scrollHeight,
      mainScrollTop: main.scrollTop,
      mainScrollWidthOverflow: main.scrollWidth - main.clientWidth,
      workspaceBottomGap: mainRect.bottom - workspaceRect.bottom,
      workspaceHeight: workspaceRect.height,
    };
  });
}

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test("Arabic dashboard reaches the bottom card using the mouse wheel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 696 });
  await signInAsAdmin(page);
  await page.evaluate(() => localStorage.setItem("geowathiq.lang", "ar"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("dash-grid")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const main = page.getByRole("main");
  await main.hover();
  await page.mouse.wheel(0, 800);
  await expect
    .poll(() => main.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
  const metrics = await measureMainScroll(page, "dash-grid");
  expect(Math.abs(metrics.gapAfterMaxScroll - 40)).toBeLessThanOrEqual(2);
  test.info().annotations.push({
    type: "measurement",
    description: `Arabic dashboard: maxScroll=${metrics.maxScroll} gap=${metrics.gapAfterMaxScroll}`,
  });
});

test("main scroll range and bottom padding stay reachable on long non-assistant pages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 696 });
  await signInAsAdmin(page);

  for (const height of [696, 600]) {
    await page.setViewportSize({ width: 1536, height });
    await page.goto("/");
    await expect(page.getByTestId("dash-grid")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const metrics = await measureMainScroll(page, "dash-grid");

    expect(metrics.hasScrollbarClass).toBe(true);
    expect(metrics.overflowY).toBe("auto");
    if (metrics.supportsThinScrollbar) {
      expect(metrics.scrollbarWidth).toBe("thin");
    }
    expect(metrics.paddingBottom).toBeGreaterThanOrEqual(40);
    // The scroll range includes the 40px main bottom padding, so a 1px range
    // at the reported scaled viewport fails here.
    expect(metrics.scrollHeight - metrics.clientHeight).toBeGreaterThanOrEqual(
      40,
    );
    expect(metrics.maxScroll).toBeGreaterThanOrEqual(40);
    expect(metrics.scrollTop).toBeGreaterThan(0);
    // Scrolling to the bottom leaves the bottom card above the bottom padding,
    // not flush with or cut off at the main bottom edge.
    expect(metrics.gapAfterMaxScroll).toBeGreaterThan(10);
    expect(
      Math.abs(metrics.gapAfterMaxScroll - metrics.paddingBottom),
    ).toBeLessThanOrEqual(6);
    expect(metrics.documentOverflow).toBeLessThanOrEqual(1);
    expect(metrics.bodyOverflow).toBeLessThanOrEqual(1);
    expect(metrics.scrollWidth - metrics.clientWidth).toBeLessThanOrEqual(1);

    if (height === 696 || height === 600) {
      test.info().annotations.push({
        type: "measurement",
        description: `dashboard ${height}: scrollHeight=${metrics.scrollHeight} clientHeight=${metrics.clientHeight} maxScroll=${metrics.maxScroll} gap=${metrics.gapAfterMaxScroll.toFixed(1)} paddingBottom=${metrics.paddingBottom}`,
      });
    }
  }

  await page.setViewportSize({ width: 1366, height: 640 });
  await page.goto("/assets");
  await expect(
    page.getByRole("heading", { level: 1, name: "Asset registry" }),
  ).toBeVisible();
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const assets = await measureMainScroll(page, "inner-last-child");

  expect(assets.hasScrollbarClass).toBe(true);
  expect(assets.overflowY).toBe("auto");
  expect(assets.paddingBottom).toBeGreaterThanOrEqual(40);
  expect(assets.maxScroll).toBeGreaterThan(0);
  expect(assets.scrollTop).toBeGreaterThan(0);
  expect(assets.gapAfterMaxScroll).toBeGreaterThan(10);
  expect(
    Math.abs(assets.gapAfterMaxScroll - assets.paddingBottom),
  ).toBeLessThanOrEqual(6);
  expect(assets.documentOverflow).toBeLessThanOrEqual(1);
  expect(assets.bodyOverflow).toBeLessThanOrEqual(1);
  expect(assets.scrollWidth - assets.clientWidth).toBeLessThanOrEqual(1);
});

test("assistant page keeps its internal list scroll without growing the main scroll range", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 935 });
  await signInAsAdmin(page);

  const conversationsResponse = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname.endsWith("/assistant/conversations") &&
      response.request().method() === "GET"
    );
  });
  await page.goto("/assistant");
  await conversationsResponse;
  await expect(page.locator('[data-slot="assistant-page"]')).toBeVisible();
  await expect(page.locator('[data-slot="assistant-workspace"]')).toBeVisible();
  await injectTallConversationList(page);
  await expect(page.getByTestId("tall-conversation-probe")).toBeAttached();
  await page.evaluate(() => document.fonts.ready);

  const tall = await measureAssistantLayout(page);

  expect(tall.workspaceHeight).toBeGreaterThanOrEqual(480);
  expect(tall.listScrollHeight).toBeGreaterThan(tall.listClientHeight);
  expect(tall.listScrollTop).toBeGreaterThan(0);
  // A long injected list must stay inside its own scroller and must not add a
  // vertical scroll range to <main> (TASK-085 containment).
  expect(tall.mainScrollHeight).toBeLessThanOrEqual(tall.mainClientHeight + 1);
  expect(tall.documentOverflow).toBeLessThanOrEqual(1);
  expect(tall.bodyOverflow).toBeLessThanOrEqual(1);
  expect(tall.mainScrollWidthOverflow).toBeLessThanOrEqual(1);
  expect(tall.workspaceBottomGap).toBeLessThanOrEqual(
    tall.mainPaddingBottom + 6,
  );

  test.info().annotations.push({
    type: "measurement",
    description: `assistant 1920x935: workspace=${tall.workspaceHeight} list=${tall.listScrollHeight}/${tall.listClientHeight} scrollTop=${tall.listScrollTop} main=${tall.mainScrollHeight}/${tall.mainClientHeight} gap=${tall.workspaceBottomGap.toFixed(1)}`,
  });

  await page.setViewportSize({ width: 1920, height: 600 });
  await expect
    .poll(async () => (await measureAssistantLayout(page)).workspaceHeight)
    .toBeGreaterThanOrEqual(480);

  const short = await measureAssistantLayout(page);

  expect(short.workspaceHeight).toBeGreaterThanOrEqual(480);
  expect(short.mainClientHeight).toBeLessThan(tall.mainClientHeight);
  // Only the remaining overflow below the 480px workspace minimum scrolls in
  // <main>; the 12000px injected list must not leak into the page scroll range.
  expect(short.mainMaxScroll).toBeGreaterThan(0);
  expect(short.mainMaxScroll).toBeLessThan(150);
  expect(short.mainScrollTop).toBeGreaterThan(0);
  expect(short.workspaceBottomGap).toBeGreaterThanOrEqual(-1);
  expect(short.workspaceBottomGap).toBeLessThanOrEqual(10);
  expect(short.listScrollHeight).toBeGreaterThan(short.listClientHeight);
  expect(short.listScrollTop).toBeGreaterThan(0);
  expect(short.documentOverflow).toBeLessThanOrEqual(1);
  expect(short.bodyOverflow).toBeLessThanOrEqual(1);
  expect(short.mainScrollWidthOverflow).toBeLessThanOrEqual(1);

  test.info().annotations.push({
    type: "measurement",
    description: `assistant 1920x600: workspace=${short.workspaceHeight} list=${short.listScrollHeight}/${short.listClientHeight} scrollTop=${short.listScrollTop} main=${short.mainScrollHeight}/${short.mainClientHeight} maxScroll=${short.mainMaxScroll} gap=${short.workspaceBottomGap.toFixed(1)}`,
  });
});
