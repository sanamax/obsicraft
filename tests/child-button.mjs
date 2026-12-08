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
  const button = page.getByRole("button", {
    name: "Создать связанную заметку",
    exact: true,
  });
  const close = () =>
    page.locator(".note-editor").getByTitle("Закрыть").click();
  // Every graph node, including starter nodes, shares the visible action.
  const nodes = page.locator(".knowledge-graph .node");
  const count = await nodes.count();
  for (let i = 0; i < count; i++) {
    await nodes.nth(i).click();
    await expect(button).toBeInViewport();
    await close();
  }
  await page
    .getByRole("button", { name: /Новая заметка/ })
    .first()
    .click();
  await expect(button).toBeInViewport();
  await button.click(); // Untitled parent must not disappear.
  await expect(page.locator(".note-title-input")).toHaveValue("");
  await expect(page.getByRole("status")).toContainText("Добавьте название");
  await page.locator(".note-title-input").fill("Новый родитель");
  await page.locator(".markdown-editor").fill("Сохранить текст родителя");
  await button.click();
  await expect(page.locator(".markdown-editor")).toHaveValue(
    "[[Новый родитель]]",
  );
  await expect(button).toBeInViewport();
  await close();
  // Search entry point.
  await page.locator(".search-trigger").click();
  await page
    .getByPlaceholder("Название, идея или ключевое слово…")
    .fill("Новый родитель");
  await page.locator(".search-results button").first().click();
  await expect(button).toBeInViewport();
  await close();
  // Full notes list entry point.
  await page
    .locator("nav")
    .getByRole("button", { name: /Заметки/ })
    .click();
  await page
    .getByRole("heading", { name: "Новый родитель", exact: true })
    .click();
  await expect(button).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(button).toBeInViewport();
  await page.locator(".note-editor").evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(button).toBeInViewport();
  await button.click();
  await expect(page.locator(".markdown-editor")).toHaveValue(
    "[[Новый родитель]]",
  );
  await expect(button).toBeInViewport();
  assert.deepEqual(errors, []);
  console.log(
    "PASS: child button visible on all graph nodes, new drafts, search, note list and scrolled mobile editor; unnamed validation and parent saving",
  );
} finally {
  await browser.close();
}
