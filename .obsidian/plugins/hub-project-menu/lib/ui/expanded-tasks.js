"use strict";

const { Component } = require("obsidian");
const { createTaskUi } = require("./tasks");
const { taskCard, empty } = require("./task-view-primitives");
const { locationBreadcrumb } = require("../domain/native-task-location");
const { taskKey } = require("../domain/oath-workspace");
const { workspaceRef } = require("../services/native-task-locations");

const controls = "button, input, select, [tabindex='0']";
function mountExpandedTasks({ plugin, panel, compactBody, signal, grouping, groupButton, workspace = null,
    readItems, availability, reader, onEdit, onDisclosure }) {
    const app = plugin.app, doc = panel.ownerDocument;
    const component = new Component();
    component.load();
    const locationScope = workspace ? workspaceRef(workspace) : null;
    const host = panel.createDiv({ cls: "hub-expanded-task-view", attr: { hidden: "" } });
    const status = host.createDiv({ cls: "hub-expanded-task-status", attr: { role: "status" } });
    const content = host.createDiv({ cls: "hub-expanded-task-content" });
    const pending = new Set();
    let active = false, disposed = false, scrollTop = 0;
    const ui = createTaskUi({ app, component, body: content, onEdit, oath: plugin.oath, plan: plugin.globalPlan,
        planRelevance: plugin.planRelevance,
        inlineOath: true, mutate: reader?.actions?.mutate, editTask: reader?.actions?.editTask,
        phaseLabel: task => plugin.planning?.phaseFor(task)?.name });

    function render() {
        if (!active || disposed || !ui.beginRender(render)) return;
        const focused = doc.activeElement;
        const focusedRow = content.contains(focused) && focused.closest("[data-task-id]");
        const disclosure = content.contains(focused) ? focused.dataset.taskDisclosure : null;
        const focusedIndex = focusedRow ? [...focusedRow.querySelectorAll(controls)].indexOf(focused) : -1;
        scrollTop = content.querySelector(".hub-expanded-task-list")?.scrollTop ?? scrollTop;
        const readState = availability();
        status.textContent = readState === "current" ? "" : readState === "loading" ? "Loading tasks…" : "Some tasks may be unavailable.";
        status.hidden = !status.textContent;
        const items = readItems(), owners = new Map(items.map(item => [taskKey(item.task), item.owner.name ?? item.owner.label]));
        const tasks = items.map(item => workspace && readState !== "current" ? { ...item.task, nativeReadOnly: true } : item.task);
        content.empty();
        const context = {
            ui, pending, locationScope, now: new Date(),
            render, apply: onEdit, toggleTask: (task, done) => reader.toggle(task, done),
            locationLabel: task => locationBreadcrumb(task, locationScope)?.label ?? owners.get(taskKey(task)) ?? "",
            phaseLabel: task => plugin.planning?.phaseFor(task)?.name
        };
        const list = content.createDiv({ cls: "hub-expanded-task-list hub-scrollbar" });
        ui.renderPanelTasks(list, items.map((item, index) => ({ ...item, task: tasks[index] })), grouping,
            (target, item, inPlanSection) => taskCard(target, item.task, context, false, { inPlanSection }), onDisclosure);
        if (!tasks.length && readState === "current") empty(list, "No tasks.");
        list.scrollTop = scrollTop;
        if (focusedRow) {
            const replacement = [...content.querySelectorAll("[data-task-key]")].find(row => row.dataset.taskKey === focusedRow.dataset.taskKey);
            (replacement?.querySelectorAll(controls)[focusedIndex] ?? groupButton).focus({ preventScroll: true });
        } else if (disclosure) list.querySelector(`[data-task-disclosure="${disclosure}"]`)?.focus({ preventScroll: true });
    }
    function setExpanded(value) {
        if (disposed || active === value) return;
        active = value;
        compactBody.hidden = active;
        host.hidden = !active;
        if (active) render();
    }
    signal.addEventListener("abort", () => {
        disposed = true; compactBody.hidden = false; component.unload(); host.remove();
    }, { once: true });
    return { render, setExpanded, host };
}

module.exports = { mountExpandedTasks };
