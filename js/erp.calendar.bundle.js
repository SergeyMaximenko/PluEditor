// /js/erp.calendar.bundle.js
// "ЗОЛОТОЙ" файл: FullCalendar + календарные стили + выделение/контекст-меню/drag-unselect.
// В app.js остаются только модалка + REST + спинеры.

const STYLE_ID = "erp-calendar-style-v5";

function injectCalendarCssOnce(cssText){
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement("style");
  st.id = STYLE_ID;
  st.textContent = cssText;
  document.head.appendChild(st);
}

const CALENDAR_CSS = `
/* off-hours */
.fc .fc-timegrid-slot-lane.offhours-slot{
  background: var(--offhours) !important;
}

/* event look */
.fc .fc-timegrid-event{
  border: 1px solid var(--event-border) !important;
  background: var(--event-bg) !important;
  color: #0a0a0a !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  overflow: hidden;
}
.fc .fc-timegrid-event::before{
  content:"";
  position:absolute;
  left:0; top:0; bottom:0;
  width: 4px;
  background: var(--event-accent);
  pointer-events: none;
}
.fc .fc-timegrid-event .fc-event-main{ padding-left: 6px; }
.fc .fc-event-time{ font-weight: 700; font-size: 11px; color: rgba(0,0,0,1) !important; }
.fc .fc-event-title{ font-weight: 400; font-size: 12px; line-height: 1.2; color: rgba(0,0,0,1) !important; }

/* grid */
.fc .fc-timegrid-slot{ border-top: 1px solid var(--grid-minor); }
.fc td.fc-timegrid-slot[data-time$=":00:00"]{ border-top: 1px solid var(--grid-hour) !important; }
.fc td.fc-timegrid-slot[data-time$=":15:00"],
.fc td.fc-timegrid-slot[data-time$=":30:00"],
.fc td.fc-timegrid-slot[data-time$=":45:00"]{
  border-top-style: dashed !important;
  border-top-color: rgba(0,0,0,.10) !important;
}

/* resizers */
.fc .fc-event-resizer { height: 8px; }
.fc .fc-event-resizer-start { cursor: n-resize; }
.fc .fc-event-resizer-end { cursor: s-resize; }

/* today */
.fc .fc-day-today,
.fc .fc-timegrid-col.fc-day-today,
.fc .fc-timegrid-col.fc-day-today .fc-timegrid-col-bg{ background: transparent !important; }

/* selection highlight -> transparent */
.fc .fc-highlight{
  background: transparent !important;
  border-top: none !important;
  border-bottom: none !important;
  pointer-events: none !important;
}

/* mirror selection -> orange block with time */
.fc .fc-timegrid-event.fc-event-mirror,
.fc .fc-timegrid-event.fc-mirror,
.fc .fc-event.fc-event-mirror{
  background: var(--sel-bg) !important;
  border: 1px solid var(--sel-line) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  color: #111 !important;
  pointer-events: none !important;
}


/* ===== FIX: when dragging/resizing an EXISTING event, mirror must look like "active" =====
   FullCalendar adds fc-event-dragging / fc-event-resizing during interaction.
   We override yellow mirror with active-blue styles only in those states.
*/
.fc .fc-event.fc-event-mirror.fc-event-dragging,
.fc .fc-event.fc-event-mirror.fc-event-resizing,
.fc .fc-timegrid-event.fc-event-mirror.fc-event-dragging,
.fc .fc-timegrid-event.fc-event-mirror.fc-event-resizing,
.fc .fc-timegrid-event.fc-mirror.fc-event-dragging,
.fc .fc-timegrid-event.fc-mirror.fc-event-resizing{
  background: rgba(26, 115, 232, .22) !important;
  border: 1px solid rgba(26, 115, 232, .95) !important;
  color: rgba(0,0,0,.92) !important;
}
.fc .fc-event.fc-event-mirror.fc-event-dragging::before,
.fc .fc-event.fc-event-mirror.fc-event-resizing::before,
.fc .fc-timegrid-event.fc-event-mirror.fc-event-dragging::before,
.fc .fc-timegrid-event.fc-event-mirror.fc-event-resizing::before,
.fc .fc-timegrid-event.fc-mirror.fc-event-dragging::before,
.fc .fc-timegrid-event.fc-mirror.fc-event-resizing::before{
  display: none !important;
}




.fc .fc-timegrid-event.fc-event-mirror::before,
.fc .fc-timegrid-event.fc-mirror::before{
  display: none !important;
}
.fc .fc-timegrid-event.fc-event-mirror .fc-event-time,
.fc .fc-timegrid-event.fc-mirror .fc-event-time{
  font-weight: 700 !important;
  color: rgba(0,0,0,.85) !important;
}

/* FullCalendar adds " - " after time — remove */
.fc .fc-event-time:after,
.fc .fc-event-time::after{
  content: "" !important;
  display: none !important;
}

/* ===================== SKD (background) over works ===================== */
/* Put background layer above events (so marker line is visible) */
.fc .fc-timegrid-col-bg{ z-index: 6 !important; }
.fc .fc-timegrid-event-harness{ z-index: 3 !important; }

/* Harness for SKD marker */
.fc .fc-timegrid-bg-harness.skd-marker{
  pointer-events: none !important;
  z-index: 7 !important;
}

/* Make bg transparent; draw marker line */
.fc .fc-timegrid-bg-harness.skd-marker > .fc-bg-event{
  background: transparent !important;
  opacity: 1 !important;
}
/* ЛІНІЯ SKD — через background, щоб ::after був вільний */
.fc .fc-timegrid-bg-harness.skd-marker{
  background-repeat: no-repeat;
  background-size: 100% 2px;
  background-position: top left;
  background-image: linear-gradient(to right, var(--skd-from), var(--skd-from));
}
.fc .fc-timegrid-bg-harness.skd-marker.skd-to{
  background-image: linear-gradient(to right, var(--skd-to), var(--skd-to));
}


/* Badge (data-skd-label is on harness) */
.fc .fc-timegrid-bg-harness.skd-marker::before{
  content: attr(data-skd-label);
  position: absolute;
  
  left: 50%;
  transform: translateX(-50%);

  top: -18px;
  font-size: 11px;
  font-weight: 500;
  background: rgba(255,255,255,.85);
  padding: 1px 6px;
  border-radius: 10px;
  border: 1px solid rgba(0,0,0,.10);
  line-height: 1.2;
  color: var(--skd-from);
  z-index: 8;
}
.fc .fc-timegrid-bg-harness.skd-marker.skd-to::before{
  color: var(--skd-to);
}


/* ✅ Додаткова мітка тільки для "СКД по" */
.fc .fc-timegrid-bg-harness.skd-marker.skd-to::after{
  content: attr(data-skd-to-tag);
  position: absolute;

  left: 50%;
  transform: translateX(-50%);

  top: 6px;                /* під лінію */

  font-size: 11px;
  font-weight: 500;
  background: rgba(255,255,255,.85);
  padding: 2px 8px;        /* трохи ширше */
  border-radius: 10px;
  border: 1px solid rgba(0,0,0,.10);
  line-height: 1.2;
  color: #a91495;
  z-index: 9;

  /* ✅ ГОЛОВНЕ: 1 рядок */
  white-space: nowrap;
  width: max-content;
  max-width: none;
}





/* ===== Colored codes inside event title ===== */
.fc .ev-obj-code{
  color: #0000ff;
  font-weight: 700;
}
.fc .ev-kzaj-code{
  color: #009E3A;
  font-weight: 700;
}
.fc .ev-obj-code:empty,
.fc .ev-kzaj-code:empty{
  display: none;
}

.fc .ev-obj-code,
.fc .ev-kzaj-code{
  display: inline-block;
  margin-right: 2px;
}


/* ===== COMPACT TIMEGRID HEIGHT ===== */


/* ===== COMPACT TIMEGRID HEIGHT (zoomable) ===== */
/* ===== ZOOMABLE ROW HEIGHT (works) ===== */
:root{
  --fcRowHBase: 20px;     /* zoom 0 */
  --fcRowZoomStep: 2px;   /* шаг: +1 = +3px (подбери) */
  --fcRowZoom: 0;         /* целое значение */
  --fcRowH: calc(var(--fcRowHBase) + (var(--fcRowZoom) * var(--fcRowZoomStep)));
}

/* ✅ ключевое: именно TR задаёт реальную геометрию слотов */
.fc .fc-timegrid-slots tr{
  height: var(--fcRowH) !important;
}

/* (не обязательно, но часто помогает чтобы внутри не было “своей” высоты) */
.fc .fc-timegrid-slot,
.fc .fc-timegrid-slot-lane{
  height: 100% !important;
}









/* 1. Прибираємо псевдо-рядок, який розпирає table */
/*
.fc .fc-timegrid-slot:empty::before,
.fc .fc-timegrid-slot-lane:empty::before{
  _content: none !important;
  _display: none !important;
}

/* 2. Фіксуємо висоту рядка таблиці */
.fc .fc-timegrid-slots tr{
  _height: 5px !important;   /* <-- міняй це число */
}

/* 3. Прибираємо внутрішній line-height */
.fc .fc-timegrid-slot,
.fc .fc-timegrid-slot-lane{
  _height: 5px !important;
  _padding: 0 !important;
  _line-height: 0 !important;
}

.fc .fc-timegrid-slots td{
  line-height: 0 !important;
}

`;

