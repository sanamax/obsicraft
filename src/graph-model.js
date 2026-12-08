const legacyHues = { purple: 266, blue: 218, green: 157 };
export function links(body = "") {
  return [...body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map((m) =>
    m[1].split("#")[0].trim().toLowerCase(),
  );
}
export function randomTone(random = Math.random) {
  return { hue: Math.floor(random() * 360), saturation: 62, lightness: 67 };
}
export function toneOf(note) {
  return (
    note.graphTone || {
      hue: legacyHues[note.color] ?? 266,
      saturation: 62,
      lightness: 67,
    }
  );
}
export function toneCss(note) {
  const t = toneOf(note);
  return `hsl(${t.hue} ${t.saturation}% ${t.lightness}%)`;
}
export function assignTone(note, notes, random = Math.random) {
  const outgoing = new Set(links(note.body));
  const related = notes.filter(
    (n) =>
      n.id !== note.id &&
      (outgoing.has(n.title.toLowerCase()) ||
        links(n.body).includes(note.title.trim().toLowerCase())),
  );
  if (!related.length) return note.graphTone || randomTone(random);
  // Densest hue neighbourhood wins; unlike RGB averaging, purple + green
  // does not accidentally create an unrelated grey/brown group.
  const distance = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  const sorted = [...related].sort((a, b) => a.id.localeCompare(b.id));
  let group = [];
  for (const candidate of sorted) {
    const family = sorted.filter(
      (n) => distance(toneOf(n).hue, toneOf(candidate).hue) <= 28,
    );
    if (family.length > group.length) group = family;
  }
  const anchor = toneOf(group[0]);
  const meanHue =
    (anchor.hue +
      group.reduce(
        (sum, n) => sum + (((toneOf(n).hue - anchor.hue + 540) % 360) - 180),
        0,
      ) /
        group.length +
      360) %
    360;
  const parentLight =
    group.reduce((sum, n) => sum + toneOf(n).lightness, 0) / group.length;
  const used = new Set(related.map((n) => Math.round(toneOf(n).lightness)));
  const candidates = [
    parentLight + 6,
    parentLight - 6,
    parentLight + 12,
    parentLight - 12,
    67,
    55,
    79,
  ].filter((n) => n >= 43 && n <= 85);
  const lightness =
    candidates.find((n) => !used.has(Math.round(n))) ?? candidates[0];
  return {
    hue: Math.round(meanHue),
    saturation: anchor.saturation,
    lightness: Math.round(lightness),
  };
}
export const graphHubs = [
  {
    id: "hub-brain",
    title: "Второй мозг",
    body: "# Второй мозг\n\nЛичная система сохранения знаний, идей и планов. Открывайте заметки на графе и связывайте их через [[wiki-ссылки]].",
    tag: "Знания",
    color: "purple",
  },
  {
    id: "hub-knowledge",
    title: "Знания",
    body: "# Знания\n\nСохраняйте полезные мысли и материалы в Markdown. Каждая подписанная точка графа открывает содержимое. Линии между заметками показывают только реальные wiki-ссылки.",
    tag: "Знания",
    color: "purple",
  },
  {
    id: "hub-discoveries",
    title: "Открытия",
    body: "# Открытия\n\nПространство для наблюдений и неожиданных идей. Создайте заметку и соедините её с уже известным, чтобы развивать знания.",
    tag: "Личное",
    color: "green",
  },
  {
    id: "hub-rpa",
    title: "Метод RPA",
    body: "# Метод RPA\n\nRPA — роботизация повторяющихся процессов.\n\n- Найдите повторяющуюся задачу.\n- Опишите входные данные и последовательность действий.\n- Автоматизируйте шаги и проверяйте результат.\n\nЭто отдельная тема: существующая заметка «Метод PARA» посвящена организации знаний и сохранена без изменений.",
    tag: "Знания",
    color: "purple",
  },
];

// Native colour inputs use hex; graph nodes retain portable HSL metadata.
export function hexToTone(hex) {
  const [r, g, b] = hex
    .match(/[a-f\d]{2}/gi)
    .map((value) => parseInt(value, 16) / 255);
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  if (delta) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue = (hue * 60 + 360) % 360;
  }
  return {
    hue,
    saturation: delta ? (delta / (1 - Math.abs(2 * lightness - 1))) * 100 : 0,
    lightness: lightness * 100,
  };
}
export function toneToHex(tone) {
  const s = tone.saturation / 100,
    l = tone.lightness / 100;
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => {
    const k = (n + tone.hue / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}
