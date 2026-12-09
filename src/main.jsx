import React, { useState, useEffect, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  Sparkles,
  Search,
  Plus,
  ArrowUpRight,
  ArrowUp,
  ArrowRight,
  Mic,
  Network,
  FileText,
  CheckCheck,
  CalendarDays,
  Settings2,
  PanelLeftClose,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  Bell,
  X,
  Check,
  Circle,
  Clock3,
  Link2,
  FolderOpen,
  Download,
  Upload,
  MoreHorizontal,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Focus,
  Sun,
  Activity,
  ExternalLink,
  Layers3,
  Hash,
  SquarePen,
  CheckCircle2,
  AudioLines,
  BrainCircuit,
  Zap,
  Menu,
  SlidersHorizontal,
  Pause,
  Play,
  Trash2,
  Globe,
  KeyRound,
} from "lucide-react";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "./style.css";
import {
  assignTone,
  toneCss,
  randomTone,
  graphHubs,
  hexToTone,
  toneToHex,
} from "./graph-model.js";

const initialNotes = [
  {
    id: "n1",
    title: "Архитектура второго мозга",
    body: "# Архитектура второго мозга\n\nВторой мозг — это система, которая помогает сохранять идеи и превращать их в действия.\n\n## Четыре шага\n- Собирать то, что откликается\n- Организовывать по проектам\n- Выделять самое важное\n- Создавать на основе знаний\n\nСвязано с [[Метод PARA]] и [[Управление вниманием]].",
    tag: "Знания",
    color: "purple",
    date: "Сегодня",
    links: 6,
  },
  {
    id: "n2",
    title: "Идеи для нового проекта",
    body: "# Идеи для нового проекта\n\nПространство для смелых идей, которым пока рано давать оценку.\n\n- Личный AI-ассистент с контекстом\n- Карта связей между книгами\n- Еженедельный обзор открытий\n\nСвязано с [[Архитектура второго мозга]].",
    tag: "Проекты",
    color: "blue",
    date: "Сегодня",
    links: 3,
  },
  {
    id: "n3",
    title: "Искусство замечать",
    body: "# Искусство замечать\n\nХорошие идеи начинаются с внимания. Замечать — значит оставлять место для удивления.\n\n> Внимание — самая редкая и чистая форма щедрости.\n\n## Практика\nКаждый вечер записывать три наблюдения дня.\n\nСвязано с [[Управление вниманием]].",
    tag: "Личное",
    color: "green",
    date: "Вчера",
    links: 4,
  },
  {
    id: "n4",
    title: "Метод PARA",
    body: "# Метод PARA\n\nЧетыре пространства для всего, что важно:\n\n- **Projects** — проекты с конкретным результатом\n- **Areas** — сферы ответственности\n- **Resources** — интересы и материалы\n- **Archives** — завершённое\n\nСвязано с [[Архитектура второго мозга]].",
    tag: "Знания",
    color: "purple",
    date: "Вчера",
    links: 5,
  },
  {
    id: "n5",
    title: "Управление вниманием",
    body: "# Управление вниманием\n\nНе управлять временем, а выбирать, чему уделять внимание.\n\n- Утро без уведомлений\n- Один фокус на рабочий блок\n- Пауза перед переключением\n\nСвязано с [[Искусство замечать]].",
    tag: "Личное",
    color: "green",
    date: "5 дек.",
    links: 3,
  },
  {
    id: "n6",
    title: "Дизайн как способ мышления",
    body: "# Дизайн как способ мышления\n\nХороший дизайн делает сложное понятным.\n\nНаблюдение → гипотеза → прототип → обратная связь.\n\nСвязано с [[Идеи для нового проекта]].",
    tag: "Проекты",
    color: "blue",
    date: "4 дек.",
    links: 2,
  },
];
const initialTasks = [
  { id: 1, text: "Спланировать неделю", done: false, category: "Личное" },
  {
    id: 2,
    text: "Собрать референсы для проекта",
    done: false,
    category: "Проекты",
  },
  { id: 3, text: "Прочитать 20 страниц", done: true, category: "Личное" },
];
function useStored(key, initial) {
  const [state, setState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);
  return [state, setState];
}
const navItems = [
  { id: "overview", name: "Обзор", icon: Layers3 },
  { id: "graph", name: "Граф знаний", icon: Network },
  { id: "notes", name: "Заметки", icon: FileText },
  { id: "tasks", name: "Задачи", icon: CheckCheck },
  { id: "calendar", name: "Календарь", icon: CalendarDays },
];
function Logo({ small = false }) {
  return (
    <div className={"brand " + (small ? "small" : "")}>
      <div className="brand-mark">
        <span />
        <span />
        <span />
      </div>
      {!small && (
        <span>
          obsicraft<span className="brand-dot">.</span>
        </span>
      )}
    </div>
  );
}

function wikiLinks(body) {
  return [...body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map((match) =>
    match[1].split("#")[0].trim().toLowerCase(),
  );
}

function removeWikiLink(body, title) {
  const matches = (value) =>
    value.split("#")[0].trim().toLowerCase() === title.trim().toLowerCase();
  return body
    .split("\n")
    .filter((line) => {
      const match = line.match(
        /^\s*(?:[-*]\s+)?\[\[([^\]|]+)(?:\|[^\]]*)?\]\]\s*$/,
      );
      return !match || !matches(match[1]);
    })
    .join("\n")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (match, target, alias) =>
      matches(target) ? alias || target : match,
    )
    .trimEnd();
}

function editorTone(note, notes) {
  if (note.graphColorMode === "manual") return note.graphTone;
  const prior = notes.find((n) => n.id === note.id);
  if (
    prior?.graphTone &&
    prior.graphColorMode !== "manual" &&
    JSON.stringify(wikiLinks(prior.body).sort()) ===
      JSON.stringify(wikiLinks(note.body).sort())
  )
    return prior.graphTone;
  return assignTone(note, notes, () => 0.74);
}
function GraphColorControl({ note, notes, onChange }) {
  const tone = editorTone(note, notes);
  return (
    <div className="graph-color-control">
      <label className="graph-color-label">
        <input
          type="color"
          aria-label="Цвет на графе"
          value={toneToHex(tone)}
          onChange={(event) =>
            onChange({
              ...note,
              graphTone: hexToTone(event.target.value),
              graphColorMode: "manual",
            })
          }
        />
        <span>Цвет на графе</span>
      </label>
      <span className="graph-color-mode">
        {note.graphColorMode === "manual" ? "Вручную" : "Авто"}
      </span>
      {note.graphColorMode === "manual" && (
        <button
          type="button"
          className="graph-color-reset"
          title="Подобрать оттенок по связанным заметкам"
          onClick={() => {
            const automatic = {
              ...note,
              graphColorMode: "auto",
              graphTone: undefined,
            };
            onChange({ ...automatic, graphTone: assignTone(automatic, notes) });
          }}
        >
          Автоцвет
        </button>
      )}
    </div>
  );
}

function removedConnectionIds(note, notes) {
  const before = notes.find((n) => n.id === note.id);
  const oldLinks = new Set(wikiLinks(before?.body || ""));
  const current = new Set(wikiLinks(note.body));
  return new Set([
    ...(note.removedConnections || []),
    ...notes
      .filter(
        (n) =>
          n.id !== note.id &&
          oldLinks.has(n.title.toLowerCase()) &&
          !current.has(n.title.toLowerCase()),
      )
      .map((n) => n.id),
  ]);
}

