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
  // No decorative or duplicate note nodes: every point opens its own content.
  const storedAtStart = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("obsicraft-notes-v1")),
  );
  await expect(graph.locator(".node")).toHaveCount(storedAtStart.length + 4);
  await expect(graph.locator('.node:not([role="button"])')).toHaveCount(0);
  for (const title of ["Второй мозг", "Знания", "Открытия", "Метод RPA"]) {
    await graph.getByRole("button", { name: title, exact: true }).click();
    await expect(page.locator(".note-title-input")).toHaveValue(title);
    assert.ok(
      (await page.locator(".markdown-editor").inputValue()).length > 50,
    );
    await page.locator(".note-editor").getByTitle("Закрыть").click();
  }
  const box = await graph.boundingBox();
  // Real wheel input zooms only the graph and does not scroll the page.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, -100);
  await expect
    .poll(async () => Number(await graph.getAttribute("data-zoom")))
    .toBeGreaterThan(1);
  const zoomed = Number(await graph.getAttribute("data-zoom"));
  await page.mouse.wheel(0, 100);
  await expect
    .poll(async () => Number(await graph.getAttribute("data-zoom")))
    .toBeLessThan(zoomed);
  assert.equal(await page.evaluate(() => window.scrollY), scrollBefore);
  // Clamp both extremes, including line/page-based wheel devices.
  await graph.evaluate((element) => {
    for (let i = 0; i < 20; i++)
      element.dispatchEvent(
        new WheelEvent("wheel", {
          deltaY: -10,
          deltaMode: 1,
          cancelable: true,
        }),
      );
  });
  await expect(graph).toHaveAttribute("data-zoom", "1.7");
  await graph.evaluate((element) => {
    for (let i = 0; i < 20; i++)
      element.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 1, deltaMode: 2, cancelable: true }),
      );
  });
  await expect(graph).toHaveAttribute("data-zoom", "0.6");
  await page.getByTitle("Центрировать", { exact: true }).click();
  await expect(graph).toHaveAttribute("data-zoom", "1");

  const nodeBefore = await graph
    .locator(".node")
    .nth(1)
    .locator(".node-dot")
    .getAttribute("cx");
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.45);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.6, {
    steps: 12,
  });
  await page.mouse.up();
  assert.notEqual(Number(await graph.getAttribute("data-yaw")), 0);
  assert.notEqual(Number(await graph.getAttribute("data-pitch")), 0);
  assert.notEqual(
    await graph.locator(".node").nth(1).locator(".node-dot").getAttribute("cx"),
    nodeBefore,
  );
  await expect(page.locator(".note-editor")).toHaveCount(0);
  await page.getByTitle("Центрировать", { exact: true }).click();
  await expect(graph).toHaveAttribute("data-yaw", "0");
  await expect(graph).toHaveAttribute("data-pitch", "0");
  await graph.focus();
  await page.keyboard.press("ArrowRight");
  await expect(graph).toHaveAttribute("data-yaw", "10");
  await page.getByTitle("Центрировать", { exact: true }).click();
  // Dragging a node must not accidentally open the editor.
  const node = graph.getByRole("button", { name: "Метод PARA", exact: true });
  const nodeBox = await node.boundingBox();
  await page.mouse.move(
    nodeBox.x + nodeBox.width / 2,
    nodeBox.y + nodeBox.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(nodeBox.x + 80, nodeBox.y + 35, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator(".note-editor")).toHaveCount(0);
  await page.getByTitle("Центрировать", { exact: true }).click();
  await page.waitForTimeout(400);
  await node.click();
  await expect(page.locator(".note-title-input")).toHaveValue("Метод PARA");
  await page.locator(".note-editor").getByTitle("Закрыть").click();
  await page
    .getByRole("button", { name: /Новая заметка/ })
    .first()
    .click();
  await page.getByPlaceholder("Дайте мысли название…").fill("Связанная идея");
  const editor = page.getByRole("textbox", {
    name: "Текст заметки в Markdown",
  });
  await editor.fill("# Связанная идея\n\nМой текст.");
  const picker = page.locator(".connection-options");
  await page
    .getByRole("button", { name: "Добавить связь", exact: true })
    .click();
  await picker.getByRole("button", { name: "Метод PARA", exact: true }).click();
  await expect(editor).toHaveValue(
    "# Связанная идея\n\nМой текст.\n\n[[Метод PARA]]",
  );
  await expect(page.locator(".connection-chips")).toContainText("Метод PARA");
  await picker
    .getByRole("button", { name: "Искусство замечать", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Убрать связь: Метод PARA", exact: true })
    .click();
  await expect(editor).not.toHaveValue(/\[\[Метод PARA\]\]/);
  await picker.getByRole("button", { name: "Метод PARA", exact: true }).click();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("obsicraft-notes-v1")),
  );
  const saved = stored.find((note) => note.title === "Связанная идея");
  assert.equal(saved.links, 2);
  assert.ok(saved.graphTone, "A linked note must persist its graph tone");
  const selectedParent = stored.find((note) => note.id === "n3");
  const parentHue = selectedParent.graphTone?.hue ?? 157;
  assert.equal(
    saved.graphTone.hue,
    parentHue,
    "Tie between two groups is deterministic by parent ID",
  );
  const savedNode = graph.locator(`[data-note-id="${saved.id}"]`);
  await expect(savedNode).toHaveAttribute("style", /color:/);
  assert.ok(saved.body.includes("[[Метод PARA]]"));
  await expect(
    graph
      .locator(
        `.knowledge-link[data-source="${saved.id}"][data-target="n4"], .knowledge-link[data-target="${saved.id}"][data-source="n4"]`,
      )
      .first(),
  ).toBeAttached();
  await page.reload();
  await page
    .getByRole("heading", { name: "Связанная идея", exact: true })
    .click();
  await expect(page.locator(".connection-chips")).toContainText("Метод PARA");
  await expect(page.locator(".connection-chips")).toContainText(
    "Искусство замечать",
  );
  // Editing Markdown directly updates the selector; inline unlink keeps prose intact.
  await editor.fill("Связано с [[Метод PARA|PARA]] и [[Искусство замечать]].");
  await page
    .getByRole("button", { name: "Убрать связь: Метод PARA", exact: true })
    .click();
  await expect(editor).toHaveValue("Связано с PARA и [[Искусство замечать]].");
  await page
    .getByRole("button", { name: "Добавить связь", exact: true })
    .click();
  await expect(
    picker.getByRole("button", { name: "Метод PARA", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  assert.deepEqual(errors, []);
  console.log(
    "PASS: wheel zoom, zoom limits and reset, no page scroll over graph, pointer rotation, node drag/click distinction, reset, keyboard, selecting/removing multiple Markdown links, graph edges, persistence, mobile editor",
  );
} finally {
  await browser.close();
}
