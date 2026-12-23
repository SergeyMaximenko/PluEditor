// ========================================================
// Фільтр записів календаря: об'єкт / замовлення / опис
// - працює лише по вже завантажених записах (день або тиждень)
// - записи не змінює: ставить data-filter на DOM-елементи, решту робить CSS
// ========================================================

const FIELDS = ["objCode", "kzajCode", "description"];
const HIGHLIGHT_NAME = "ev-filter";

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Регулярний вираз для поля. «Точний збіг»: для кодів — усе значення,
// для опису — ціле слово (порівнювати весь текст опису немає сенсу)
function buildPattern(field, text, isExact) {
  const t = escapeRegExp(text);
  if (!isExact) return new RegExp(t, "giu");
  if (field === "description") return new RegExp(`(?<![\\p{L}\\p{N}_])${t}(?![\\p{L}\\p{N}_])`, "giu");
  return new RegExp(`^\\s*${t}\\s*$`, "giu");
}

// isAlwaysVisible(ev) — записи, які не можна ховати (незбережені, з помилкою)
export function initEventFilter({ root, calendar, calendarEl, isAlwaysVisible, formatDuration }) {
  const input = root.querySelector("#fText");
  const clearBtn = root.querySelector("#fClear");
  const optionsBtn = root.querySelector("#fOptions");
  const panel = root.querySelector("#fPanel");
  const summary = root.querySelector("#fSummary");

  // щойно збережені записи: не зникають з екрана, доки фільтр не змінили
  const pinnedIds = new Set();
  let frame = 0;

  const radio = (name) => panel.querySelector(`input[name="${name}"]:checked`).value;
  const checkedFields = () => FIELDS.filter(f => panel.querySelector(`input[value="${f}"]`).checked);

  function attach() {
    if (calendarEl.contains(root)) return;
    const toolbar = calendarEl.querySelector(".fc-header-toolbar");
    if (!toolbar) return;
    toolbar.insertBefore(root, toolbar.lastElementChild);
    root.hidden = false;
  }

  function getPatterns() {
    const text = input.value.trim();
    if (!text) return null;
    const isExact = radio("fMode") === "exact";
    return new Map(checkedFields().map(f => [f, buildPattern(f, text, isExact)]));
  }

  function isMatch(ev, patterns) {
    return [...patterns].some(([field, re]) => String(ev.extendedProps?.[field] ?? "").search(re) >= 0);
  }

  // Підсвітка через CSS Custom Highlight API: DOM запису не чіпаємо, ним керує FullCalendar
  function collectRanges(el, patterns, ranges) {
    const title = el.querySelector(".fc-event-title");
    if (!title) return;
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      const field = parent.closest(".ev-obj-code") ? "objCode"
        : parent.closest(".ev-kzaj-code") ? "kzajCode" : "description";
      const re = patterns.get(field);
      if (!re) continue;
      for (const m of node.data.matchAll(re)) {
        const range = new Range();
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        ranges.push(range);
      }
    }
  }

  function apply() {
    frame = 0;
    attach();

    const patterns = getPatterns();
    const rest = radio("fRest");
    const { activeStart, activeEnd } = calendar.view;
    const states = new Map();
    let total = 0, found = 0, minutes = 0;

    for (const ev of calendar.getEvents()) {
      if (ev.extendedProps?.__skd_marker) continue;
      if (ev.start < activeStart || ev.start >= activeEnd) continue;
      total++;
      if (!patterns) continue;

      if (isMatch(ev, patterns)) {
        found++;
        minutes += (ev.end - ev.start) / 60000;
        states.set(ev.id, "match");
      } else if (!pinnedIds.has(ev.id) && !isAlwaysVisible(ev)) {
        states.set(ev.id, rest);
      }
    }

    const ranges = [];
    calendarEl.querySelectorAll(".fc-timegrid-event[data-event-id]").forEach(el => {
      const state = states.get(el.dataset.eventId);
      if (state === "hide" || state === "dim") el.dataset.filter = state;
      else delete el.dataset.filter;
      if (state === "match") collectRanges(el, patterns, ranges);
    });
    if (globalThis.CSS?.highlights) {
      if (ranges.length) CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(...ranges));
      else CSS.highlights.delete(HIGHLIGHT_NAME);
    }

    root.classList.toggle("is-on", !!patterns);
    clearBtn.hidden = !input.value;
    summary.textContent = patterns
      ? `Знайдено ${found} з ${total}` + (found ? `\n${formatDuration(minutes)}` : "")
      : "";

    const isDefault = checkedFields().length === FIELDS.length
      && radio("fMode") === "like" && rest === "hide";
    optionsBtn.classList.toggle("is-changed", !isDefault);
  }

  // Кілька змін поспіль -> одне застосування перед найближчою промальовкою
  function schedule() {
    if (!frame) frame = requestAnimationFrame(apply);
  }

  function onFilterChanged() {
    pinnedIds.clear();
    schedule();
  }

  function clearText() {
    input.value = "";
    onFilterChanged();
  }

  function togglePanel(isOpen) {
    panel.hidden = !isOpen;
    optionsBtn.setAttribute("aria-expanded", String(isOpen));
  }

  input.addEventListener("input", onFilterChanged);
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (input.value) clearText();
    else togglePanel(false);
  });
  clearBtn.addEventListener("click", () => { clearText(); input.focus(); });

  optionsBtn.addEventListener("click", () => togglePanel(panel.hidden));
  panel.addEventListener("change", (e) => {
    // хоча б одне поле має лишитись, інакше шукати ніде
    if (e.target.type === "checkbox" && !checkedFields().length) e.target.checked = true;
    onFilterChanged();
  });
  panel.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    togglePanel(false);
    optionsBtn.focus();
  });
  document.addEventListener("mousedown", (e) => {
    if (!panel.hidden && !root.contains(e.target)) togglePanel(false);
  });

  calendar.on("eventsSet", schedule);
  apply();

  return {
    schedule,
    pin: (id) => pinnedIds.add(String(id)),
  };
}
