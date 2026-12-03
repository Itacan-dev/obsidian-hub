"use strict";

const { Menu } = require("obsidian");
const { ownMenuColors } = require("./color-system");
const { setHubIcon } = require("./icons");
const { setHubTooltip } = require("./tooltips");
const { bindMenuToggle } = require("./menu-toggle");
const { disclosureIcons } = require("./disclosure");

function createIconAction(host, label, icon, action) {
    const button = host.createEl("button", { cls: "hub-button-plain hub-icon-action hub-control-icon",
        attr: { type: "button", "aria-label": label } });
    setHubIcon(button.createSpan({ cls: "hub-icon-action-glyph", attr: { "aria-hidden": "true" } }), icon);
    setHubTooltip(button, label);
    if (action) button.addEventListener("click", action);
    return button;
}

function createDashboardSegments(host, { label, options, selected, choose }) {
    const group = host.createDiv({ cls: "hub-dashboard-segments", attr: { role: "group", "aria-label": label } });
    const buttons = new Map();
    for (const [id, title] of options) {
        const button = group.createEl("button", { text: title, attr: { type: "button" } });
        button.addEventListener("click", () => { if (button.getAttribute("aria-pressed") !== "true") choose(id); });
        buttons.set(id, button);
    }
    const select = value => {
        for (const [id, button] of buttons) button.setAttribute("aria-pressed", String(id === value));
    };
    group.addEventListener("keydown", event => {
        const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
        if (!keys.includes(event.key)) return;
        const controls = [...buttons.values()];
        const index = controls.indexOf(event.target);
        if (index < 0) return;
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? controls.length - 1 :
            (index + (event.key === "ArrowRight" ? 1 : -1) + controls.length) % controls.length;
        controls[next].focus({ preventScroll: true });
        controls[next].click();
    });
    select(selected);
    return { group, select, setLabel: (id, title) => { buttons.get(id).textContent = title; } };
}

const projectStatuses = [["active", "Active"], ["future", "Future"], ["shelved", "Shelved"]];

function projectStatusLabels(projects) {
    return projectStatuses.map(([status, label]) =>
        label + " (" + projects.filter(project => !project.deleted && project.status === status).length + ")");
}

function bindChoiceMenu(trigger, { options, selected, choose, label }) {
    let menu;
    const stopToggle = bindMenuToggle(trigger, { isOpen: () => !!menu, close: () => menu?.hide() });
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", "false");
    if (label) disclosureIcons(trigger);
    function open() {
        if (menu) { menu.hide(); return; }
        const active = menu = ownMenuColors(new Menu());
        for (const [id, title] of options) {
            active.addItem(item => item.setTitle(title).setChecked(id === selected()).onClick(() => {
                choose(id);
                if (label) label.textContent = title;
            }));
        }
        active.onHide(() => {
            if (menu !== active) return;
            menu = null;
            trigger.setAttribute("aria-expanded", "false");
            const focused = trigger.ownerDocument.activeElement;
            if (trigger.isConnected && trigger.getClientRects().length && !trigger.closest("[inert]") && (focused === trigger.ownerDocument.body || active.dom?.contains(focused))) {
                trigger.focus({ preventScroll: true });
            }
        });
        trigger.setAttribute("aria-expanded", "true");
        const bounds = trigger.getBoundingClientRect();
        active.showAtPosition({ x: bounds.left, y: bounds.bottom });
    }
    trigger.addEventListener("click", open);
    return () => {
        trigger.removeEventListener("click", open);
        stopToggle();
        menu?.hide();
    };
}

module.exports = { createIconAction, createDashboardSegments, bindChoiceMenu, projectStatusLabels };
