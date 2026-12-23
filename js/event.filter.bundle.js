// ========================================================
// Фільтр записів календаря: об'єкт / замовлення / опис
// - працює лише по вже завантажених записах (день або тиждень)
// - «Сховати» — властивість display запису (FullCalendar сам перераховує сітку й «ще N»),
//   «Приглушити» — data-filter на DOM-елементі, решту робить CSS
// ========================================================

const FIELDS = ["objCode", "kzajCode", "description"];
const HIGHLIGHT_NAME = "ev-filter";

const pad2 = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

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
  const resetBtn = root.querySelector("#fReset");
  const summary = root.querySelector("#fSummary");
  // початкові налаштування — це атрибути checked у розмітці
  const settings = [...panel.querySelectorAll("input")];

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
    // незбережені записи з інших періодів у підсумок не входять
    const { currentStart, currentEnd } = calendar.view;
    const states = new Map();
    const minutesByDay = new Map();
    let total = 0, found = 0, minutes = 0; // minutes: без фільтра — усі записи, з фільтром — знайдені

    const addToDay = (ev, evMinutes) => {
      const key = dayKey(ev.start);
      minutesByDay.set(key, (minutesByDay.get(key) || 0) + evMinutes);
    };

    for (const ev of calendar.getEvents()) {
      if (ev.extendedProps?.__skd_marker) continue;
      const isCounted = ev.start >= currentStart && ev.start < currentEnd;
      const evMinutes = (ev.end - ev.start) / 60000;
      if (isCounted) total++;
      if (!patterns) {
        addToDay(ev, evMinutes);
        if (isCounted) minutes += evMinutes;
        continue;
      }

      if (isMatch(ev, patterns)) {
        addToDay(ev, evMinutes);
        if (isCounted) {
          found++;
          minutes += evMinutes;
        }
        states.set(ev.id, "match");
      } else if (!pinnedIds.has(ev.id) && !isAlwaysVisible(ev)) {
        states.set(ev.id, rest);
      }
    }

    calendar.batchRendering(() => {
      for (const ev of calendar.getEvents()) {
        if (ev.extendedProps?.__skd_marker) continue;
        const display = states.get(ev.id) === "hide" ? "none" : "auto";
        if (ev.display !== display) ev.setProp("display", display);
      }
    });

    const ranges = [];
    calendarEl.querySelectorAll(".fc-event[data-event-id]:not(.fc-bg-event)").forEach(el => {
      const state = states.get(el.dataset.eventId);
      if (state === "dim") el.dataset.filter = state;
      else delete el.dataset.filter;
      if (state === "match") collectRanges(el, patterns, ranges);
    });
    if (globalThis.CSS?.highlights) {
      if (ranges.length) CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(...ranges));
      else CSS.highlights.delete(HIGHLIGHT_NAME);
    }

    // місяць: години дня біля його числа (при фільтрі — лише знайдені записи)
    calendarEl.querySelectorAll(".fc-daygrid-day[data-date] .fc-daygrid-day-top").forEach(el => {
      const dayMinutes = minutesByDay.get(el.closest(".fc-daygrid-day").dataset.date);
      if (dayMinutes) el.dataset.total = formatDuration(dayMinutes);
      else delete el.dataset.total;
    });

    root.classList.toggle("is-on", !!patterns);
    clearBtn.hidden = !input.value;
    const caption = patterns ? `Знайдено ${found} з ${total}` : total ? `Усього ${total}` : "";
    summary.textContent = caption + (minutes ? `\n${formatDuration(minutes)}` : "");

    const isDefault = settings.every(el => el.checked === el.defaultChecked);
    optionsBtn.classList.toggle("is-changed", !isDefault);
    resetBtn.hidden = isDefault;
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
  resetBtn.addEventListener("click", () => {
    settings.forEach(el => { el.checked = el.defaultChecked; });
    settings[0].focus(); // кнопка зараз сховається, а Escape має й далі закривати панель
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
