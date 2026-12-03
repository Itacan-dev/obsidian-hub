"use strict";

const { calendarRange, shiftDay } = require("../domain/task-views");
const { localISODate, parseLocalISODate, formatDate, formatDateRange, formatWeekday } = require("../domain/dates");
const { createDashboardSegments, createIconAction } = require("./controls");
const { setHubTooltip } = require("./tooltips");
const { createCalendarEventReader, renderCalendarEvent } = require("./calendar-events");

const modes = [["agenda", "Agenda"], ["week", "Week"], ["month", "Month"]];
const dateLabel = date => formatWeekday(date) + ", " + formatDate(date, "full");
const weekStart = date => calendarRange(date, "week")[0];

function mountDashboardCalendar({ plugin, panel, header, signal, onTodayCount, now = () => new Date() }) {
    const win = panel.ownerDocument.defaultView;
    const events = createCalendarEventReader(plugin.app, win);
    let mode = "agenda", anchor = now(), today = localISODate(anchor);
    let generation = 0, agenda, animationFrame, timer, started = false, summaryRevision = 0;
    const controls = createDashboardSegments(header, { label: "Calendar view", options: modes, selected: mode,
        choose(value) {
            if (mode === "agenda" && agenda?.ready) updateVisibleDay();
            mode = value;
            controls.select(mode);
            render();
        } });
    const host = panel.createDiv({ cls: "hub-dashboard-calendar" });
    const period = host.createDiv({ cls: "hub-calendar-period" });
    const previous = createIconAction(period, "Previous week", "chevron-left", () => move(-1));
    const heading = period.createEl("h3");
    const next = createIconAction(period, "Next week", "chevron-right", () => move(1));
    const status = host.createDiv({ cls: "home-calendar-warning", attr: { role: "status", hidden: "" } });
    const scroll = host.createDiv({ cls: "home-calendar-scroll hub-scrollbar", attr: {
        tabindex: "0", role: "region", "aria-label": "Calendar events"
    } });
    const content = scroll.createDiv({ cls: "hub-calendar-content" });
    const footer = host.createEl("footer", { cls: "hub-calendar-footer" });
    const back = footer.createEl("button", { text: "Back to today", cls: "hub-panel-action", attr: { type: "button" } });

    function labelStatus(messages) {
        status.textContent = [...new Set(messages.filter(Boolean))].join(" ");
        status.hidden = !status.textContent;
    }

    function syncChrome() {
        const isAgenda = mode === "agenda", isWeek = mode === "week";
        const start = weekStart(anchor), current = now();
        heading.textContent = isAgenda ? dateLabel(anchor) : isWeek ?
            formatDateRange(start, shiftDay(start, 6), true, current) : formatDate(anchor, "month");
        for (const [button, direction] of [[previous, "Previous"], [next, "Next"]]) {
            const label = direction + " " + mode;
            button.hidden = isAgenda;
            button.setAttribute("aria-label", label);
            setHubTooltip(button, label);
        }
        const away = isAgenda ? localISODate(anchor) !== today :
            isWeek ? localISODate(start) !== localISODate(weekStart(current)) :
                anchor.getMonth() !== current.getMonth() || anchor.getFullYear() !== current.getFullYear();
        if (!away && win.document.activeElement === back) scroll.focus({ preventScroll: true });
        back.style.visibility = away ? "" : "hidden";
    }

    const loadWeek = start => events.readWeek(start, shiftDay(start, 6));

    function paintEvents(parent, events) {
        for (const event of events) renderCalendarEvent(parent, event);
        if (!events.length) parent.createDiv({ cls: "home-calendar-day-empty", text: "No events" });
    }

    function daySection(date, events) {
        const section = panel.ownerDocument.createElement("section");
        const key = localISODate(date);
        section.className = "hub-calendar-event-day home-calendar-day";
        section.dataset.calendarDate = key;
        section.classList.toggle("is-today", key === today);
        section.createEl("h4", { cls: "home-calendar-day-heading", text: dateLabel(date) });
        paintEvents(section, events);
        return section;
    }

    function visibleDay() {
        const children = content.children, edge = scroll.getBoundingClientRect().top;
        let start = 0, end = children.length;
        while (start < end) {
            const index = (start + end) >>> 1;
            if (children[index].getBoundingClientRect().bottom <= edge + 1) start = index + 1;
            else end = index;
        }
        return children[start] ?? children[children.length - 1];
    }

    function updateVisibleDay() {
        const day = visibleDay();
        if (!day) return;
        anchor = parseLocalISODate(day.dataset.calendarDate);
        syncChrome();
    }

    function offsetInScroll(element) {
        return (element.getBoundingClientRect().top - scroll.getBoundingClientRect().top) / (scroll.currentCSSZoom || 1);
    }

    function alignDay(day) {
        scroll.scrollTop += offsetInScroll(day);
    }

    async function appendAgenda(start, direction, current) {
        if (current.pending.has(direction)) return;
        current.pending.add(direction);
        const result = await loadWeek(start);
        if (current !== agenda || signal.aborted) return;
        const preserve = direction < 0 ? visibleDay() : null;
        const offset = preserve ? offsetInScroll(preserve) : 0;
        const block = panel.ownerDocument.createDocumentFragment();
        for (const date of calendarRange(start, "week")) {
            block.append(daySection(date, result.days.get(localISODate(date)) ?? []));
        }
        if (direction < 0) {
            content.prepend(block);
            current.first = start;
        } else {
            content.append(block);
            current.last = start;
        }
        current.pending.delete(direction);
        if (preserve) scroll.scrollTop += offsetInScroll(preserve) - offset;
        labelStatus(result.warnings);
    }

    async function renderAgenda(position) {
        const week = weekStart(position);
        const current = agenda = { first: week, last: week, pending: new Set(), ready: false };
        labelStatus(["Loading calendar events?"]);
        await appendAgenda(week, 0, current);
        if (current !== agenda || signal.aborted) return;
        // A trailing week makes the selected day alignable even near the end of a week.
        const positionDay = content.querySelector(`[data-calendar-date="${localISODate(position)}"]`);
        alignDay(positionDay);
        await appendAgenda(shiftDay(week, 7), 1, current);
        if (current !== agenda || signal.aborted) return;
        alignDay(positionDay);
        current.ready = true;
        updateVisibleDay();
    }

    function renderMonth(days, events) {
        const grid = content.createDiv({ cls: "hub-calendar-month-grid" });
        for (const label of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]) {
            grid.createSpan({ cls: "hub-calendar-weekday", text: label });
        }
        const buttons = new Map();
        const details = panel.ownerDocument.createElement("section");
        details.className = "hub-calendar-month-events";
        function select(date, reveal = false) {
            anchor = date;
            const key = localISODate(date);
            for (const [id, button] of buttons) button.setAttribute("aria-pressed", String(id === key));
            details.replaceChildren(daySection(date, events.get(key) ?? []));
            if (reveal && details.getBoundingClientRect().bottom > scroll.getBoundingClientRect().bottom) alignDay(details);
        }
        for (const date of days) {
            const key = localISODate(date), list = events.get(key) ?? [];
            const button = grid.createEl("button", { cls: "hub-calendar-month-day hub-button-plain", attr: {
                type: "button", "data-calendar-date": key,
                "aria-label": dateLabel(date) + ", " + list.length + (list.length === 1 ? " event" : " events")
            } });
            button.classList.toggle("is-other-month", date.getMonth() !== anchor.getMonth());
            button.classList.toggle("is-today", key === today);
            button.createSpan({ text: String(date.getDate()) });
            if (list.length) {
                button.createSpan({ cls: "hub-calendar-event-count", text: String(list.length), attr: { "aria-hidden": "true" } });
                button.createSpan({ cls: "hub-calendar-month-summary", text: list.map(event => event.title).join(" ? "),
                    attr: { "aria-hidden": "true" } });
            }
            button.addEventListener("click", () => {
                if (date.getMonth() !== anchor.getMonth()) { anchor = date; render(); }
                else select(date, true);
            });
            buttons.set(key, button);
        }
        content.append(details);
        select(anchor);
    }

    async function renderPeriod(view, position, revision) {
        const days = calendarRange(position, view);
        labelStatus(["Loading calendar events?"]);
        const results = await Promise.all(days.filter((_, index) => index % 7 === 0).map(loadWeek));
        if (revision !== generation || signal.aborted) return;
        const events = new Map(results.flatMap(result => [...result.days]));
        labelStatus(results.flatMap(result => result.warnings));
        if (view === "week") {
            for (const date of days) content.append(daySection(date, events.get(localISODate(date)) ?? []));
        } else renderMonth(days, events);
    }

    function render() {
        if (!started) return;
        const revision = ++generation;
        agenda = null;
        syncChrome();
        content.replaceChildren();
        content.className = "hub-calendar-content is-" + mode;
        scroll.scrollTop = 0;
        if (mode === "agenda") void renderAgenda(anchor);
        else void renderPeriod(mode, anchor, revision);
    }

    function move(direction) {
        anchor = mode === "week" ? shiftDay(anchor, 7 * direction) :
            new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1);
        render();
    }

    scroll.addEventListener("scroll", () => {
        if (animationFrame || !agenda?.ready) return;
        animationFrame = win.requestAnimationFrame(() => {
            animationFrame = 0;
            const current = agenda;
            if (!current?.ready || panel.classList.contains("hub-panel-moving") || panel.inert) return;
            updateVisibleDay();
            if (scroll.scrollTop < 45) void appendAgenda(shiftDay(current.first, -7), -1, current);
            if (content.lastElementChild.getBoundingClientRect().bottom < scroll.getBoundingClientRect().bottom + 75) {
                void appendAgenda(shiftDay(current.last, 7), 1, current);
            }
        });
    }, { passive: true, signal });
    back.addEventListener("click", () => {
        anchor = now();
        if (agenda?.ready) {
            const day = content.querySelector(`[data-calendar-date="${today}"]`);
            if (day) { alignDay(day); syncChrome(); return; }
        }
        render();
    }, { signal });

    async function updateToday() {
        const current = now(), key = localISODate(current), revision = ++summaryRevision;
        if (today !== key) {
            today = key;
            for (const node of content.querySelectorAll("[data-calendar-date]")) {
                node.classList.toggle("is-today", node.dataset.calendarDate === today);
            }
            syncChrome();
        }
        const result = await loadWeek(weekStart(current));
        if (signal.aborted || revision !== summaryRevision) return;
        onTodayCount?.((result.days.get(key) ?? []).filter(event =>
            event.allDay || (event.end ?? event.start).valueOf() >= current.valueOf()).length);
    }

    const resize = new win.ResizeObserver(() => {
        const height = scroll.clientHeight;
        if (height) scroll.style.setProperty("--hub-calendar-scroll-height", height + "px");
    });
    resize.observe(scroll);
    signal.addEventListener("abort", () => {
        resize.disconnect();
        events.dispose();
        win.clearInterval(timer);
        win.cancelAnimationFrame(animationFrame);
        host.remove();
    }, { once: true });
    return {
        center: controls.group, scroll,
        start() {
            started = true;
            render();
            void updateToday();
            timer = win.setInterval(updateToday, 60000);
        }
    };
}

module.exports = { mountDashboardCalendar };
