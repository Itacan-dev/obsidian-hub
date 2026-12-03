"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createTaskFocus } = require("../domain/task-views");
const { createOathTaskSection } = require("../ui/oath-tasks");

const task = (id, authorityId = "authority", completed = false) => ({ id, completed, nativeReference: { authorityId, taskId: id } });

test("task markers use explicit Plan membership and maintain stable order within each rank", () => {
    const unrelated = task("unrelated");
    const planned = task("planned");
    const sworn = task("sworn");
    const foreign = task("planned", "another-authority");
    const completed = task("completed", "authority", true);
    const focus = createTaskFocus({ content: { entries: [
        { kind: "workspace", reference: { type: "project", id: "one" } },
        ...[planned, sworn, completed].map(item => ({ kind: "task", reference: item.nativeReference }))
    ] } }, { tasks: [sworn.nativeReference] });
    const source = [unrelated, foreign, planned, sworn, completed];
    assert.deepEqual(focus.order(source), [sworn, planned, unrelated, foreign, completed]);
    assert.deepEqual(source.map(focus.label), ["", "", "In Plan", "Oath · In Plan", ""]);
    assert.deepEqual(focus.order(source.map(task => ({ task }))).map(item => item.task), [sworn, planned, unrelated, foreign, completed]);
});

test("a compact task panel cannot pull pinned Oath tasks from outside its scope", () => {
    const ordinary = [task("active")];
    const oath = {
        active: true, current: { workspace: { type: "project", id: "future" } },
        onChange: () => () => {},
        work: [{ task: task("future") }]
    };
    const section = createOathTaskSection(oath, {}, { register() {} });
    const result = section.partition(ordinary, undefined, owner => owner.id === "active");
    assert.deepEqual(result, { ordinary, pinned: [], missing: [] });
});

test("dashboard grouping preserves suggested order and keeps deferred and completed tasks outside due groups", () => {
    const { groupPanelTasks, taskGroups } = require("../domain/task-planning");
    const now = new Date(2026, 10, 27, 12);
    const native = (id, name, dates = {}) => ({
        task: { ...dates, id, nativeReference: { authorityId: "authority", taskId: id, owner: { type: "project", id: name } } },
        owner: { name }
    });
    const items = [
        native("later-2", "Zeta", { dueDate: "2026-12-03" }),
        native("undated", "Alpha", { fromDate: "2026-11-25" }),
        native("overdue", "Zeta", { dueDate: "2026-11-27", dueTime: "10:00" }),
        native("later-1", "Alpha", { dueDate: "2026-11-29" }),
        native("today", "Alpha", { dueDate: "2026-11-27" }),
        native("tomorrow", "Zeta", { dueDate: "2026-11-28" }),
        native("deferred", "Alpha", { fromDate: "2026-11-28", dueDate: "2026-12-03" }),
        native("finished", "Zeta", { completed: true, dueDate: "2026-11-26" })
    ];
    const groups = taskGroups(items, now);
    const ids = items => items.map(({ task }) => task.id);
    const project = groups => groups.map(({ label, items }) => [label, ids(items)]);
    assert.deepEqual(project(groupPanelTasks(groups.active, "due", now)), [
        ["Overdue", ["overdue"]], ["Today", ["today"]], ["Tomorrow", ["tomorrow"]],
        ["Later", ["later-1", "later-2"]], ["No due date", ["undated"]]
    ]);
    assert.deepEqual(project(groupPanelTasks(groups.active, "workspace", now)), [
        ["Alpha", ["today", "later-1", "undated"]], ["Zeta", ["overdue", "tomorrow", "later-2"]]
    ]);
    assert.deepEqual(groupPanelTasks(groups.active, "none", now), [{ items: groups.active }]);
    assert.deepEqual(ids(groups.future), ["deferred"]);
    assert.deepEqual(ids(groups.completed), ["finished"]);
});
