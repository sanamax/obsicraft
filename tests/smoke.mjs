import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page
  .getByRole("heading", { name: "Меньше шума. Больше смысла." })
  .waitFor();
await page.screenshot({ path: "/tmp/obsicraft-desktop.png", fullPage: true });
await page
  .getByRole("button", { name: /Новая заметка/ })
  .first()
  .click();
await page.getByPlaceholder("Дайте мысли название…").fill("Тестовая мысль");
await page
  .getByRole("textbox", { name: "Текст заметки в Markdown" })
  .fill("# Тестовая мысль\n\nПроверка [[Метод PARA]].");
await page.getByRole("button", { name: "Сохранить", exact: true }).click();
await page
  .getByRole("button", { name: "Заметки", exact: false })
  .first()
  .click();
await page
  .getByRole("heading", { name: "Тестовая мысль", exact: true })
  .waitFor();
await page.reload();
await page
  .getByRole("button", { name: "Заметки", exact: false })
  .first()
  .click();
await page
  .getByRole("heading", { name: "Тестовая мысль", exact: true })
  .waitFor();
await page
  .getByRole("button", { name: /Задачи/ })
  .first()
  .click();
await page.getByPlaceholder("Что хотите сделать?").fill("Проверить Obsicraft");
await page.getByRole("button", { name: "Добавить", exact: true }).click();
await page.getByText("Проверить Obsicraft", { exact: true }).waitFor();
await page.getByRole("button", { name: "Календарь", exact: true }).click();
await page.locator(".calendar-day").filter({ hasText: /^8$/ }).click();
await page.getByPlaceholder("Время для важного").fill("Тестовая встреча");
await page.getByRole("button", { name: "Добавить событие" }).click();
await page.getByText("10:00 Тестовая встреча", { exact: true }).waitFor();
await page.getByRole("button", { name: "Обзор", exact: true }).click();
await page
  .getByRole("textbox", { name: "Сообщение второму мозгу" })
  .fill("Запомни: Голос идей");
await page.getByRole("button", { name: "Отправить", exact: true }).click();
await page.getByText(/Сохранено в заметки. Идея теперь/).waitFor();
await page.setViewportSize({ width: 390, height: 844 });
await page.reload();
await page.screenshot({ path: "/tmp/obsicraft-mobile.png", fullPage: true });
assert.equal(
  await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
  false,
  "Mobile overflow",
);
await page.locator(".mobile-menu").click();
await page
  .getByRole("button", { name: /Заметки/ })
  .first()
  .click();
await page.getByRole("heading", { name: "Голос идей", exact: true }).waitFor();
assert.deepEqual(errors, []);
console.log(
  "PASS: dashboard, note creation/persistence, tasks, calendar, local assistant, mobile navigation, no overflow or runtime errors",
);
await browser.close();