function NoteConnections({ note, notes, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const box = useRef(null);
  useEffect(() => {
    const close = (event) => {
      if (!box.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const removed = removedConnectionIds(note, notes);
  const outgoing = new Set(wikiLinks(note.body));
  const candidates = notes.filter((other) => other.id !== note.id);
  const selected = candidates.filter(
    (other) =>
      !removed.has(other.id) &&
      (outgoing.has(other.title.toLowerCase()) ||
        wikiLinks(other.body).includes(note.title.trim().toLowerCase())),
  );
  const selectedIds = new Set(selected.map((other) => other.id));
  const filtered = candidates.filter((other) =>
    other.title
      .toLocaleLowerCase("ru")
      .includes(search.trim().toLocaleLowerCase("ru")),
  );
  function connect(target) {
    const body = outgoing.has(target.title.toLowerCase())
      ? note.body
      : note.body.trimEnd() +
        (note.body.trim() ? "\n\n" : "") +
        `[[${target.title}]]`;
    onChange({
      ...note,
      body,
      links: wikiLinks(body).length,
      removedConnections: [...removed].filter((id) => id !== target.id),
    });
  }
  function disconnect(target) {
    const body = removeWikiLink(note.body, target.title);
    onChange({
      ...note,
      body,
      links: wikiLinks(body).length,
      removedConnections: [...new Set([...removed, target.id])],
    });
  }
  return (
    <div className="note-connections" ref={box}>
      <div className="connections-heading">
        <label>
          <Link2 size={14} />
          Связи с заметками <span>{selected.length}</span>
        </label>
        <button
          type="button"
          className="secondary-btn"
          aria-expanded={open}
          aria-controls="connection-list"
          onClick={() => setOpen(!open)}
        >
          <Plus size={13} />
          Добавить связь
          <ChevronDown size={12} />
        </button>
      </div>
      {open && (
        <div className="connection-picker">
          <label className="connection-search">
            <Search size={14} />
            <input
              autoFocus
              aria-label="Поиск заметки для связи"
              placeholder="Начните вводить название…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setOpen(false);
                }
              }}
            />
          </label>
          <div className="connection-list-label">
            Все заметки · {filtered.length} из {candidates.length}
          </div>
          <div id="connection-list" className="connection-options">
            {filtered.map((other) => (
              <button
                type="button"
                key={other.id}
                aria-pressed={selectedIds.has(other.id)}
                onClick={() =>
                  selectedIds.has(other.id) ? disconnect(other) : connect(other)
                }
              >
                <span
                  className="connection-color"
                  style={{ background: toneCss(other) }}
                />
                <span>{other.title}</span>
                {selectedIds.has(other.id) ? (
                  <Check size={14} />
                ) : (
                  <Plus size={14} />
                )}
              </button>
            ))}
            {!filtered.length && (
              <p>
                {candidates.length
                  ? "Нет подходящих заметок"
                  : "Создайте ещё одну заметку"}
              </p>
            )}
          </div>
        </div>
      )}
      {selected.length ? (
        <div className="connection-chips">
          {selected.map((other) => (
            <span key={other.id}>
              <FileText size={12} />
              <span>{other.title}</span>
              <button
                type="button"
                aria-label={`Убрать связь: ${other.title}`}
                onClick={() => disconnect(other)}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p>Нет связей. Заметка отображается отдельным узлом.</p>
      )}
      {!!removed.size && (
        <p>После сохранения ссылки будут удалены в обеих заметках.</p>
      )}
    </div>
  );
}

function Graph({ notes, onSelect, expanded = false, focusCategory }) {
  const [zoom, setZoom] = useState(1),
    [paused, setPaused] = useState(false),
    [category, setCategory] = useState("Все связи");
  const [rotation, setRotation] = useState({ yaw: 0, pitch: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);
  const suppressClickUntil = useRef(0);
  const graphRef = useRef(null);

  useEffect(() => {
    const graph = graphRef.current;
    function handleWheel(event) {
      // React wheel listeners are passive; a native listener lets the graph
      // consume wheel input without also scrolling the surrounding page.
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? graph.clientHeight
            : 1;
      const delta = Math.max(-100, Math.min(100, event.deltaY * unit));
      setZoom((value) =>
        Math.max(0.6, Math.min(1.7, value * Math.exp(-delta * 0.002))),
      );
    }
    graph.addEventListener("wheel", handleWheel, { passive: false });
    return () => graph.removeEventListener("wheel", handleWheel);
  }, []);

  function finishDrag(event) {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    if (drag.current.moved)
      suppressClickUntil.current = performance.now() + 350;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }

  const basePoints = useMemo(() => {
    const hubs = graphHubs.map(
      (hub) =>
        notes.find((n) => n.id === hub.id) || {
          ...hub,
          isNew: true,
          date: "Сегодня",
          links: 0,
        },
    );
    const all = [
      ...hubs,
      ...notes.filter((n) => !graphHubs.some((h) => h.id === n.id)),
    ];
    const p = all.map((note, i) => {
      const main = i === 0;
      const angle = (i - 1) * 2.39996;
      const radius =
        i < 4
          ? 125
          : 180 + Math.sqrt((i - 4) / Math.max(1, all.length - 4)) * 65;
      return {
        x: main ? 389 : 389 + Math.cos(angle) * radius,
        y: main ? 232 : 232 + Math.sin(angle) * radius * 0.73,
        r: main ? 13 : i < 4 ? 9 : 7,
        main,
        c: note.color,
        tag: note.tag,
        tone: toneCss(note),
        label: note.title,
        note: note.id,
        content: note,
      };
    });
    return p;
  }, [notes]);
  // Rotate the same coordinates for nodes, edges and moving particles, so
  // topology stays fixed while the knowledge space turns in three dimensions.
  const points = useMemo(() => {
    const yaw = (rotation.yaw * Math.PI) / 180;
    const pitch = (rotation.pitch * Math.PI) / 180;
    return basePoints.map((point, index) => {
      const x = point.x - 389,
        y = point.y - 232;
      const z = point.main ? 0 : Math.sin(index * 2.39996) * 85;
      const rx = x * Math.cos(yaw) + z * Math.sin(yaw);
      const rz = -x * Math.sin(yaw) + z * Math.cos(yaw);
      const ry = y * Math.cos(pitch) - rz * Math.sin(pitch);
      return { ...point, x: 389 + rx, y: 232 + ry };
    });
  }, [basePoints, rotation]);
  const edges = useMemo(() => {
    // Every edge is resolved from real wiki-links, including starter nodes.
    let es = [];
    basePoints.forEach((p, a) => {
      const note = p.content;
      if (!note) return;
      for (const title of wikiLinks(note.body)) {
        const target = basePoints.find(
          (n) => n.content.title.toLowerCase() === title,
        )?.content;
        const b = basePoints.findIndex((q) => q.note === target?.id && q.note);
        if (
          b >= 0 &&
          b !== a &&
          !es.some((e) => e.includes(a) && e.includes(b))
        )
          es.push([a, b]);
      }
    });
    return es;
  }, [basePoints, notes]);
  let filter = focusCategory || category;
  return (
    <div className={"graph-shell " + (expanded ? "expanded" : "")}>
      <div className="graph-top">
        <div>
          <span className="live-dot" /> ЖИВАЯ СИСТЕМА{" "}
          <span className="graph-sub">Мышь — вращать · колёсико — масштаб</span>
        </div>
        <button
          className="small-dropdown"
          onClick={() =>
            setCategory(
              category === "Все связи"
                ? "Знания"
                : category === "Знания"
                  ? "Проекты"
                  : category === "Проекты"
                    ? "Личное"
                    : "Все связи",
            )
          }
        >
          {category}
          <ChevronDown size={12} />
        </button>
      </div>
      <svg
        ref={graphRef}
        data-zoom={zoom}
        viewBox="0 0 780 485"
        className={
          "knowledge-graph " +
          (paused ? "paused " : "") +
          (dragging ? "is-dragging" : "")
        }
        tabIndex={0}
        data-yaw={rotation.yaw}
        data-pitch={rotation.pitch}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          drag.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            rotation,
            moved: false,
          };
        }}
        onPointerMove={(event) => {
          const current = drag.current;
          if (!current || current.id !== event.pointerId) return;
          const dx = event.clientX - current.x,
            dy = event.clientY - current.y;
          if (!current.moved && Math.hypot(dx, dy) < 4) return;
          current.moved = true;
          suppressClickUntil.current = performance.now() + 350;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
          const bounds = event.currentTarget.getBoundingClientRect();
          setRotation({
            yaw: current.rotation.yaw + (dx / bounds.width) * 180,
            pitch: current.rotation.pitch - (dy / bounds.height) * 180,
          });
        }}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
        onClickCapture={(event) => {
          if (performance.now() < suppressClickUntil.current) {
            event.stopPropagation();
            event.preventDefault();
          }
        }}
        onKeyDown={(event) => {
          if (
            event.target !== event.currentTarget ||
            !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
              event.key,
            )
          )
            return;
          event.preventDefault();
          setRotation((value) => ({
            yaw:
              value.yaw +
              (event.key === "ArrowRight"
                ? 10
                : event.key === "ArrowLeft"
                  ? -10
                  : 0),
            pitch:
              value.pitch +
              (event.key === "ArrowDown"
                ? -10
                : event.key === "ArrowUp"
                  ? 10
                  : 0),
          }));
        }}
        aria-label="Интерактивный граф знаний"
      >
        <title>
          Колёсико мыши меняет масштаб. Перетаскивайте мышью, чтобы вращать
          граф. Стрелки на клавиатуре тоже работают.
        </title>
        <defs>
          <radialGradient id="halo">
            <stop offset="0%" stopColor="#9162ff" stopOpacity=".17" />
            <stop offset="100%" stopColor="#9162ff" stopOpacity="0" />
          </radialGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>
        <g
          transform={`translate(${390 - 390 * zoom} ${245 - 245 * zoom}) scale(${zoom})`}
        >
          <ellipse cx="390" cy="250" rx="270" ry="220" fill="url(#halo)" />
          {edges.map(([a, b], i) => {
            let p = points[a],
              q = points[b];
            const source = notes.find((note) => note.id === p.note);
            const target = notes.find((note) => note.id === q.note);
            const connected =
              source &&
              target &&
              source.id !== target.id &&
              (wikiLinks(source.body).includes(target.title.toLowerCase()) ||
                wikiLinks(target.body).includes(source.title.toLowerCase()));
            return (
              <g
                key={[p.note, q.note].sort().join(":")}
                className={"edge " + p.c + (connected ? " knowledge-link" : "")}
                data-source={p.note}
                data-target={q.note}
                style={{ color: p.tone }}
              >
                {connected && (
                  <title>
                    {source.title} ↔ {target.title}
                  </title>
                )}
                <line
                  x1={p.x}
                  y1={p.y}
                  x2={q.x}
                  y2={q.y}
                  style={{
                    opacity: connected ? 0.65 : a === 0 ? 0.5 : 0.16,
                    strokeWidth: connected ? 1.25 : 0.8,
                  }}
                />
                <circle
                  r="1.5"
                  className="data-particle"
                  pointerEvents="none"
                  aria-hidden="true"
                >
                  <animateMotion
                    dur={`${3 + (i % 5)}s`}
                    repeatCount="indefinite"
                    path={`M${p.x},${p.y} L${q.x},${q.y}`}
                    begin={`${-i}s`}
                  />
                </circle>
              </g>
            );
          })}
          {points.map((p, i) => {
            let visible =
              filter === "Все связи" ||
              (filter === "Знания" && p.tag === "Знания") ||
              (filter === "Проекты" && p.tag === "Проекты") ||
              (filter === "Личное" && p.tag === "Личное");
            return (
              <g
                key={i}
                className={"node " + p.c + " labeled"}
                data-note-id={p.note}
                style={{ color: p.tone }}
                opacity={visible ? 1 : 0.14}
                onClick={() => onSelect(p.content)}
                tabIndex={p.label ? 0 : undefined}
                role={p.label ? "button" : undefined}
                aria-label={p.label}
                onKeyDown={(e) => e.key === "Enter" && onSelect(p.content)}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={p.r * 2.5}
                  className="node-glow"
                  filter="url(#glow)"
                />
                {p.main && (
                  <>
                    <circle cx={p.x} cy={p.y} r="28" className="pulse-ring" />
                    <circle cx={p.x} cy={p.y} r="20" className="core-ring" />
                  </>
                )}
                <circle cx={p.x} cy={p.y} r={p.r} className="node-dot" />
                {p.main && (
                  <path
                    d={`M${p.x - 5} ${p.y + 1} l4 -6 1 5 5 -1 -4 6 -1 -5Z`}
                    fill="#fff"
                  />
                )}
                {p.label && (
                  <text
                    x={p.x}
                    y={p.y + p.r + 19}
                    textAnchor="middle"
                    className={p.main ? "main-label" : ""}
                  >
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="graph-bottom">
        <div className="legend">
          <span>
            <i className="purple-bg" />
            Знания
          </span>
          <span>
            <i className="blue-bg" />
            Проекты
          </span>
          <span>
            <i className="green-bg" />
            Личное
          </span>
        </div>
        <div className="graph-tools">
          <button
            title="Уменьшить"
            onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
          >
            <ZoomOut size={15} />
          </button>
          <button
            title="Увеличить"
            onClick={() => setZoom((z) => Math.min(1.7, z + 0.15))}
          >
            <ZoomIn size={15} />
          </button>
          <span />
          <button
            title="Центрировать"
            onClick={() => {
              setZoom(1);
              setRotation({ yaw: 0, pitch: 0 });
            }}
          >
            <Focus size={15} />
          </button>
          <button
            title={paused ? "Продолжить анимацию" : "Остановить анимацию"}
            onClick={() => {
              setPaused(!paused);
              document
                .querySelectorAll(".knowledge-graph animateMotion")
                .forEach((el) => {
                  const svg = el.ownerSVGElement;
                  paused ? svg.unpauseAnimations() : svg.pauseAnimations();
                });
            }}
          >
            {paused ? <Play size={13} /> : <Pause size={13} />}
          </button>
        </div>
      </div>
    </div>
  );
}
function App() {
  const [page, setPage] = useState("overview"),
    [notes, setNotes] = useStored("obsicraft-notes-v1", initialNotes),
    [tasks, setTasks] = useStored("obsicraft-tasks-v1", initialTasks),
    [events, setEvents] = useStored("obsicraft-events-v1", []),
    [modal, setModal] = useState(null),
    [editNote, setEditNote] = useState(null),
    [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [messages, setMessages] = useState([]),
    [listening, setListening] = useState(false),
    [toast, setToast] = useState(""),
    [filter, setFilter] = useState("Все"),
    [sidebar, setSidebar] = useState(false),
    [vault, setVault] = useState(null),
    [vaultName, setVaultName] = useStored("obsicraft-vault-name", ""),
    [newTask, setNewTask] = useState(""),
    [calendarOffset, setCalendarOffset] = useState(0),
    [eventDate, setEventDate] = useState(""),
    [eventName, setEventName] = useState(""),
    [eventTime, setEventTime] = useState("10:00");
  const allNotes = useMemo(
    () => [
      ...notes,
      ...graphHubs.filter((hub) => !notes.some((note) => note.id === hub.id)),
    ],
    [notes],
  );
  const graphNotes = useMemo(() => {
    if (!editNote) return notes;
    const updated = allNotes.map((note) =>
      note.id === editNote.id
        ? editNote
        : removedConnectionIds(editNote, allNotes).has(note.id)
          ? { ...note, body: removeWikiLink(note.body, editNote.title) }
          : note,
    );
    return editNote.isNew && !updated.some((note) => note.id === editNote.id)
      ? [...updated, editNote]
      : updated;
  }, [notes, allNotes, editNote]);
  const fileInput = useRef(),
    recognition = useRef(),
    chatEnd = useRef();
  const notify = (text) => {
    setToast(text);
    setTimeout(() => setToast(""), 3800);
  };
  useEffect(() => {
    const f = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setModal("search");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "n") {
        e.preventDefault();
        openNew();
      }
      if (e.key === "Escape") {
        setModal(null);
        setEditNote(null);
        setSidebar(false);
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);
  function navigate(id) {
    setPage(id);
    setSidebar(false);
    setFilter("Все");
  }
  function openNew() {
    setEditNote({
      id: "n" + Date.now(),
      title: "",
      body: "",
      tag: "Знания",
      color: "purple",
      graphTone: randomTone(),
      date: "Сегодня",
      links: 0,
      isNew: true,
    });
  }
  async function saveNote({ keepOpen = false } = {}) {
    if (!editNote.title.trim()) {
      notify("Добавьте название заметки");
      return;
    }
    const previous = notes.find((note) => note.id === editNote.id);
    const sameLinks =
      previous &&
      JSON.stringify([...new Set(wikiLinks(previous.body))].sort()) ===
        JSON.stringify([...new Set(wikiLinks(editNote.body))].sort());
    let n = {
      ...editNote,
      title: editNote.title.trim(),
      links: wikiLinks(editNote.body).length,
      graphTone:
        editNote.graphColorMode === "manual"
          ? editNote.graphTone
          : sameLinks &&
              previous.graphTone &&
              previous.graphColorMode !== "manual"
            ? previous.graphTone
            : assignTone(editNote, allNotes),
    };
    delete n.isNew;
    delete n.removedConnections;
    const removed = removedConnectionIds(editNote, allNotes);
    const changedPeers = notes
      .filter((peer) => removed.has(peer.id))
      .map((peer) => {
        const body = removeWikiLink(peer.body, previous?.title || n.title);
        return { ...peer, body, links: wikiLinks(body).length };
      });
    setNotes((prev) => {
      const peers = prev
        .filter((peer) => peer.id !== n.id)
        .map(
          (peer) =>
            changedPeers.find((changed) => changed.id === peer.id) || peer,
        );
      return [n, ...peers];
    });
    if (vault) {
      try {
        for (const saved of [n, ...changedPeers]) {
          let h = await vault.getFileHandle(
            saved.title.replace(/[<>:"/\\|?*]/g, "-") + ".md",
            { create: true },
          );
          let w = await h.createWritable();
          await w.write(
            saved.body.startsWith("# ")
              ? saved.body
              : `# ${saved.title}\n\n${saved.body}`,
          );
          await w.close();
        }
      } catch {
        notify("Заметка сохранена локально. Нет доступа к папке.");
        if (!keepOpen) setEditNote(null);
        return n;
      }
    }
    if (!keepOpen) setEditNote(null);
    notify(
      vault
        ? "Сохранено в Obsidian vault"
        : "Заметка сохранена в этом браузере",
    );
    return n;
  }
  async function createChildNote() {
    const parent = await saveNote({ keepOpen: true });
    if (!parent) return;
    const child = {
      id: crypto.randomUUID(),
      title: "",
      body: `[[${parent.title}]]`,
      tag: parent.tag,
      color: parent.color,
      date: "Сегодня",
      links: 1,
      isNew: true,
    };
    child.graphTone = assignTone(child, [
      ...allNotes.filter((n) => n.id !== parent.id),
      parent,
    ]);
    setEditNote(child);
    notify(`Новая заметка связана с «${parent.title}». Родитель сохранён.`);
  }
  function downloadNote(n) {
    let blob = new Blob(
      [n.body.startsWith("# ") ? n.body : `# ${n.title}\n\n${n.body}`],
      { type: "text/markdown;charset=utf-8" },
    );
    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = n.title + ".md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function connectVault() {
    if (!window.showDirectoryPicker) {
      notify(
        "Выберите .md файлы для импорта. Для доступа к папке нужен Chrome или Edge.",
      );
      fileInput.current.click();
      return;
    }
    try {
      let dir = await window.showDirectoryPicker({ mode: "readwrite" });
      let imported = [];
      for await (let [name, h] of dir.entries()) {
        if (h.kind === "file" && name.endsWith(".md")) {
          let f = await h.getFile();
          let body = await f.text();
          imported.push({
            id: "v-" + name,
            title: body.match(/^# (.+)/m)?.[1] || name.slice(0, -3),
            body,
            tag: "Знания",
            color: "purple",
            graphTone: randomTone(),
            date: "Сегодня",
            links: (body.match(/\[\[/g) || []).length,
          });
        }
      }
      setVault(dir);
      setVaultName(dir.name);
      if (imported.length)
        setNotes((prev) => [
          ...imported,
          ...prev.filter((n) => !imported.some((i) => i.id === n.id)),
        ]);
      notify(
        `Папка «${dir.name}» подключена. Импортировано: ${imported.length}`,
      );
    } catch (e) {
      if (e.name !== "AbortError")
        notify("Не удалось открыть папку. Попробуйте импорт .md.");
    }
  }
  async function importFiles(e) {
    let imported = await Promise.all(
      [...e.target.files].map(async (f) => {
        let body = await f.text();
        return {
          id: "import-" + Date.now() + f.name,
          title: body.match(/^# (.+)/m)?.[1] || f.name.replace(/\.md$/, ""),
          body,
          tag: "Знания",
          color: "purple",
          graphTone: randomTone(),
          date: "Сегодня",
          links: (body.match(/\[\[/g) || []).length,
        };
      }),
    );
    setNotes((prev) => [...imported, ...prev]);
    notify(`Импортировано заметок: ${imported.length}`);
    e.target.value = "";
  }
  function startVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      notify(
        "Голосовой ввод доступен в Chrome и Edge. Используйте текстовый ввод.",
      );
      return;
    }
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    let r = new SR();
    r.lang = "ru-RU";
    r.interimResults = false;
    r.onresult = (e) => {
      setQuery((q) => (q ? q + " " : "") + e.results[0][0].transcript);
    };
    r.onend = () => setListening(false);
    r.onerror = (e) => {
      setListening(false);
      notify(
        e.error === "not-allowed"
          ? "Разрешите доступ к микрофону в браузере"
          : "Не удалось распознать речь. Попробуйте ещё раз.",
      );
    };
    recognition.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      notify("Не удалось включить микрофон");
    }
  }
  function sendMessage(text = query) {
    if (!text.trim()) return;
    let t = text.trim();
    setQuery("");
    let answer;
    if (/^(запомни|заметка|сохрани)[:\s]/i.test(t)) {
      let content = t.replace(/^(запомни|заметка|сохрани)[:\s]+/i, "");
      setNotes((prev) => [
        {
          id: "n" + Date.now(),
          title: content.slice(0, 60),
          body: "# " + content.slice(0, 60) + "\n\n" + content,
          tag: "Знания",
          color: "purple",
          graphTone: randomTone(),
          date: "Сегодня",
          links: 0,
        },
        ...prev,
      ]);
      answer =
        "Сохранено в заметки. Идея теперь в вашем втором мозге. Вы можете открыть её в разделе «Заметки».";
    } else if (/^(задача|добавь задачу)[:\s]/i.test(t)) {
      let content = t.replace(/^(задача|добавь задачу)[:\s]+/i, "");
      setTasks((p) => [
        ...p,
        { id: Date.now(), text: content, done: false, category: "Личное" },
      ]);
      answer = "Задача «" + content + "» добавлена в ваш список.";
    } else {
      let words = t
        .toLowerCase()
        .split(/\s+/)
        .filter((x) => x.length > 3);
      let found = notes.filter((n) =>
        words.some((w) => (n.title + " " + n.body).toLowerCase().includes(w)),
      );
      answer = found.length
        ? "В ваших заметках нашлось кое-что по теме:\n\n" +
          found
            .slice(0, 3)
            .map(
              (n) =>
                "↗ " +
                n.title +
                "\n" +
                n.body
                  .replace(/^# .+\n/, "")
                  .trim()
                  .slice(0, 150) +
                "…",
            )
            .join("\n\n")
        : "Пока не нашёл этого в ваших заметках. Я локальный помощник: ищу по базе знаний, сохраняю идеи и создаю задачи.\n\nПопробуйте «Запомни: новая идея» или «Задача: подготовиться к встрече». Подключение AI-провайдера запланировано в настройках.";
    }
    setMessages((p) => [
      ...p,
      { role: "user", text: t },
      { role: "assistant", text: answer },
    ]);
  }
  const completed = tasks.filter((t) => t.done).length;
  const shownNotes = notes.filter(
    (n) =>
      (filter === "Все" || n.tag === filter) &&
      (!search ||
        (n.title + " " + n.body).toLowerCase().includes(search.toLowerCase())),
  );
  const month = new Date(2026, 11 + calendarOffset, 1);
  const monthLabel = month.toLocaleDateString("ru-RU", {
    month: "long",
    year: "numeric",
  });
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const startDay = (month.getDay() + 6) % 7;
  return (
    <div className="app">
      <input
        type="file"
        accept=".md,text/markdown"
        multiple
        ref={fileInput}
        onChange={importFiles}
        hidden
      />
      {sidebar && (
        <div className="sidebar-backdrop" onClick={() => setSidebar(false)} />
      )}
      <aside className={"sidebar " + (sidebar ? "is-open" : "")}>
        <Logo />
        <button
          className="workspace-switch"
          onClick={() => setModal("workspace")}
        >
          <div className="workspace-avatar">М</div>
          <div>
            <strong>Моё пространство</strong>
            <span>Личный workspace</span>
          </div>
          <ChevronDown size={14} />
        </button>
        <button className="search-trigger" onClick={() => setModal("search")}>
          <Search size={16} />
          <span>Найти что угодно</span>
          <kbd>⌘ K</kbd>
        </button>
        <div className="nav-caption">ПРОСТРАНСТВО</div>
        <nav>
          {navItems.map((n) => (
            <button
              key={n.id}
              className={page === n.id ? "active" : ""}
              onClick={() => navigate(n.id)}
            >
              <n.icon size={18} />
              <span>{n.name}</span>
              {n.id === "notes" ? (
                <em>{notes.length}</em>
              ) : n.id === "tasks" ? (
                <em>{tasks.filter((t) => !t.done).length}</em>
              ) : n.id === "overview" ? (
                <span className="active-dot" />
              ) : null}
            </button>
          ))}
        </nav>
        <div className="nav-caption collections-caption">
          КОЛЛЕКЦИИ
          <button title="Новая заметка в коллекции" onClick={openNew}>
            <Plus size={14} />
          </button>
        </div>
        <div className="collections">
          {[
            { name: "Знания", c: "purple" },
            { name: "Проекты", c: "blue" },
            { name: "Личное", c: "green" },
          ].map((c) => (
            <button
              key={c.name}
              className={
                page === "notes" && filter === c.name ? "selected" : ""
              }
              onClick={() => {
                setPage("notes");
                setFilter(c.name);
                setSidebar(false);
              }}
            >
              <span className={"collection-icon " + c.c}>
                <Hash size={14} />
              </span>
              {c.name}
              <span>{notes.filter((n) => n.tag === c.name).length}</span>
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="vault-card">
            <div className="vault-icon">
              <div className="obsidian-gem" />
            </div>
            <div>
              <strong>Ваши мысли. Ваши данные.</strong>
              <p>Хранятся в формате Markdown</p>
            </div>
            <button onClick={connectVault}>
              {vault ? "Папка подключена" : "Подключить Obsidian"}
              <ArrowUpRight size={13} />
            </button>
            <div className="vault-status">
              <i className={vault ? "live-dot" : "status-dot"} />
              {vault ? vaultName : "Локальное хранение"}
            </div>
          </div>
          <button className="settings-nav" onClick={() => setModal("settings")}>
            <Settings2 size={17} />
            Настройки и интеграции
          </button>
          <div className="profile">
            <div className="user-avatar">А</div>
            <div>
              <strong>Ваше пространство</strong>
              <span>Личный аккаунт</span>
            </div>
            <button
              title="Настройки профиля"
              onClick={() => setModal("workspace")}
            >
              <MoreHorizontal size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <button className="mobile-menu" onClick={() => setSidebar(true)}>
              <Menu size={19} />
            </button>
            <span className="desktop-icon">
              <Layers3 size={16} />
            </span>
            <span>Моё пространство</span>
            <span className="slash">/</span>
            <strong>{navItems.find((n) => n.id === page)?.name}</strong>
          </div>
          <div className="topbar-right">
            <span className="saved-status">
              <span className="live-dot" />
              Все изменения сохранены
            </span>
            <span className="header-divider" />
            <button
              title="Что нового"
              className="notification-btn"
              onClick={() => setModal("notifications")}
            >
              <Bell size={17} />
              <i />
            </button>
            <button
              className="top-avatar"
              onClick={() => setModal("workspace")}
            >
              А
            </button>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span /> ПОНЕДЕЛЬНИК, 7 ДЕКАБРЯ
              </div>
              <h1>
                {page === "overview" ? (
                  <>
                    Меньше шума. <span>Больше смысла.</span>
                  </>
                ) : page === "graph" ? (
                  <>
                    Всё начинается <span>со связи.</span>
                  </>
                ) : page === "notes" ? (
                  <>
                    Место, где <span>живут мысли.</span>
                  </>
                ) : page === "tasks" ? (
                  <>
                    От мысли <span>к действию.</span>
                  </>
                ) : (
                  <>
                    Ваше время. <span>Ваш ритм.</span>
                  </>
                )}
              </h1>
              <p>
                {page === "overview"
                  ? "Ваши идеи, знания и планы — в одном живом пространстве."
                  : page === "graph"
                    ? "Открывайте неожиданные связи между идеями и знаниями."
                    : page === "notes"
                      ? "Сохраняйте важное. Соединяйте идеи. Создавайте новое."
                      : page === "tasks"
                        ? "Освободите голову для того, что действительно важно."
                        : "Оставляйте место для глубокого фокуса и новых открытий."}
              </p>
            </div>
            <button className="primary-btn new-note" onClick={openNew}>
              <Plus size={16} />
              Новая заметка<span>⌘ N</span>
            </button>
          </div>
          {(page === "overview" || page === "graph") && (
            <>
              <div className="stats-row">
                {[
                  {
                    name: "Всего заметок",
                    value: notes.length,
                    icon: FileText,
                    foot: "Ваша база знаний",
                    c: "purple",
                  },
                  {
                    name: "Связей между идеями",
                    value: notes.reduce((a, n) => a + n.links, 0),
                    icon: Network,
                    foot: "Идеи обретают контекст",
                    c: "blue",
                  },
                  {
                    name: "Задачи на сегодня",
                    value: `${completed} / ${tasks.length}`,
                    icon: CheckCheck,
                    foot: tasks.length - completed + " ждут вашего внимания",
                    c: "green",
                  },
                  {
                    name: "Ваш фокус",
                    value: "Создавать",
                    icon: Focus,
                    foot: "Маленькие шаги. Большие идеи.",
                    c: "orange",
                  },
                ].map((s, i) => (
                  <button
                    className="stat-card"
                    key={i}
                    onClick={() =>
                      i === 0
                        ? navigate("notes")
                        : i === 1
                          ? navigate("graph")
                          : i === 2
                            ? navigate("tasks")
                            : setModal("focus")
                    }
                  >
                    <div className="stat-label">
                      {s.name}
                      <s.icon size={16} className={s.c + "-text"} />
                    </div>
                    <div
                      className={"stat-value " + (i === 3 ? "focus-value" : "")}
                    >
                      {s.value}
                      {i === 0 && (
                        <span className="stat-badge">
                          +{Math.min(notes.length, 3)} за неделю
                        </span>
                      )}
                      {i === 1 && <span className="mini-spark">⌁</span>}
                      {i === 2 && (
                        <div className="tiny-progress">
                          <i
                            style={{
                              width: `${tasks.length ? (completed / tasks.length) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                    <div className="stat-foot">
                      {i === 3 && <span className="orange-dot" />}
                      {s.foot}
                    </div>
                  </button>
                ))}
              </div>
              <div
                className={
                  "workspace-grid " + (page === "graph" ? "graph-page" : "")
                }
              >
                <section className="graph-card panel">
                  <div className="panel-heading">
                    <div className="panel-title">
                      <Network size={17} />
                      <h2>Вселенная ваших знаний</h2>
                      <span className="beta-label">LIVE</span>
                    </div>
                    <button
                      className="icon-btn"
                      title={
                        page === "graph"
                          ? "Вернуться к обзору"
                          : "Развернуть граф"
                      }
                      onClick={() =>
                        navigate(page === "graph" ? "overview" : "graph")
                      }
                    >
                      <Maximize2 size={15} />
                    </button>
                  </div>
                  <Graph
                    notes={graphNotes}
                    onSelect={(n) => setEditNote({ ...n })}
                    expanded={page === "graph"}
                  />
                  <div className="graph-caption">
                    <span>
                      <span className="live-dot" />
                      Ваш второй мозг растёт с каждой мыслью
                    </span>
                    <button onClick={() => setModal("graph-help")}>
                      Как это работает
                      <ArrowUpRight size={12} />
                    </button>
                  </div>
                </section>
                <section className="assistant-card panel">
                  <div className="panel-heading">
                    <div className="panel-title">
                      <Sparkles size={17} className="purple-text" />
                      <h2>Ваш второй мозг</h2>
                    </div>
                    <span className="assistant-local">LOCAL</span>
                  </div>
                  <div className="assistant-body">
                    {!messages.length ? (
                      <>
                        <div className="assistant-orb">
                          <Sparkles size={27} />
                          <span className="orb-ring" />
                        </div>
                        <h3>Давайте подумаем вместе</h3>
                        <p>
                          Освободите голову. Сохраните идею,
                          <br />
                          найдите связь или наметьте план.
                        </p>
                        <div className="suggestions">
                          <button
                            onClick={() =>
                              sendMessage("Какие у меня есть идеи для проекта?")
                            }
                          >
                            <span>
                              <Layers3 size={14} />
                              Найди идеи для проекта
                            </span>
                            <ArrowUpRight size={13} />
                          </button>
                          <button
                            onClick={() =>
                              sendMessage("Что я знаю про второй мозг?")
                            }
                          >
                            <span>
                              <Network size={14} />
                              Что я знаю про второй мозг?
                            </span>
                            <ArrowUpRight size={13} />
                          </button>
                          <button
                            onClick={() =>
                              sendMessage(
                                "Задача: спланировать завтрашний день",
                              )
                            }
                          >
                            <span>
                              <CheckCheck size={14} />
                              Спланировать завтрашний день
                            </span>
                            <ArrowUpRight size={13} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="messages">
                        {messages.map((m, i) => (
                          <div className={"message " + m.role} key={i}>
                            {m.role === "assistant" && <Sparkles size={13} />}
                            <div>{m.text}</div>
                          </div>
                        ))}
                        <div ref={chatEnd} />
                      </div>
                    )}
                  </div>
                  <form
                    className={
                      "assistant-input " + (listening ? "is-listening" : "")
                    }
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendMessage();
                    }}
                  >
                    <textarea
                      aria-label="Сообщение второму мозгу"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={
                        listening
                          ? "Слушаю вас…"
                          : "Мысль, вопрос или новая идея…"
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          sendMessage();
                        }
                      }}
                    />
                    <div className="input-bottom">
                      <button
                        type="button"
                        className={listening ? "mic active" : "mic"}
                        title="Голосовой ввод"
                        onClick={startVoice}
                      >
                        {listening ? (
                          <AudioLines size={16} />
                        ) : (
                          <Mic size={16} />
                        )}
                        <span>
                          {listening ? "Идёт запись" : "Говорите или пишите"}
                        </span>
                      </button>
                      <button
                        type="submit"
                        className="send-btn"
                        aria-label="Отправить"
                        disabled={!query.trim()}
                      >
                        <ArrowUp size={17} />
                      </button>
                    </div>
                  </form>
                  <div className="assistant-footer">
                    <span className="lock-icon">◇</span> Только ваши данные.
                    Только ваш контекст.
                  </div>
                </section>
              </div>
            </>
          )}
          {(page === "overview" || page === "notes") && (
            <section
              className={
                "notes-section " + (page === "notes" ? "full-notes" : "")
              }
            >
              <div className="section-heading">
                <div>
                  <h2>
                    {page === "overview"
                      ? "Недавно в вашем пространстве"
                      : "Все заметки"}
                  </h2>
                  {page === "overview" && (
                    <span>Мысли, к которым хочется вернуться</span>
                  )}
                </div>
                {page === "overview" ? (
                  <button
                    className="text-link"
                    onClick={() => navigate("notes")}
                  >
                    Все заметки
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <div className="notes-actions">
                    <button
                      className="secondary-btn"
                      onClick={() => fileInput.current.click()}
                    >
                      <Upload size={14} />
                      Импорт .md
                    </button>
                    <button
                      className="icon-btn"
                      title="Поиск заметок"
                      onClick={() => setModal("search")}
                    >
                      <Search size={17} />
                    </button>
                  </div>
                )}
              </div>
              {page === "notes" && (
                <div className="filter-row">
                  {["Все", "Знания", "Проекты", "Личное"].map((f) => (
                    <button
                      key={f}
                      className={filter === f ? "selected" : ""}
                      onClick={() => setFilter(f)}
                    >
                      {f}
                      <span>
                        {f === "Все"
                          ? notes.length
                          : notes.filter((n) => n.tag === f).length}
                      </span>
                    </button>
                  ))}
                  <label className="inline-search">
                    <Search size={14} />
                    <input
                      placeholder="Поиск заметок…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                </div>
              )}
              <div className="notes-grid">
                {(page === "overview" ? notes.slice(0, 3) : shownNotes).map(
                  (n) => (
                    <button
                      className="note-card"
                      key={n.id}
                      onClick={() => setEditNote({ ...n })}
                    >
                      <div className="note-card-top">
                        <span className={"note-file-icon " + n.color}>
                          <FileText size={17} />
                        </span>
                        <span className="note-date">{n.date}</span>
                        <ArrowUpRight className="note-open" size={15} />
                      </div>
                      <h3>{n.title}</h3>
                      <p>
                        {n.body
                          .replace(/#.*\n/g, "")
                          .replace(/[>*\[\]-]/g, "")
                          .trim()
                          .slice(0, 105)}
                      </p>
                      <div className="note-card-bottom">
                        <span className={"tag " + n.color}>
                          <i />
                          {n.tag}
                        </span>
                        <span>
                          <Link2 size={12} />
                          {n.links} связей
                        </span>
                      </div>
                    </button>
                  ),
                )}
                {page === "notes" && (
                  <button className="add-note-card" onClick={openNew}>
                    <Plus size={23} />
                    <span>Новая мысль — новая связь</span>
                    <small>Создать заметку</small>
                  </button>
                )}
              </div>
            </section>
          )}
          {page === "overview" && (
            <div className="bottom-dashboard">
              <section className="panel daily-tasks">
                <div className="section-heading">
                  <h2>
                    <CheckCheck size={17} />
                    Маленькие шаги на сегодня
                  </h2>
                  <button
                    className="text-link"
                    onClick={() => navigate("tasks")}
                  >
                    Все задачи
                    <ArrowRight size={13} />
                  </button>
                </div>
                {tasks.slice(0, 3).map((t) => (
                  <div
                    className={"task-row " + (t.done ? "done" : "")}
                    key={t.id}
                  >
                    <button
                      className="task-check"
                      aria-label={
                        t.done ? "Отметить невыполненной" : "Выполнить задачу"
                      }
                      onClick={() =>
                        setTasks((prev) =>
                          prev.map((x) =>
                            x.id === t.id ? { ...x, done: !x.done } : x,
                          ),
                        )
                      }
                    >
                      {t.done && <Check size={12} />}
                    </button>
                    <span>{t.text}</span>
                    <span className="task-category">{t.category}</span>
                  </div>
                ))}
              </section>
              <section className="discovery-card">
                <div className="discovery-icon">
                  <Sparkles size={22} />
                </div>
                <div>
                  <div className="eyebrow">ПРОСТРАНСТВО ДЛЯ ОТКРЫТИЙ</div>
                  <h3>Хорошие идеи не приходят из ниоткуда.</h3>
                  <p>Они рождаются на пересечении того, что вы уже знаете.</p>
                  <button onClick={() => navigate("graph")}>
                    Исследовать связи
                    <ArrowUpRight size={14} />
                  </button>
                </div>
                <div className="discovery-decoration">✳</div>
              </section>
            </div>
          )}
          {page === "tasks" && (
            <section className="panel tasks-page">
              <div className="section-heading">
                <h2>
                  Сегодня <span className="count-label">{tasks.length}</span>
                </h2>
                <span className="muted">
                  Выполнено {completed} из {tasks.length}
                </span>
              </div>
              <div className="task-progress">
                <span
                  style={{
                    width: `${tasks.length ? (completed / tasks.length) * 100 : 0}%`,
                  }}
                />
              </div>
              <form
                className="add-task"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newTask.trim()) {
                    setTasks((p) => [
                      ...p,
                      {
                        id: Date.now(),
                        text: newTask.trim(),
                        done: false,
                        category: "Личное",
                      },
                    ]);
                    setNewTask("");
                  }
                }}
              >
                <Plus size={19} />
                <input
                  placeholder="Что хотите сделать?"
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                />
                <button className="primary-btn" disabled={!newTask.trim()}>
                  Добавить
                </button>
              </form>
              {tasks.map((t) => (
                <div
                  className={"task-row " + (t.done ? "done" : "")}
                  key={t.id}
                >
                  <button
                    className="task-check"
                    aria-label="Изменить статус задачи"
                    onClick={() =>
                      setTasks((p) =>
                        p.map((x) =>
                          x.id === t.id ? { ...x, done: !x.done } : x,
                        ),
                      )
                    }
                  >
                    {t.done && <Check size={12} />}
                  </button>
                  <span>{t.text}</span>
                  <span className="task-category">{t.category}</span>
                  <button
                    className="icon-btn delete-task"
                    title="Удалить задачу"
                    onClick={() =>
                      setTasks((p) => p.filter((x) => x.id !== t.id))
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              {!tasks.length && (
                <div className="empty-state">
                  <CheckCircle2 size={32} />
                  <h3>Чистый лист</h3>
                  <p>
                    Добавьте первую задачу. Всё начинается с маленького шага.
                  </p>
                </div>
              )}
            </section>
          )}
          {page === "calendar" && (
            <>
              <section className="calendar-integration">
                <div className="calendar-integr-icon">
                  <CalendarDays size={23} />
                </div>
                <div>
                  <h3>Ваш график — часть второго мозга</h3>
                  <p>
                    Импортируйте события из Google Calendar в формате .ics или
                    экспортируйте свои планы.
                  </p>
                </div>
                <button
                  className="secondary-btn"
                  onClick={() => setModal("calendar-connect")}
                >
                  Настроить интеграцию
                  <ArrowUpRight size={14} />
                </button>
              </section>
              <section className="panel calendar">
                <div className="section-heading">
                  <h2 className="month-label">{monthLabel}</h2>
                  <div className="calendar-nav">
                    <button
                      className="secondary-btn"
                      onClick={() => setCalendarOffset(0)}
                    >
                      Сегодня
                    </button>
                    <button
                      className="icon-btn"
                      aria-label="Предыдущий месяц"
                      onClick={() => setCalendarOffset((x) => x - 1)}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      className="icon-btn"
                      aria-label="Следующий месяц"
                      onClick={() => setCalendarOffset((x) => x + 1)}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
                <div className="calendar-grid">
                  {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((d) => (
                    <div className="weekday" key={d}>
                      {d}
                    </div>
                  ))}
                  {Array.from({ length: startDay }, (_, i) => (
                    <div className="calendar-day other" key={"empty" + i} />
                  ))}
                  {Array.from({ length: days }, (_, i) => {
                    let d = i + 1,
                      date = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                    return (
                      <button
                        key={d}
                        className={
                          "calendar-day " +
                          (d === 7 && calendarOffset === 0 ? "today" : "")
                        }
                        onClick={() => {
                          setEventDate(date);
                          setModal("event");
                        }}
                      >
                        <span>{d}</span>
                        {events
                          .filter((e) => e.date === date)
                          .map((e) => (
                            <div className="event-chip" key={e.id}>
                              {e.time} {e.name}
                            </div>
                          ))}
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}
          <footer className="page-footer">
            <span>
              <div className="mini-logo">✧</div> Сделано для ясности. Создано
              для вас.
            </span>
            <span>Ваш второй мозг, а не ещё одно приложение.</span>
            <span>
              OBSiCRAFT <span className="footer-version">V 1.0</span>
            </span>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} />
          {toast}
          <button onClick={() => setToast("")}>
            <X size={14} />
          </button>
        </div>
      )}
      {editNote && (
        <div className="modal-backdrop" onClick={() => setEditNote(null)}>
          <section
            className="modal note-editor"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading note-editor-heading">
              <div>
                <FileText size={17} />
                <span>
                  {editNote.isNew ? "Новая заметка" : "Редактор Markdown"}
                </span>
              </div>
              <button
                className="icon-btn"
                title="Закрыть"
                onClick={() => setEditNote(null)}
              >
                <X size={19} />
              </button>
              <div className="child-note-action">
                <button
                  type="button"
                  className="primary-btn child-note-button"
                  onClick={createChildNote}
                  title="Сохранить текущую заметку и создать подчинённую с готовой ссылкой на неё"
                >
                  <Plus size={16} />
                  Создать связанную заметку
                </button>
                <span>Новая заметка будет подчинённой текущей</span>
              </div>
            </div>
            <input
              className="note-title-input"
              placeholder="Дайте мысли название…"
              value={editNote.title}
              onChange={(e) =>
                setEditNote({ ...editNote, title: e.target.value })
              }
            />
            <div className="editor-meta">
              <select
                aria-label="Коллекция"
                value={editNote.tag}
                onChange={(e) =>
                  setEditNote({
                    ...editNote,
                    tag: e.target.value,
                  })
                }
              >
                {["Знания", "Проекты", "Личное"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <span>Markdown · [[связи]] · ваши данные</span>
              <GraphColorControl
                note={editNote}
                notes={allNotes}
                onChange={setEditNote}
              />
            </div>
            <NoteConnections
              key={editNote.id}
              note={editNote}
              notes={allNotes}
              onChange={setEditNote}
            />
            <textarea
              className="markdown-editor"
              aria-label="Текст заметки в Markdown"
              placeholder={
                "# Начните с одной мысли\n\nИспользуйте Markdown и [[ссылки на другие заметки]]…"
              }
              value={editNote.body}
              onChange={(e) =>
                setEditNote({
                  ...editNote,
                  body: e.target.value,
                  links: (e.target.value.match(/\[\[/g) || []).length,
                })
              }
            />
            <div className="editor-footer">
              <div>
                {!editNote.isNew && (
                  <button
                    className="icon-btn danger"
                    title="Удалить заметку"
                    onClick={() => {
                      if (confirm("Удалить эту заметку?")) {
                        setNotes((p) => p.filter((n) => n.id !== editNote.id));
                        setEditNote(null);
                        notify("Заметка удалена");
                      }
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <button
                  className="secondary-btn"
                  onClick={() => downloadNote(editNote)}
                >
                  <Download size={14} />
                  Скачать .md
                </button>
              </div>
              <button className="primary-btn" onClick={saveNote}>
                <Check size={15} />
                Сохранить
              </button>
            </div>
          </section>
        </div>
      )}
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <section
            className={"modal " + (modal === "search" ? "search-modal" : "")}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                {modal === "search" ? (
                  <Search size={18} />
                ) : (
                  <Sparkles size={18} />
                )}
                <span>
                  {
                    {
                      search: "Поиск по вашему пространству",
                      settings: "Настройки и интеграции",
                      workspace: "Ваше пространство",
                      notifications: "Центр событий",
                      focus: "Ваш фокус",
                      "graph-help": "Живой граф знаний",
                      "calendar-connect": "Google Calendar",
                      event: "Новое событие",
                    }[modal]
                  }
                </span>
              </div>
              <button
                className="icon-btn"
                onClick={() => {
                  setModal(null);
                  setSearch("");
                }}
                aria-label="Закрыть"
              >
                <X size={19} />
              </button>
            </div>
            {modal === "search" ? (
              <>
                <input
                  autoFocus
                  className="global-search"
                  placeholder="Название, идея или ключевое слово…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <div className="search-results">
                  {notes
                    .filter((n) =>
                      (n.title + " " + n.body)
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                    )
                    .map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setEditNote({ ...n });
                          setModal(null);
                          setSearch("");
                        }}
                      >
                        <span className={"note-file-icon " + n.color}>
                          <FileText size={17} />
                        </span>
                        <div>
                          <strong>{n.title}</strong>
                          <span>{n.tag} · Markdown</span>
                        </div>
                        <ArrowUpRight size={15} />
                      </button>
                    ))}
                  {!notes.some((n) =>
                    (n.title + " " + n.body)
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                  ) && (
                    <div className="empty-state">
                      <Search size={24} />
                      <p>Ничего не найдено. Попробуйте другое слово.</p>
                    </div>
                  )}
                </div>
                <div className="modal-hint">
                  <kbd>esc</kbd> чтобы закрыть{" "}
                  <span>Ищем только в ваших заметках</span>
                </div>
              </>
            ) : modal === "settings" ? (
              <div className="modal-content">
                <p className="modal-intro">
                  Ваши данные принадлежат вам. Подключайте только то, что нужно.
                </p>
                <div className="integration-item">
                  <div className="integration-icon obsidian-integration">
                    <div className="obsidian-gem" />
                  </div>
                  <div>
                    <h3>Obsidian vault</h3>
                    <p>
                      {vault
                        ? `Подключена папка: ${vaultName}`
                        : vaultName
                          ? `Папка «${vaultName}» — требуется повторный доступ`
                          : "Чтение и запись .md в локальную папку"}
                    </p>
                  </div>
                  <button className="secondary-btn" onClick={connectVault}>
                    {vault ? "Сменить" : "Подключить"}
                  </button>
                </div>
                <div className="integration-item">
                  <div className="integration-icon">
                    <CalendarDays size={22} />
                  </div>
                  <div>
                    <h3>Google Calendar</h3>
                    <p>Импорт и экспорт календаря .ics</p>
                  </div>
                  <button
                    className="secondary-btn"
                    onClick={() => setModal("calendar-connect")}
                  >
                    Настроить
                  </button>
                </div>
                <div className="integration-item">
                  <div className="integration-icon">
                    <BrainCircuit size={22} />
                  </div>
                  <div>
                    <h3>AI-провайдер</h3>
                    <p>Сейчас работает локальный поиск. API — в разработке.</p>
                  </div>
                  <span className="coming-soon">Скоро</span>
                </div>
                <div className="settings-section">
                  <h3>Переносимость данных</h3>
                  <p>
                    Импортируйте Markdown-заметки или скачайте резервную копию
                    пространства.
                  </p>
                  <div className="button-row">
                    <button
                      className="secondary-btn"
                      onClick={() => fileInput.current.click()}
                    >
                      <Upload size={14} />
                      Импорт .md
                    </button>
                    <button
                      className="secondary-btn"
                      onClick={() => {
                        let a = document.createElement("a");
                        a.href = URL.createObjectURL(
                          new Blob(
                            [JSON.stringify({ notes, tasks, events }, null, 2)],
                            { type: "application/json" },
                          ),
                        );
                        a.download = "obsicraft-backup.json";
                        a.click();
                        URL.revokeObjectURL(a.href);
                        notify("Резервная копия скачана");
                      }}
                    >
                      <Download size={14} />
                      Резервная копия
                    </button>
                  </div>
                </div>
                <p className="privacy-note">
                  <CheckCircle2 size={14} />
                  Заметки хранятся локально. Распознавание речи может
                  использовать сервис браузера.
                </p>
              </div>
            ) : modal === "workspace" ? (
              <div className="modal-content">
                <div className="workspace-large-avatar">М</div>
                <h2>Моё пространство</h2>
                <p className="modal-intro">
                  Личное место для ваших знаний, планов и идей.
                </p>
                <div className="workspace-stats">
                  <div>
                    <strong>{notes.length}</strong>
                    <span>заметок</span>
                  </div>
                  <div>
                    <strong>{tasks.length}</strong>
                    <span>задач</span>
                  </div>
                  <div>
                    <strong>{notes.reduce((a, n) => a + n.links, 0)}</strong>
                    <span>связей</span>
                  </div>
                </div>
                <p className="privacy-note">
                  <Globe size={15} />
                  Локальное пространство · Данные хранятся на этом устройстве
                </p>
                <button
                  className="primary-btn"
                  onClick={() => setModal("settings")}
                >
                  Управление данными
                  <ArrowRight size={14} />
                </button>
              </div>
            ) : modal === "notifications" ? (
              <div className="modal-content">
                <div className="notification-item">
                  <span className="live-dot" />
                  <div>
                    <h3>Добро пожаловать в Obsicraft</h3>
                    <p>
                      Ваш второй мозг готов. Создайте первую заметку или
                      подключите папку Obsidian.
                    </p>
                    <small>Сегодня</small>
                  </div>
                </div>
                <div className="notification-item">
                  <CheckCircle2 size={17} className="green-text" />
                  <div>
                    <h3>Всё под вашим контролем</h3>
                    <p>
                      Заметки и задачи автоматически сохраняются в этом
                      браузере. Делайте резервные копии в настройках.
                    </p>
                    <small>Система</small>
                  </div>
                </div>
              </div>
            ) : modal === "focus" ? (
              <div className="modal-content">
                <div className="focus-modal-icon">
                  <Focus size={35} />
                </div>
                <h2>Создавать, а не отвлекаться</h2>
                <p className="modal-intro">
                  Выберите одну важную задачу. Закройте лишние вкладки. Сделайте
                  первый маленький шаг.
                </p>
                <div className="focus-tasks">
                  {tasks
                    .filter((t) => !t.done)
                    .map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setModal(null);
                          navigate("tasks");
                        }}
                      >
                        <Circle size={15} />
                        {t.text}
                        <ArrowRight size={14} />
                      </button>
                    ))}
                </div>
                <button
                  className="primary-btn"
                  onClick={() => {
                    setModal(null);
                    openNew();
                  }}
                >
                  Начать с чистого листа
                  <SquarePen size={15} />
                </button>
              </div>
            ) : modal === "graph-help" ? (
              <div className="modal-content">
                <h2>Мысли не живут поодиночке</h2>
                <p className="modal-intro">
                  Каждая яркая точка — заметка или тема. Линии показывают связи,
                  по которым ваши идеи находят друг друга.
                </p>
                <div className="help-step">
                  <span>01</span>
                  <div>
                    <h3>Сохраните мысль</h3>
                    <p>Напишите заметку в Markdown или продиктуйте идею.</p>
                  </div>
                </div>
                <div className="help-step">
                  <span>02</span>
                  <div>
                    <h3>Соедините знания</h3>
                    <p>Используйте [[Название заметки]], чтобы связать идеи.</p>
                  </div>
                </div>
                <div className="help-step">
                  <span>03</span>
                  <div>
                    <h3>Исследуйте</h3>
                    <p>
                      Нажимайте на подписанные узлы. Фильтруйте коллекции и
                      меняйте масштаб.
                    </p>
                  </div>
                </div>
                <p className="privacy-note">
                  Все узлы открывают содержимое. Линии между заметками
                  показывают wiki-связи; центральные линии соединяют разделы
                  навигации.
                </p>
              </div>
            ) : modal === "calendar-connect" ? (
              <CalendarSettings
                events={events}
                setEvents={setEvents}
                notify={notify}
              />
            ) : modal === "event" ? (
              <form
                className="modal-content event-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!eventName.trim()) return;
                  setEvents((p) => [
                    ...p,
                    {
                      id: Date.now(),
                      name: eventName.trim(),
                      date: eventDate,
                      time: eventTime,
                    },
                  ]);
                  setEventName("");
                  setModal(null);
                  notify("Событие добавлено");
                }}
              >
                <label>
                  Название события
                  <input
                    autoFocus
                    required
                    placeholder="Время для важного"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                  />
                </label>
                <div className="button-row">
                  <label>
                    Дата
                    <input
                      required
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                    />
                  </label>
                  <label>
                    Время
                    <input
                      required
                      type="time"
                      value={eventTime}
                      onChange={(e) => setEventTime(e.target.value)}
                    />
                  </label>
                </div>
                {events
                  .filter((e) => e.date === eventDate)
                  .map((e) => (
                    <div key={e.id} className="existing-event">
                      <Clock3 size={14} />
                      {e.time} · {e.name}
                      <button
                        type="button"
                        className="icon-btn"
                        title="Удалить событие"
                        onClick={() =>
                          setEvents((p) => p.filter((x) => x.id !== e.id))
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                <button className="primary-btn" type="submit">
                  <Plus size={15} />
                  Добавить событие
                </button>
              </form>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
function CalendarSettings({ events, setEvents, notify }) {
  let input = useRef();
  async function importIcs(e) {
    try {
      let text = await e.target.files[0].text();
      let found = [...text.matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g)]
        .map((m, i) => {
          let block = m[1],
            title = block.match(/SUMMARY:(.*)/)?.[1]?.trim(),
            dt = block.match(
              /DTSTART(?:;[^:\r\n]*)?:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/,
            );
          if (!title || !dt) return null;
          return {
            id: Date.now() + i,
            name: title.replace(/\\n/g, " ").replace(/\\,/g, ","),
            date: `${dt[1]}-${dt[2]}-${dt[3]}`,
            time: dt[4] ? dt[4] + ":" + dt[5] : "00:00",
          };
        })
        .filter(Boolean);
      if (!found.length) {
        notify("В файле не найдено событий");
        return;
      }
      setEvents((prev) => [
        ...prev,
        ...found.filter(
          (n) =>
            !prev.some(
              (p) =>
                p.date === n.date && p.name === n.name && p.time === n.time,
            ),
        ),
      ]);
      notify(`Импортировано событий: ${found.length}`);
    } catch {
      notify("Не удалось прочитать .ics файл");
    }
    e.target.value = "";
  }
  function exportIcs() {
    if (!events.length) {
      notify("Сначала добавьте события в календарь");
      return;
    }
    let esc = (s) =>
      s
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");
    let text =
      "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Obsicraft//Calendar//RU\r\n" +
      events
        .map((e) => {
          let start =
            e.date.replaceAll("-", "") + "T" + e.time.replace(":", "") + "00";
          return `BEGIN:VEVENT\r\nUID:${e.id}@obsicraft\r\nDTSTAMP:${new Date()
            .toISOString()
            .replace(/[-:]/g, "")
            .replace(
              /\.\d+Z/,
              "Z",
            )}\r\nDTSTART:${start}\r\nSUMMARY:${esc(e.name)}\r\nEND:VEVENT`;
        })
        .join("\r\n") +
      "\r\nEND:VCALENDAR";
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
    a.download = "obsicraft.ics";
    a.click();
    URL.revokeObjectURL(a.href);
    notify("Календарь экспортирован");
  }
  return (
    <div className="modal-content">
      <div className="google-calendar-logo">
        <CalendarDays size={32} />
      </div>
      <h2>Планы в одном пространстве</h2>
      <p className="modal-intro">
        Обменивайтесь событиями с Google Calendar через открытый формат
        iCalendar.
      </p>
      <div className="calendar-steps">
        <p>
          <span>1</span>Откройте Google Calendar → Настройки → Импорт и экспорт.
        </p>
        <p>
          <span>2</span>Экспортируйте календарь, распакуйте архив и выберите
          .ics файл.
        </p>
        <p>
          <span>3</span>Импортируйте его сюда. Ваши события появятся в
          календаре.
        </p>
      </div>
      <input
        ref={input}
        type="file"
        accept=".ics,text/calendar"
        hidden
        onChange={importIcs}
      />
      <div className="button-row">
        <button className="primary-btn" onClick={() => input.current.click()}>
          <Upload size={15} />
          Импортировать .ics
        </button>
        <button className="secondary-btn" onClick={exportIcs}>
          <Download size={15} />
          Экспорт событий
        </button>
      </div>
      <div className="integration-notice">
        <KeyRound size={17} />
        <p>
          Автоматическая двусторонняя синхронизация требует сервера и Google
          OAuth. В этой версии доступен ручной импорт и экспорт — без передачи
          паролей или токенов.
        </p>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
