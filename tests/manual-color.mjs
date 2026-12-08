import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { hexToTone, toneToHex } from "../src/graph-model.js";
for (const hex of ["#ff2200", "#123456", "#000000", "#ffffff", "#808080"])
  assert.equal(toneToHex(hexToTone(hex)), hex);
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
  await page.locator('.knowledge-graph [data-note-id="n4"]').click();
  const color = page.getByLabel("Цвет на графе", { exact: true });
  await color.fill("#ff2200");
  await expect(page.locator(".graph-color-mode")).toHaveText("Вручную");
  await expect(page.locator('.knowledge-graph [data-note-id="n4"]')).toHaveCSS(
    "color",
    "rgb(255, 34, 0)",
  );
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.reload();
  await expect(page.locator('.knowledge-graph [data-note-id="n4"]')).toHaveCSS(
    "color",
    "rgb(255, 34, 0)",
  );
  await page.locator('.knowledge-graph [data-note-id="n4"]').click();
  await expect(color).toHaveValue("#ff2200");
  await page
    .getByRole("button", { name: "Добавить связь", exact: true })
    .click();
  await page
    .locator(".connection-options")
    .getByRole("button", { name: "Искусство замечать", exact: true })
    .click();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await page.locator('.knowledge-graph [data-note-id="n4"]').click();
  await expect(color).toHaveValue("#ff2200");
  // Cancel preserves the stored manual colour.
  await color.fill("#00ff00");
  await page.locator(".note-editor").getByTitle("Закрыть").click();
  await expect(page.locator('.knowledge-graph [data-note-id="n4"]')).toHaveCSS(
    "color",
    "rgb(255, 34, 0)",
  );
  await page.locator('.knowledge-graph [data-note-id="n4"]').click();
  await page.getByRole("button", { name: "Автоцвет", exact: true }).click();
  await expect(page.locator(".graph-color-mode")).toHaveText("Авто");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  const note = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("obsicraft-notes-v1")).find(
      (n) => n.id === "n4",
    ),
  );
  assert.equal(note.graphColorMode, "auto");
  assert.notEqual(toneToHex(note.graphTone), "#ff2200");
  assert.deepEqual(errors, []);
  console.log(
    "PASS: hex/HSL round trip, manual picker, live graph colour, persistence, manual priority over connections, cancellation, automatic reset",
  );
} finally {
  await browser.close();
}