const MONTH_VIEW = "dayGridMonth";
const MONTH_SHORT = new Intl.DateTimeFormat("uk", { month: "short" }); // «груд.»

function needsAttention(ev){
  return Number(String(ev.id).startsWith("tmp-") || !!(ev.__create_error || ev.__update_error || ev.__delete_error));
}

function escapeAttr(s){
  return String(s ?? "").replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function pad2(n){ return String(n).padStart(2,"0"); }
function fmtTime(d){ d = new Date(d); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }

function minutesDiff(a,b){
  return Math.round((b.getTime()-a.getTime())/60000);
}
function durationUaShort(totalMinutes){
  totalMinutes = Math.max(0, Math.round(totalMinutes || 0));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0 && m > 0) return `${h} год ${m} хв`;
  if (h > 0) return `${h} год`;
  return `${m} хв`;
}

function isoDate(d){
  d = new Date(d);
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
}
function sameDay(a,b){
  return a.getFullYear()===b.getFullYear()
    && a.getMonth()===b.getMonth()
    && a.getDate()===b.getDate();
}
function isWithinSingleDay(start, end){
  return !!start && !!end && sameDay(start, end);
}
function viewToRange(view){
  const from = isoDate(view.activeStart);
  const to = isoDate(new Date(view.activeEnd.getTime() - 1));
  return { from, to };
}

