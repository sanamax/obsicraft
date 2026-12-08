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
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:5173");
  await page.evaluate(() =>
    localStorage.setItem(
      "obsicraft-notes-v1",
      JSON.stringify([
        {
          id: "parent",
          title: "Родитель",
          body: "# Родитель\n\n[[Другая]]",
          tag: "Знания",
          color: "purple",
        },
        {
          id: "peer",
          title: "Другая",
          body: "# Другая\n\n[[Родитель]]",
          tag: "Знания",
          color: "purple",
        },
        ...Array.from({ length: 60 }, (_, i) => ({
          id: "extra-" + i,
          title: "Материал " + String(i).padStart(2, "0"),
          body: "Текст материала",
          tag: "Знания",
          color: "blue",
        })),
      ]),
    ),
  );
  await page.reload();
  const graph = page.locator(".knowledge-graph");
  // Open via card (large graphs can place nodes behind labels).
  await page.getByRole("heading", { name: "Родитель", exact: true }).click();
  await page
    .getByRole("button", { name: "Добавить связь", exact: true })
    .click();
  await expect(page.locator(".connection-options button")).toHaveCount(65); // 61 peers + 4 starter nodes
  const search = page.getByRole("textbox", { name: "Поиск заметки для связи" });
  await search.fill("мАтЕрИаЛ 5");
  await expect(page.locator(".connection-options button")).toHaveCount(10);
  await search.fill("Откры");
  await expect(page.locator(".connection-options button")).toHaveCount(1);
  await search.fill("Нет такой заметки");
  await expect(
    page.getByText("Нет подходящих заметок", { exact: true }),
  ).toBeVisible();
  await search.fill("");
  await page
    .getByRole("button", { name: "Убрать связь: Другая", exact: true })
    .click();
  await expect(
    graph.locator(
      '.edge[data-source="parent"][data-target="peer"],.edge[data-source="peer"][data-target="parent"]',
    ),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.reload();
  await expect(
    graph.locator('.edge[data-source="parent"],.edge[data-target="parent"]'),
  ).toHaveCount(0);
  await expect(graph.locator('.node[data-note-id="parent"]')).toHaveCount(1);
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("obsicraft-notes-v1")),
  );
  assert.ok(!stored.find((n) => n.id === "peer").body.includes("[[Родитель]]"));
  await page.getByRole("heading", { name: "Родитель", exact: true }).click();
  const body = page.getByRole("textbox", { name: "Текст заметки в Markdown" });
  await body.fill("# Родитель\n\nНесохранённая правка");
  await page
    .getByRole("button", { name: "Создать связанную заметку", exact: true })
    .click();
  await expect(page.locator(".note-title-input")).toHaveValue("");
  await expect(body).toHaveValue("[[Родитель]]");
  await expect(page.locator(".connection-chips")).toContainText("Родитель");
  await page.locator(".note-title-input").fill("Дочерняя заметка");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  let notes = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("obsicraft-notes-v1")),
  );
  assert.ok(
    notes.find((n) => n.id === "parent").body.includes("Несохранённая правка"),
  );
  const child = notes.find((n) => n.title === "Дочерняя заметка");
  assert.ok(child.body.includes("[[Родитель]]"));
  await page
    .getByRole("heading", { name: "Дочерняя заметка", exact: true })
    .click();
  await body.fill("Теперь заметка без связей");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(
    graph.locator(
      `.edge[data-source="${child.id}"],.edge[data-target="${child.id}"]`,
    ),
  ).toHaveCount(0);
  await page.reload();
  await expect(graph.locator(`.node[data-note-id="${child.id}"]`)).toHaveCount(
    1,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: all 65 targets, incremental case-insensitive search, hubs, bidirectional unlink, immediate edge removal, persisted isolated nodes, child creation and parent draft preservation",
  );
} finally {
  await browser.close();
}
