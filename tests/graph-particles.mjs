import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
  headless: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("http://localhost:5173");
  const graph = page.locator(".knowledge-graph");
  await expect(graph).toBeVisible();
  async function checkEdges() {
    const edges = graph.locator(".edge");
    assert.ok((await edges.count()) > 0);
    for (const edge of await edges.all()) {
      await expect(edge.locator(".data-particle")).toHaveCount(1);
      await expect(edge.locator("animateMotion")).toHaveCount(1);
      const line = edge.locator("line");
      const [x1, y1, x2, y2] = await Promise.all(
        ["x1", "y1", "x2", "y2"].map((attr) => line.getAttribute(attr)),
      );
      await expect(edge.locator("animateMotion")).toHaveAttribute(
        "path",
        `M${x1},${y1} L${x2},${y2}`,
      );
    }
  }
  await checkEdges();
  const positions = () =>
    graph.locator(".data-particle").evaluateAll((particles) =>
      particles.map((p) => {
        const m = p.getCTM();
        return [m.e, m.f];
      }),
    );
  // Sample the SVG timeline deterministically (headless runners throttle
  // background paint frames even while SVG time advances).
  await graph.evaluate((svg) => {
    svg.pauseAnimations();
    svg.setCurrentTime(0.2);
  });
  const before = await positions();
  await graph.evaluate((svg) => svg.setCurrentTime(0.7));
  const after = await positions();
  await graph.evaluate((svg) => svg.unpauseAnimations());
  after.forEach((p, i) =>
    assert.ok(
      Math.hypot(p[0] - before[i][0], p[1] - before[i][1]) > 0.1,
      `Particle ${i} must move`,
    ),
  );
  await page.getByTitle("Остановить анимацию", { exact: true }).click();
  assert.equal(await graph.evaluate((svg) => svg.animationsPaused()), true);
  await page.getByTitle("Продолжить анимацию", { exact: true }).click();
  assert.equal(await graph.evaluate((svg) => svg.animationsPaused()), false);
  await graph.focus();
  await page.keyboard.press("ArrowRight");
  await checkEdges();
  await page.getByTitle("Центрировать", { exact: true }).click();
  // A newly created connection gets its own single particle as well.
  await graph.locator('[data-note-id="n4"]').click();
  await page
    .getByRole("button", { name: "Добавить связь", exact: true })
    .click();
  await page
    .locator(".connection-options")
    .getByRole("button", { name: "Открытия", exact: true })
    .click();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await checkEdges();
  await expect(
    graph
      .locator(
        '.edge[data-source="n4"][data-target="hub-discoveries"], .edge[data-target="n4"][data-source="hub-discoveries"]',
      )
      .locator(".data-particle"),
  ).toHaveCount(1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: exactly one moving particle on every edge, matching endpoints, pause/resume, rotation, newly created connections",
  );
} finally {
  await browser.close();
}