export class ERPDayCalendar {
  constructor(target, hooks = {}){
    injectCalendarCssOnce(CALENDAR_CSS);

    this.el = (typeof target === "string") ? document.querySelector(target) : target;
    if (!this.el) throw new Error("ERPDayCalendar: target not found");

    this.hooks = hooks;

    this.selection = null;
    this.lastSelection = null;

    this._loginBtnText = "Логін";

    this.calendar = new FullCalendar.Calendar(this.el, {
      initialView: "timeGridWeek",
      nowIndicator: true,

      eventResizableFromStart: true,
      editable: true,
      selectable: true,

      selectMirror: true,
      unselectAuto: false,
      selectOverlap: true,

      snapDuration: "00:05:00",
      slotDuration: "00:15:00",
      slotLabelInterval: "01:00",

      allDaySlot: false,

      views: {
        dayGridMonth: {
          showNonCurrentDates: false, // дні сусідніх місяців сірі й порожні, їх дані не завантажуємо
          fixedWeekCount: false,  // без зайвого порожнього тижня внизу
          selectable: false,      // годин тут немає: день вибирається кліком (dateClick)
          navLinks: true,         // клік по числу відкриває цей день
          eventDisplay: "block",
          dayMaxEvents: true,     // що не вмістилось — під посиланням «ще N»
          moreLinkText: (n) => `ще ${n}`,
          // «2 груд.»: саме число зливалось би з годинами дня поруч
          dayCellContent: (arg) => ({
            html: `${arg.date.getDate()}<span class="day-month"> ${MONTH_SHORT.format(arg.date)}</span>`
          }),
          // незбережені та з помилкою — першими, щоб не сховались під «ще N»
          eventOrder: [(a, b) => needsAttention(b) - needsAttention(a), "start", "-duration", "title"]
        }
      },

      firstDay: 1,
      locale: "uk",

headerToolbar: {
  left: "erpRefresh,prev,next today,timeGridDay,timeGridWeek,dayGridMonth",
  center: "title",
  right: "erpZoomOut,erpZoomLabel,erpZoomIn erpLogin"
},

      buttonHints: { today: "Перейти до сьогоднішнього дня" },

      customButtons: {
        erpZoomOut: {
  text: "−",
  click: () => { try { window.bumpGridZoom?.(-1); } catch {} }
},
erpZoomLabel: {
  text: "",
  click: () => { try { window.setGridZoom?.(0); } catch {} }
},
erpZoomIn: {
  text: "+",
  click: () => { try { window.bumpGridZoom?.(+1); } catch {} }
},


        erpRefresh: {
          text: "↻ Оновити",
          click: () => { this.hooks.onRefreshClick?.({ calendar: this.calendar }); }
        },
        erpLogin: {
          text: "",
          click: () => { this.hooks.onLoginClick?.({ calendar: this.calendar }); }
        }
        
      },

      viewDidMount: () => {
        this._syncRefreshButtonDom();
        this._syncLoginButtonDom();
        
      },

      datesSet: async (arg) => {
        this._syncRefreshButtonDom();
        this._syncLoginButtonDom();
        
         // ✅ если это внутренний reflow от zoom — пропускаем только загрузку диапазона
        if (window.__skipNextRangeLoad) {
          window.__skipNextRangeLoad = false;
          return;
        }
        
        const { from, to } = viewToRange(arg.view);
        if (this.hooks.onRangeChanged) {
          await this.hooks.onRangeChanged({ from, to, view: arg.view, calendar: this.calendar });
        }
      },

      slotLaneClassNames: (arg) => {
        const d = arg.date;
        const mins = d.getHours() * 60 + d.getMinutes();
        if (mins < 8*60 || mins >= 21*60) return ["offhours-slot"];
        return [];
      },

      events: [],

      selectAllow: (sel) => isWithinSingleDay(sel.start, sel.end),

      select: (sel) => {
        this.selection = { start: sel.start, end: sel.end };
        this.lastSelection = this.selection;
      },

      unselect: () => { this.selection = null; },

      dateClick: (info) => {
        if (info.view.type === MONTH_VIEW) {
          this._selectMonthDay(this._getMonthDayRange(info.date));
          return;
        }

        const start = new Date(info.date);
        start.setSeconds(0,0);
        const end = new Date(start.getTime() + 15*60*1000);

        this.calendar.select(start, end);
        this.selection = { start, end };
        this.lastSelection = this.selection;
      },

      eventAllow: (dropInfo, draggedEvent) => {
        const s = dropInfo.start;
        const e = dropInfo.end || new Date(
          dropInfo.start.getTime() + Math.max(
            15*60*1000,
            ((draggedEvent.end?.getTime()||0) - draggedEvent.start.getTime()) || 15*60*1000
          )
        );
        return isWithinSingleDay(s, e);
      },

      eventDrop: async (info) => {
        if (!isWithinSingleDay(info.event.start, info.event.end)) { info.revert(); return; }
        try {
          await this.hooks.onEventMovedOrResized?.({ event: info.event, action:"drop", calendar: this.calendar, revert: info.revert });
        } catch {
          info.revert();
        }
      },

      eventResize: async (info) => {
        if (!isWithinSingleDay(info.event.start, info.event.end)) { info.revert(); return; }
        try {
          await this.hooks.onEventMovedOrResized?.({ event: info.event, action:"resize", calendar: this.calendar, revert: info.revert });
        } catch {
          info.revert();
        }
      },

      eventDidMount: (info) => {
        // dblclick edit
        info.el.addEventListener("dblclick", (e) => {
          e.preventDefault();
          const id = info.event.id;
          requestAnimationFrame(() => {
            const fresh = this.calendar.getEventById(id);
            if (!fresh) return;
            this.hooks.onEditRequested?.({ event: fresh, calendar: this.calendar });
          });
        });

        this.hooks.onEventDidMount?.(info);
      },

      eventContent: (arg) => {
        const ev = arg.event;
        if (ev.extendedProps?.__skd_marker || ev.display === "background") return true;

        const start = ev.start;
        const end = ev.end || ev.start;

        const t1 = fmtTime(start);
        const t2 = fmtTime(end);
        const dur = durationUaShort(minutesDiff(start, end));

        const timeLine = `${t1}–${t2} (${dur})`;
        const title = ev.title;

        if (arg.view.type === MONTH_VIEW) {
          // тривалість, а не час початку: з рядків складається сума дня; точний час — у підказці
          const shortDur = dur.replace(" год", "г").replace(" хв", "хв");
          const ep = ev.extendedProps || {};
          const hint = [timeLine, [ep.objCode, ep.kzajCode, ep.description].filter(Boolean).join(" ")].join("\n");
          return {
            html: `
              <div class="fc-event-main-frame" title="${escapeAttr(hint)}">
                <span class="fc-event-time">${shortDur}</span>
                <span class="fc-event-title">${title}</span>
              </div>
            `
          };
        }

        return {
          html: `
            <div class="fc-event-main-frame">
              <div class="fc-event-time">${timeLine}</div>
              <div class="fc-event-title-container">
                <div class="fc-event-title">${title}</div>
              </div>
            </div>
          `
        };
      },

      eventWillUnmount: (info) => {
        this.hooks.onEventWillUnmount?.(info);
      },

      // IMPORTANT: no default click behaviour here
      eventClick: (info) => { info.jsEvent.preventDefault(); }
    });

    this.calendar.render();
    this._syncRefreshButtonDom();
    this._syncLoginButtonDom();

    // unselect only on real drag start
    this._dragUnselect = null;

    const isHitSlot = (target) => !!(
      target.closest(".fc-timegrid-slot") ||
      target.closest(".fc-timegrid-slot-lane") ||
      target.closest(".fc-timegrid-col")
    );

    this.el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      if (!isHitSlot(e.target)) return;
      this._dragUnselect = { x: e.clientX, y: e.clientY, fired: false };
    }, true);

    this.el.addEventListener("pointermove", (e) => {
      if (!this._dragUnselect || this._dragUnselect.fired) return;

      const dx = Math.abs(e.clientX - this._dragUnselect.x);
      const dy = Math.abs(e.clientY - this._dragUnselect.y);

      if (dx + dy >= 6) {
        this._dragUnselect.fired = true;
        if (this.selection) {
          this.selection = null;
          this.calendar.unselect();
          this._hideCtx();
        }
      }
    }, true);

    window.addEventListener("pointerup", () => { this._dragUnselect = null; }, true);
    window.addEventListener("pointercancel", () => { this._dragUnselect = null; }, true);

    // context menu logic inside calendar
    this.ctx = hooks.ctx || null;

    // ✅ Global PKM intercept: do not focus/select event, always show our ctx menu
    this.el.addEventListener("pointerdown", (e) => {
      if (e.button !== 2) return;
      if (e.target.closest(".ev-filter")) return; // у полі фільтра — звичайне меню браузера
      // if right-click is inside calendar -> prevent any browser/FC behaviour early
      const inside = !!e.target.closest("#calendar, .fc");
      if (!inside) return;

      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();

      // also blur event element to avoid grey highlight in some browsers
      const evEl = e.target.closest(".fc-event");
      if (evEl && typeof evEl.blur === "function") evEl.blur();
    }, true);

    if (this.ctx?.el && this.ctx?.hintEl && this.ctx?.btnCreate && this.ctx?.btnClear){
      this.el.addEventListener("contextmenu", (e) => {
        const insideCalendar = !!e.target.closest("#calendar, .fc");
        if (!insideCalendar) return;
        if (e.target.closest(".ev-filter")) return;

        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();

        if (e.target.closest(".fc-day-disabled")) return; // день іншого місяця
        this._pickMonthDayUnderCursor(e.target);
        this._showCtx(e.clientX, e.clientY);
      }, true); // CAPTURE is важен

      document.addEventListener("mousedown", (e) => {
        if (this.ctx.el.style.display === "block" && !this.ctx.el.contains(e.target)) this._hideCtx();
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") this._hideCtx();
      });

      this.ctx.btnClear.onclick = () => {
        this.selection = null;
        this.calendar.unselect();
        this._hideCtx();
      };

      this.ctx.btnCreate.onclick = () => {
        const sel = this.selection || this.lastSelection || this._getDefaultCreateSelection();
        if (!sel) return;
        if (!isWithinSingleDay(sel.start, sel.end)) return;

        this._hideCtx();
        this.hooks.onCreateRequested?.({ start: sel.start, end: sel.end, calendar: this.calendar });
      };
    }
  } // constructor end

  // Місяць: пропонуємо час одразу після останнього запису дня, а якщо день порожній — з 09:00
  _getMonthDayRange(date){
    const quarter = 15 * 60 * 1000;
    const morning = new Date(date);
    morning.setHours(9, 0, 0, 0);

    let start = morning;
    this.calendar.getEvents().forEach(ev => {
      if (ev.extendedProps?.__skd_marker || !ev.end) return;
      if (sameDay(ev.start, morning) && ev.end > start) start = ev.end;
    });

    let end = new Date(start.getTime() + quarter);
    if (!isWithinSingleDay(start, end)) {
      start = morning;
      end = new Date(start.getTime() + quarter);
    }
    return { start, end };
  }

  // Правий клік у місяці: «Додати запис» має стосуватись дня під курсором
  _pickMonthDayUnderCursor(target){
    const cell = target.closest(".fc-daygrid-day[data-date]");
    if (!cell) return;

    const range = this._getMonthDayRange(new Date(cell.dataset.date + "T00:00:00"));
    if (target.closest(".fc-event")) {
      // select() зняв би підсвітку запису, а з нею і пункт «Видалити запис»
      this.selection = this.lastSelection = range;
    } else {
      this._selectMonthDay(range);
    }
  }

  // Місяць підсвічує лише цілі дні, а для нового запису потрібен час — тримаємо його окремо
  _selectMonthDay(range){
    this.calendar.select(isoDate(range.start));
    this.selection = this.lastSelection = range;
  }

  _getDefaultCreateSelection(){
    const base = new Date(this.calendar.getDate());
    const now = new Date();

    base.setHours(now.getHours(), now.getMinutes(), 0, 0);

    const snap = 5;
    const mins = base.getMinutes();
    base.setMinutes(Math.floor(mins / snap) * snap, 0, 0);

    const start = new Date(base);
    const end = new Date(start.getTime() + 15 * 60 * 1000);
    return { start, end };
  }

  _syncRefreshButtonDom(){
    const btn = this.el.querySelector(".fc-erpRefresh-button");
    if (!btn) return;

    btn.textContent = "";
    btn.innerHTML = `
      <span class="erp-refresh-label">
        <span class="erp-refresh-ico">↻</span>
        <span class="erp-refresh-text">Оновити</span>
      </span>
    `;
  }

  _syncLoginButtonDom(){
    const btn = this.el.querySelector(".fc-erpLogin-button");
    if (!btn) return;

    const t = String(this._loginBtnText || "Логін").trim();
    const isLoggedIn = /^Вітаємо\s+/i.test(t);
    btn.classList.toggle("is-logged-out", !isLoggedIn);

    let label = btn.querySelector(".erp-login-label");
    if (!label){
      btn.textContent = "";
      label = document.createElement("span");
      label.className = "erp-login-label";
      btn.appendChild(label);
    } else {
      label.textContent = "";
      label.innerHTML = "";
    }

    if (!isLoggedIn){
      label.textContent = t;
      btn.title = t;
      return;
    }

    const m = t.match(/^\s*Вітаємо\s+(.+?)(?:\s*\[\s*Вийти\s*\]\s*)?$/i);
    const user = (m && m[1]) ? m[1].trim() : "";
    btn.title = user; // на вузькому вікні імені не видно — показуємо в підказці

    const hello = document.createElement("span");
    hello.className = "erp-login-hello";
    hello.textContent = "Вітаємо ";

    const uname = document.createElement("span");
    uname.className = "erp-login-user";
    uname.textContent = user || "";

    const sep = document.createElement("span");
    sep.className = "erp-login-sep";

    const logout = document.createElement("span");
    logout.className = "erp-login-logout";
    logout.textContent = "Вийти";

    label.appendChild(hello);
    label.appendChild(uname);
    label.appendChild(sep);
    label.appendChild(logout);
  }

  _showCtx(x, y){
    if (!this.ctx) return;
    const { el, hintEl, btnCreate } = this.ctx;

    const sel = this.selection || this.lastSelection || this._getDefaultCreateSelection();
    const day = this.calendar.view.type === MONTH_VIEW
      ? `${pad2(sel.start.getDate())}.${pad2(sel.start.getMonth() + 1)}  ` : "";
    hintEl.textContent = `${day}${fmtTime(sel.start)}–${fmtTime(sel.end)}`;

    btnCreate.disabled = false;
    btnCreate.style.opacity = "1";

    const margin = 8;
    el.style.display = "block";
    const rect = el.getBoundingClientRect();

    let left = x, top = y;
    if (left + rect.width > window.innerWidth - margin) left = window.innerWidth - rect.width - margin;
    if (top + rect.height > window.innerHeight - margin) top = window.innerHeight - rect.height - margin;

    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  _hideCtx(){
    if (!this.ctx) return;
    this.ctx.el.style.display = "none";
  }

  getCalendar(){ return this.calendar; }

  setLoginButtonText(text){
    this._loginBtnText = String(text ?? "Логін");
    this._syncLoginButtonDom();
  }

  setEvents(events){
    this.calendar.batchRendering(() => {
      this.calendar.getEvents().forEach(e => e.remove());
      (events || []).forEach(e => this.calendar.addEvent(e));
    });
  }

  unselect(){
    this.selection = null;
    this.calendar.unselect();
    this._hideCtx();
  }
}
