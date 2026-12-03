const today = dv.date("today");
const todayISO = today.toISODate();
// One local-time selection keeps the cover and greeting in sync.
const homePeriod = window.hubGetHomeTimePeriod();


// ---------- DATA ----------

const resourceTypes =
    window.hubGetResourceTypes?.() ?? [];

let projectTasks = [];
let resourceTasks = [];
let recentItems = [];
let progressReports = [];
let completedTaskHistory = [];

function folderPath(path) {
    const index = path.lastIndexOf("/");
    return index === -1
        ? ""
        : path.slice(0, index);
}

let projectCategories = [];
let projectCategoriesById =
    new Map();


function refreshProjectCategories() {

    projectCategories =
        window.hubGetProjectCategories?.()
        ?? [];

    projectCategoriesById =
        new Map(
            projectCategories.map(
                category => [
                    category.id,
                    category
                ]
            )
        );
}


function projectCategory(reference) {

    if (!reference) return null;

    /*
     * Normal new format:
     * project stores category ID.
     */
    const byId =
        projectCategoriesById.get(
            String(reference)
        );

    if (byId) {
        return byId;
    }


    /*
     * Transitional support for projects
     * created while category names were
     * stored directly.
     *
     * This uses the registry itself,
     * not hard-coded legacy categories.
     */
    return projectCategories.find(
        category =>
            category.name ===
            String(reference)
    ) ?? null;
}


refreshProjectCategories();



function homeProjectRecords() {
    if (window.hubGetHomeProjects) return window.hubGetHomeProjects().map(project => ({
        ...project, sourcePath: project.path, sourceRoot: project.root, deleted: false
    }));
    return dv.pages('"Projects"').where(p => p.type === "project").array().map(p => ({
        sourcePath: p.file.path, sourceRoot: folderPath(p.file.path),
        path: p.file.path, root: folderPath(p.file.path), projectId: p.projectId,
        name: p.file.name, status: p.status, categoryId: p.category, deleted: false
    }));
}
const projects = homeProjectRecords();


const savedProjectCardOrder =
    window.hubGetProjectCardOrder?.()
    ?? {};

let projectCardOrder =
    Object.fromEntries(
        [
            "active",
            "future",
            "shelved"
        ].map(status => [
            status,
            Array.isArray(
                savedProjectCardOrder[status]
            )
                ? [
                    ...savedProjectCardOrder[
                        status
                    ]
                ]
                : []
        ])
    );

let projectCardOrderSaveQueue =
    Promise.resolve();

// ---------- HELPERS ----------

const {
    el,
    historyHeading,
    makeActionableRow,
    historyKind,
    historyDate,
    formatDate,
    formatTime,
    formatDateTime,
    formatWeekday,
    createFrame,
    placeHeatmapNavigation,
    createProgressHeatmap,
    progressColors,
    progressColor,
    ownColorRoot,
    lastFileTooltip,
    lastNavigationInfo,
    workspaceButton,
    presetsButton,
    markDashboardRow,
    navButton
} = window.hubCreateDashboardUi({
    navClass: "home-nav-button"
});

async function openHomeInNewTab() {

    if (
        window.hubOpenHome
    ) {

        await window.hubOpenHome(
            root
        );

        return;
    }

    const file =
        app.vault
            .getAbstractFileByPath(
                "Home.md"
            );


    if (file) {

        await app.workspace
            .getLeaf("tab")
            .openFile(
                file
            );
    }
}



function heading(
    parent,
    cls,
    title,
    icon = null
) {
    const heading = parent.createDiv({
        cls
    });

    if (icon) {
        const iconEl = heading.createSpan({
            cls: "home-heading-icon",
            attr: { "aria-hidden": "true" }
        });

        window.hubSetIcon?.(iconEl, icon);
    }

    heading.createEl("h2", {
        cls: "hub-panel-heading-label",
        text: title
    });

    return heading;
}


function panel(parent, cls) {
    const box = parent.createDiv({ cls: "home-panel " + cls });
    box.createDiv({ cls: "home-panel-title" });
    return box;
}

async function getSectionItems(path, heading) {
    const file = app.vault.getAbstractFileByPath(path);
    if (!file) return [];

    const content = await app.vault.read(file);
    const lines = content.split("\n");

    const headingIndex = lines.findIndex(
        line => line.trim().toLowerCase() === `## ${heading}`.toLowerCase()
    );

    if (headingIndex === -1) return [];

    const items = [];

    for (let i = headingIndex + 1; i < lines.length; i++) {
        const line = lines[i].trim();

        // Stop at next H2
        if (line.startsWith("## ")) break;

        // Numbered list: 1. Something
        const numbered = line.match(/^\d+\.\s+(.+)/);
        if (numbered && numbered[1].trim()) {
            items.push(numbered[1].trim());
            continue;
        }

        // Bullet list: - Something
        const bullet = line.match(/^[-*]\s+(.+)/);
        if (bullet && bullet[1].trim()) {
            items.push(bullet[1].trim());
        }
    }

    return items;
}









async function openFileFromHome(path) {

    const file =
        app.vault
            .getAbstractFileByPath(
                path
            );


    if (!file) {
        return false;
    }


    if (window.hubOpenFile) {

        await window.hubOpenFile(
            path,
            root
        );

        return true;
    }


    await app.workspace
        .getLeaf(false)
        .openFile(file);


    return true;
}

// ---------- ROOT ----------

const frame = createFrame(dv.container, dv.component, "home-dashboard hub-button-scope",
    { app, sourcePath: dv.current?.()?.file?.path === "Home.md" ? "Home.md" : null });
const root = frame.root;
window.hubWatchTooltips?.(root, dv.component);
// ---------- COVER ----------

const coverPath = window.hubGetHomeCover(homePeriod.name).path;

const coverFile = app.vault.getAbstractFileByPath(coverPath);

if (coverFile) {
    const cover = root.createDiv({
        cls: "home-cover"
    });

    const image = cover.createEl("img", {
        cls: "home-cover-image"
    });

    image.src = app.vault.getResourcePath(coverFile);
    image.alt = "";
    window.hubMountHomeCover?.(cover, image, dv.component, homePeriod.name);
}


// ---------- NAVIGATION ----------

const nav = root.createDiv({
    cls: "home-nav"
});

markDashboardRow(
    nav,
    1
);

navButton(
    nav,
    "Home",
    async () => {

        if (
            window.hubOpenHome
        ) {

            await window.hubOpenHome(
                root
            );

            return;
        }

        root.scrollIntoView({
            behavior:
                "smooth"
        });
    },
    true,
    openHomeInNewTab,
    "Go to homepage",
    "home"
);


workspaceButton(nav, root);


const lastFileButton = navButton(
    nav,
    "Last File",
    async () => {

        if (
            window.hubOpenLastFile
        ) {

            await window.hubOpenLastFile(
                root
            );
        }
    },
    false,
    null,
    lastFileTooltip,
    "last-file"
);


presetsButton(nav, dv.component);

// ---------- HEADER ----------

const header = root.createDiv({
    cls: "home-header"
});

markDashboardRow(
    header,
    2
);

const greeting = homePeriod.greeting;

const greetingBox =
    header.createDiv({
        cls:
            "home-title-box"
    });


el(
    greetingBox,
    "h1",
    "home-greeting",
    greeting
);


const homeContext =
    el(
        greetingBox,
        "div",
        "home-context",
        "Welcome back."
    );

let homeTaskCount = null;
let homeCalendarEventCount = null;


function updateHomeContext() {

    if (
        homeTaskCount === null ||
        homeCalendarEventCount === null
    ) {
        return;
    }


    homeContext.setText(
        formatHomeContextSummary(
            homeTaskCount,
            homeCalendarEventCount
        )
    );
}


function formatHomeContextSummary(
    tasks,
    events
) {

    if (tasks === 0) {
        const emptyTaskMessage =
            "Your task list is empty — add something to work on.";

        if (events === 0) {
            return emptyTaskMessage;
        }

        return events === 1
            ? `${emptyTaskMessage} You have 1 calendar event coming up.`
            : `${emptyTaskMessage} You have ${events} calendar events coming up.`;
    }


    const taskMessage =
        tasks === 1
            ? "You have 1 task to do"
            : `You have ${tasks} tasks to do`;


    if (events === 0) {
        return `${taskMessage}.`;
    }


    return events === 1
        ? `${taskMessage} and 1 calendar event coming up.`
        : `${taskMessage} and ${events} calendar events coming up.`;
}

const dateBox = header.createDiv({
    cls: "home-date"
});

el(
    dateBox,
    "div",
    "",
    formatWeekday(today) + ", " + formatDate(today, "full")
);

el(
    dateBox,
    "div",
    "home-week",
    `Week ${today.weekNumber}`
);

const dailyPath = `Daily Notes/${todayISO}.md`;
// ---------- CONTEXT SEARCH ----------
const contextBar = root.createDiv({ cls: "home-context-bar" });
markDashboardRow(contextBar, 3);
window.hubMountContextSearch?.({ component: dv.component, dv, root, toolbar: contextBar });

// ---------- MAIN GRID ----------

const grid = root.createDiv({
    cls: "home-main-grid"
});

// ---------- Today's Focus ----------

const glance = panel(grid, "home-glance");

markDashboardRow(
    glance,
    4
);


const focusHeader =
    glance.querySelector(
        ".home-panel-title"
    );


const plansButton =
    focusHeader.createEl(
        "button",
        {
            cls:
                "home-focus-edit hub-panel-action",

            text:
                "Planner"
        }
    );





const focusBody =
    glance.createDiv({
        cls:
            "home-focus-body"
    });


const plansLifecycle = { register: dispose => frame.signal.addEventListener("abort", dispose, { once: true }) };
window.hubPlan?.mountPresentation(focusBody, plansLifecycle);
let plans;
const addPlanButton = window.hubCreateIconAction(focusHeader, "New Plan", "plus", () =>
    window.hubPlan?.openPlanner({ createNew: true, returnFocus: addPlanButton }));
addPlanButton.setAttribute("aria-haspopup", "dialog");
plansButton.onclick = () => window.hubPlan?.openPlanner({ returnFocus: plansButton });

// ---------- Tasks to Do ----------

const upcoming = panel(grid, "home-upcoming");

markDashboardRow(
    upcoming,
    4
);

const upcomingHeader =
    upcoming.querySelector(
        ".home-panel-title"
    );





const upcomingBody =
    upcoming.createDiv({
        cls:
            "home-tasks-body hub-scrollbar"
    });

let homeTaskDisposed = false, homeTaskGeneration = 0, homeTaskStatus = null;
let homeTaskRefreshPending = false, homeTaskCountComplete = false, homeTaskLoading = true;
const homeTaskDocument = upcomingBody.ownerDocument;
let expandedTasks = null;
function deferHomeTaskInteraction() {
    const interaction = homeTaskRead?.availability ? ".menu, .modal-container form" : ".menu, .modal-container";
    if (!homeTaskDocument.querySelector(interaction)) return false;
    homeTaskRefreshPending = true;
    return true;
}
const resumeHomeTaskRead = () => { void Promise.resolve().then(() => {
    if (homeTaskDisposed || !homeTaskRefreshPending || deferHomeTaskInteraction()) return;
    homeTaskRefreshPending = false;
    if (root.isConnected) void loadTaskData();
}); };
for (const event of ["pointerdown", "click", "keydown", "focusin"]) {
    homeTaskDocument.addEventListener(event, resumeHomeTaskRead);
    dv.component.register(() => homeTaskDocument.removeEventListener(event, resumeHomeTaskRead));
}
const homeTaskRead = window.hubCreateHomeTaskRead?.({
    component: dv.component,
    resolveNativeOwner: owner => owner.type === "resource" ? resourceTypes.find(resource => (resource.resourceType ?? resource.id) === owner.id) : projects.find(project => project.projectId === owner.id),
    
    changed: () => { queueMicrotask(() => { if (!homeTaskDisposed && root.isConnected) void loadTaskData(); }); }
});
const retainedPresentation = homeTaskRead?.previousPresentation?.() ?? [];
projectTasks = retainedPresentation.filter(item => item.owner.contextKind !== "resource");
resourceTasks = retainedPresentation.filter(item => item.owner.contextKind === "resource");
dv.component.register(() => { homeTaskDisposed = true; homeTaskGeneration++; });
function reconcileHomeTaskEdit(edit) {
    homeTaskGeneration++;
    const items = homeTaskRead.reconcile([...projectTasks, ...resourceTasks], edit);
    if (edit.backend === "native") homeTaskCountComplete = homeTaskRead.availability() === "current";
    projectTasks = items.filter(item => item.owner.contextKind !== "resource");
    resourceTasks = items.filter(item => item.owner.contextKind === "resource");
    if (!homeTaskDisposed && root.isConnected) renderTaskContext();
}
upcomingBody.hubTaskUi = window.hubCreateTaskUi?.(dv.component, upcomingBody, reconcileHomeTaskEdit, homeTaskRead?.actions);
const addTaskButton = upcomingBody.hubTaskUi?.addButton(upcomingHeader, { locationWorkspace: null }, true);
const taskGrouping = window.hubMountTaskGrouping(upcomingHeader, { owner: dv.container, key: "home",
    render: renderTaskContext, signal: frame.signal });

function renderTasksToDo(projectItems, resourceItems = []) {

    if (upcomingBody.hubTaskUi && !upcomingBody.hubTaskUi.beginRender(() => renderTaskContext(false))) return;
    const focused = homeTaskDocument.activeElement;
    const focusedRow = focused?.closest(".home-task-row");
    const focusKey = focusedRow?.homeTaskKey;
    const focusIndex = focusedRow ? [...focusedRow.querySelectorAll("button,input,textarea,select,a[href],[tabindex]")].indexOf(focused) : -1;
    const focusedGroup = focused?.classList.contains("hub-task-group-toggle") ? focused.textContent.replace(/^\d+\s*/, "") : null;
    const scrollTop = upcomingBody.scrollTop;
    try {
    upcomingBody.empty();


    const homeTasks = [...projectItems, ...resourceItems];
    if (!homeTasks.length) {
        el(
            upcomingBody,
            "div",
            "home-empty",
            homeTaskCountComplete ? "No tasks to do." : homeTaskLoading ? "Loading tasks..." : "Tasks are temporarily unavailable."
        );

        return;
    }


    function renderTask(target, item, inPlanSection) {

        const {
            task,
            owner
        } = item;


        if (upcomingBody.hubTaskUi?.reuseRow(target, task)) return;
        const { row, checkbox, textEl } = window.hubCreateTaskRow(target, task, task.completed, { variant: "home" });
        row.homeTaskKey = JSON.stringify([task.nativeReference.authorityId, task.nativeReference.owner, task.nativeReference.taskId]);
        upcomingBody.hubTaskUi?.bind(row, textEl, task, () => "", {
            sourceLabel: owner.name, locationWorkspace: null, inPlanSection
        });
        row.querySelector(".home-task-location")?.setAttribute("aria-disabled", "true");


        checkbox.addEventListener(
            "click",
            event => {
                event.stopPropagation();
            }
        );


        checkbox.addEventListener(
            "change",
            async () => {
                if (task.nativeReadOnly || task.nativeLocationUnavailable) { checkbox.checked = !!task.completed; return; }
                return window.hubRunNativeTaskToggle({checkbox,task,completed:checkbox.checked,run:completed=>homeTaskRead.toggle(task,completed),onEdit:reconcileHomeTaskEdit});
            }
        );

        
    }


    upcomingBody.hubTaskUi?.renderPanelTasks(upcomingBody, homeTasks, taskGrouping.state, renderTask);
    } finally {
        upcomingBody.scrollTop = scrollTop;
        if (focusKey && !focused.isConnected) {
            const row = [...upcomingBody.querySelectorAll(".home-task-row")].find(row => row.homeTaskKey === focusKey);
            row?.querySelectorAll("button,input,textarea,select,a[href],[tabindex]")[focusIndex]?.focus({ preventScroll: true });
        } else if (focusedGroup && !focused.isConnected) {
            [...upcomingBody.querySelectorAll(".hub-task-group-toggle")].find(button => button.textContent.replace(/^\d+\s*/, "") === focusedGroup)?.focus({ preventScroll: true });
        }
    }
}


// ---------- CALENDAR ----------

const calendar = panel(grid, "home-calendar");

// Keep the existing grid slots: Calendar | Today's Focus | Tasks to Do.
grid.prepend(calendar);

markDashboardRow(
    calendar,
    4
);


const calendarHeader =
    calendar.querySelector(
        ".home-panel-title"
    );


const dashboardCalendar = window.hubMountDashboardCalendar({
    panel: calendar, header: calendarHeader, signal: frame.signal,
    onTodayCount(count) { homeCalendarEventCount = count; updateHomeContext(); }
});
let panelExpansion;
frame.defer(dashboardCalendar.start);

// ---------- PROJECTS ----------

const projectPanel = grid.createDiv({
    cls: "home-panel home-projects"
});

markDashboardRow(
    projectPanel,
    5
);










function isActiveProject(project) {
    return (
        project &&
        !project.deleted &&
        project.status === "active"
    );
}

// ---------- PROJECT TABS ----------

const projectTabs = projectPanel.createDiv({
    cls: "home-project-tabs"
});

const projectSorts = [
    ["custom", "Custom"],
    ["recent", "Recently accessed"],
    ["name", "Alphabetical A–Z"],
    ["category", "Category"]
];
const savedSort = sessionStorage.getItem("obsidian-hub::home-project-sort");
let projectSort = projectSorts.some(([value]) => value === savedSort) ? savedSort : "custom";
const sortButton = window.hubCreateIconAction(projectTabs, "Sort projects", "arrow-up-down");
const sortMenu = window.hubBindChoiceMenu(sortButton, {
    options: projectSorts, selected: () => projectSort,
    choose: value => {
        projectSort = value;
        sessionStorage.setItem("obsidian-hub::home-project-sort", value);
        renderProjects(currentProjectStatus);
    }
});
dv.component.register(sortMenu);

const workspacesBody = projectPanel.createDiv({ cls: "home-workspaces-body" });
const projectRail = workspacesBody.createDiv({
    cls: "home-project-rail"
});

const projectGrid = projectRail.createDiv({
    cls: "home-project-grid"
});

const projectOverflowLeft = projectRail.createDiv({
    cls:
        "home-project-overflow-indicator is-left"
});

const projectOverflowRight = projectRail.createDiv({
    cls:
        "home-project-overflow-indicator is-right"
});

window.hubSetIcon?.(
    projectOverflowLeft,
    "chevron-left"
);

window.hubSetIcon?.(
    projectOverflowRight,
    "chevron-right"
);

projectOverflowLeft.setAttribute(
    "aria-hidden",
    "true"
);

projectOverflowRight.setAttribute(
    "aria-hidden",
    "true"
);

// Keep Home usable if Dataview reloads this view before the plugin is reloaded.
const renderCardImage = window.hubCreateCardImageRenderer?.(root, dv.component)
    ?? ((element, url) => {
        element.style.backgroundImage = `url(${JSON.stringify(url)})`;
    });

const resourceSection = workspacesBody.createDiv({
    cls: "home-resource-section"
});

const resourceHeading = heading(
    resourceSection,
    "home-resource-heading",
    "Resources",
    "landmark"
);

const resourceGrid = resourceSection.createDiv({
    cls: "home-resource-grid", attr: { id: "hub-home-resources-" + (dv.container.id || crypto.randomUUID()) }
});

const resourceToggle = window.hubCreateIconAction(resourceHeading, "Show Resources", "chevron-right");
resourceToggle.classList.add("home-resource-toggle");
resourceToggle.setAttribute("aria-controls", resourceGrid.id);
resourceHeading.classList.add("hub-header-subsection");
window.hubMountHeaderLayout(resourceHeading, { left: [...resourceHeading.children].filter(child => child !== resourceToggle),
    right: [resourceToggle] }, frame.signal);
function setResourcesCollapsed(collapsed) {
    cancelProjectCardDrag?.();
    stopProjectEdgeScroll();
    resourceGrid.hidden = collapsed;
    projectPanel.classList.toggle("is-resources-collapsed", collapsed);
    resourceToggle.setAttribute("aria-expanded", String(!collapsed));
    resourceToggle.setAttribute("aria-label", collapsed ? "Show Resources" : "Hide Resources");
    const label = resourceToggle.getAttribute("aria-label");
    window.hubSetTooltip?.(resourceToggle, label);
    window.hubSetIcon?.(resourceToggle.firstElementChild, collapsed ? "chevron-right" : "chevron-down");
}
resourceToggle.addEventListener("click", () => {
    const collapsed = !resourceGrid.hidden;
    sessionStorage.setItem("obsidian-hub::home-resources-collapsed", String(collapsed));
    setResourcesCollapsed(collapsed);
});

const workspaceCards = window.hubCreateWorkspaceCards(root, dv.component, renderCardImage, () => projectCategories);
for (const resource of resourceTypes) {
    workspaceCards.render(resourceGrid, resource, async () => {
        await window.hubOpenResourceFull(resource.id, root);
    });
}


const projectViews = [
    {
        label: "Active",
        status: "active"
    },
    {
        label: "Future",
        status: "future"
    },
    {
        label: "Shelved",
        status: "shelved"
    }
];

const projectStatuses = window.hubCreateDashboardSegments(projectTabs, {
    label: "Project status", options: projectViews.map(({status, label}) => [status, label]),
    selected: "active", choose: renderProjects
});

function renderProjectTabCounts() {
    const labels = window.hubProjectStatusLabels(projects);
    projectViews.forEach(({ status }, index) => projectStatuses.setLabel(status, labels[index]));
}

// ---------- RENDER PROJECTS ----------

let currentProjectStatus = "active";
let visiblePlanTiers = "";
function planTier(project, snapshot = window.hubPlan?.relevance?.snapshot) {
    return snapshot?.workspaceRank({ type: "project", id: project.projectId }) ?? 2;
}

function projectPlanTiers(status, snapshot) {
    return JSON.stringify(projects.filter(project => !project.deleted && project.status === status)
        .map(project => [projectCardKey(project), planTier(project, snapshot)]));
}
const projectSortCollator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });
const suppressedProjectCardClicks =
    new WeakSet();


function projectCardKey(
    project
) {

    return String(
        project.projectId ||
        project.path
    );
}


function sameProjectCardOrder(
    first,
    second
) {

    return (
        first.length === second.length &&
        first.every(
            (value, index) =>
                value === second[index]
        )
    );
}


function mergeVisibleProjectCardOrder(
    status,
    visibleProjectIds
) {

    const saved =
        projectCardOrder[status] ?? [];

    const visibleSet =
        new Set(visibleProjectIds);

    const remaining =
        [...visibleProjectIds];

    const merged =
        saved.map(projectId =>
            visibleSet.has(projectId)
                ? remaining.shift()
                : projectId
        );


    return [
        ...merged,
        ...remaining
    ];
}


function rememberProjectCardOrder(
    status,
    projectIds
) {

    const normalized =
        [...new Set(projectIds)];


    if (
        sameProjectCardOrder(
            projectCardOrder[status] ?? [],
            normalized
        )
    ) {
        return;
    }


    projectCardOrder = {
        ...projectCardOrder,
        [status]: normalized
    };


    if (!window.hubSetProjectCardOrder) {
        return;
    }


    projectCardOrderSaveQueue =
        projectCardOrderSaveQueue
            .then(
                () =>
                    window.hubSetProjectCardOrder(
                        status,
                        [...normalized]
                    )
            )
            .catch(error => {
                console.error(
                    "Could not save project card order:",
                    error
                );
            });
}

function renderProjects(status) {
    cancelProjectCardDrag?.();
    stopProjectEdgeScroll();
    const scroll = status === currentProjectStatus ? [projectGrid.scrollLeft, projectGrid.scrollTop] : [0, 0];
    const focusedProject = projectGrid.contains(projectGrid.ownerDocument.activeElement)
        ? projectGrid.ownerDocument.activeElement.closest(".home-project-card")?.dataset.projectId : null;
    currentProjectStatus = status;
    projectStatuses.select(status);
    const mode = projectSort;
    visiblePlanTiers = projectPlanTiers(status);
    projectGrid.classList.toggle("is-custom-sort", mode === "custom");

    projectGrid.empty();

    const visibleProjects =
        projects.filter(project =>
            !project.deleted &&
            project.status === status
        );

    const savedOrder =
        projectCardOrder[status] ?? [];

    const savedPositions =
        new Map(
            savedOrder.map(
                (projectId, index) => [
                    projectId,
                    index
                ]
            )
        );


    const rank = (positions, project) => positions.get(projectCardKey(project)) ?? Number.MAX_SAFE_INTEGER;
    // Custom order is also the stable tie-breaker for automatic sorts.
    visibleProjects.sort((a, b) => rank(savedPositions, a) - rank(savedPositions, b));
    if (mode === "custom") {
        const newIds = visibleProjects.map(projectCardKey).filter(id => !savedPositions.has(id));
        if (newIds.length) rememberProjectCardOrder(status, [...savedOrder, ...newIds]);
    } else if (mode === "recent") {
        const recent = new Map((window.hubGetRecentWorkspaceIds?.() ?? []).map((id, index) => [id, index]));
        visibleProjects.sort((a, b) => rank(recent, a) - rank(recent, b));
    } else {
        const byName = (a, b) => projectSortCollator.compare(displayProjectName(a.name), displayProjectName(b.name));
        const categoryName = project => projectCategory(project.categoryId)?.name ?? project.categoryId ?? "";
        visibleProjects.sort(mode === "category" ? (a, b) => {
            const first = categoryName(a), second = categoryName(b);
            return Number(!first) - Number(!second) || projectSortCollator.compare(first, second) || byName(a, b);
        } : byName);
    }
    visibleProjects.sort((a, b) => planTier(a) - planTier(b));

    if (visibleProjects.length === 0) {
        projectGrid.scrollLeft = 0;

        el(
            projectGrid,
            "div",
            "home-empty",
            "No projects here."
        );

        requestAnimationFrame(
            updateProjectOverflowIndicators
        );

        return;
    }

    for (const project of visibleProjects) {

        const card = workspaceCards.render(projectGrid, project);
        card.dataset.planTier = String(planTier(project));
        if (card.dataset.projectId === focusedProject) card.focus({ preventScroll: true });

        // Open project

        card.addEventListener("click", async event => {

            if (
                suppressedProjectCardClicks.has(
                    card
                )
            ) {
                event.preventDefault();
                return;
            }

            const path =
                card.dataset.projectPath;


            if (
                window.hubOpenProjectFull
            ) {

                await window
                    .hubOpenProjectFull(
                        path,
                        root
                    );

                return;
            }


            const file =
                app.vault
                    .getAbstractFileByPath(
                        path
                    );

            if (file) {
                await app.workspace
                    .getLeaf(false)
                    .openFile(file);
            }
        });


    }

    projectGrid.scrollTo({ left: scroll[0], top: scroll[1], behavior: "instant" });
    requestAnimationFrame(
        updateProjectOverflowIndicators
    );
}


// ---------- PROJECT EDGE SCROLL ----------

const PROJECT_EDGE_SCROLL_ZONE = 96;
const PROJECT_EDGE_SCROLL_MAX_SPEED = 16;
const projectGridWindow = projectGrid.ownerDocument.defaultView;
const projectReducedMotion = projectGridWindow.matchMedia("(prefers-reduced-motion: reduce)");
const projectScrollAxes = [
    { offset: "scrollLeft", extent: "scrollWidth", visible: "clientWidth", edge: "left", size: "width", pointer: "clientX", speed: 0 },
    { offset: "scrollTop", extent: "scrollHeight", visible: "clientHeight", edge: "top", size: "height", pointer: "clientY", speed: 0 }
];
let projectEdgeScrollFrame = null;
let projectEdgeScrollTime = null;
let projectDragPointer = null;

function isWorkspacesExpanded() {
    return projectPanel.classList.contains("hub-panel-expanded");
}

function updateProjectOverflowIndicators() {
    const max = projectGrid.scrollWidth - projectGrid.clientWidth;
    projectOverflowLeft.toggleClass("is-visible", !isWorkspacesExpanded() && projectGrid.scrollLeft > 1);
    projectOverflowRight.toggleClass("is-visible", !isWorkspacesExpanded() && projectGrid.scrollLeft < max - 1);
}
projectGrid.addEventListener("scroll", updateProjectOverflowIndicators, { passive: true });
const projectRailResizeObserver = new ResizeObserver(updateProjectOverflowIndicators);
projectRailResizeObserver.observe(projectGrid);
frame.signal.addEventListener("abort", () => {
    projectRailResizeObserver.disconnect();
    stopProjectEdgeScroll();
}, { once: true });

function stopProjectEdgeScroll() {
    if (projectEdgeScrollFrame !== null) projectGridWindow.cancelAnimationFrame(projectEdgeScrollFrame);
    projectEdgeScrollFrame = projectEdgeScrollTime = null;
    projectScrollAxes.forEach(axis => { axis.speed = 0; });
}

function animateProjectEdgeScroll(timestamp) {
    projectEdgeScrollFrame = null;
    if (!frame.current() || projectPanel.inert || projectGrid.querySelector(".is-placement-editing")) {
        stopProjectEdgeScroll();
        return;
    }
    const elapsed = Math.min(32, Math.max(0, timestamp - (projectEdgeScrollTime ?? timestamp - 16.67)));
    projectEdgeScrollTime = timestamp;
    let moved = false;
    for (const axis of projectScrollAxes) {
        const before = projectGrid[axis.offset];
        projectGrid[axis.offset] += axis.speed * elapsed / 16.67;
        const after = projectGrid[axis.offset];
        moved ||= after !== before;
        if (axis.speed < 0 && after <= 0 || axis.speed > 0 && after >= projectGrid[axis.extent] - projectGrid[axis.visible] - 1) {
            axis.speed = 0;
        }
    }
    if (moved) projectDragPointer?.();
    if (projectScrollAxes.some(axis => axis.speed)) projectEdgeScrollFrame = projectGridWindow.requestAnimationFrame(animateProjectEdgeScroll);
    else projectEdgeScrollTime = null;
}

function updateProjectEdgeScroll(event, dragging = false) {
    const rect = projectGrid.getBoundingClientRect();
    for (const [index, axis] of projectScrollAxes.entries()) {
        const length = rect[axis.size];
        const zone = Math.min(PROJECT_EDGE_SCROLL_ZONE, length * .22);
        const start = event[axis.pointer] - rect[axis.edge];
        const end = length - start;
        const canScroll = projectGrid[axis.extent] > projectGrid[axis.visible];
        axis.speed = 0;
        if (!zone || !canScroll || !dragging && (index === 1 || isWorkspacesExpanded())) continue;
        if (start >= 0 && start < zone) axis.speed = -PROJECT_EDGE_SCROLL_MAX_SPEED * (1 - start / zone) ** 2;
        else if (end >= 0 && end < zone) axis.speed = PROJECT_EDGE_SCROLL_MAX_SPEED * (1 - end / zone) ** 2;
    }
    if (projectScrollAxes.some(axis => axis.speed) && projectEdgeScrollFrame === null) {
        projectEdgeScrollFrame = projectGridWindow.requestAnimationFrame(animateProjectEdgeScroll);
    }
}

projectGrid.addEventListener("pointermove", event => {
    if ((!event.pointerType || event.pointerType === "mouse") && !projectDragPointer) updateProjectEdgeScroll(event);
});
projectGrid.addEventListener("pointerleave", () => { if (!projectDragPointer) stopProjectEdgeScroll(); });


const projectCardSwapAnimations =
    new WeakMap();


function projectCardsInVisualOrder() {

    return [
        ...projectGrid.querySelectorAll(
            ":scope > .home-project-card"
        )
    ];
}


function positionDraggedProjectCard(
    state,
    event
) {

    const desiredLeft =
        state.initialRect.left +
        event.clientX -
        state.startX;

    const desiredTop =
        state.initialRect.top +
        event.clientY -
        state.startY;

    if (state.ghost) {
        state.ghost.style.left = `${desiredLeft}px`;
        state.ghost.style.top = `${desiredTop}px`;
        return;
    }

    state.card.style.translate =
        "none";


    const baseRect =
        state.card
            .getBoundingClientRect();


    state.card.style.translate =
        `${desiredLeft - baseRect.left}px ${
            desiredTop - baseRect.top
        }px`;
}


function projectDropIsValid(state, event) {
    const row = projectGrid.getBoundingClientRect();
    const verticalMargin = isWorkspacesExpanded() ? 0 : state.initialRect.height;
    const horizontalMargin = Math.min(80, state.initialRect.width / 2);
    return event.clientY >= row.top - verticalMargin &&
        event.clientY <= row.bottom + verticalMargin &&
        event.clientX >= row.left - horizontalMargin &&
        event.clientX <= row.right + horizontalMargin;
}

function updateProjectInsertion(state, event) {
    if (!projectDropIsValid(state, event)) {
        state.card.classList.add("is-invalid-drop");
        return false;
    }
    const gridBounds = projectGrid.getBoundingClientRect();
    const scale = projectGrid.currentCSSZoom || 1;
    const x = state.initialRect.left + event.clientX - state.startX + state.initialRect.width / 2
        - gridBounds.left + projectGrid.scrollLeft * scale;
    const y = state.initialRect.top + event.clientY - state.startY + state.initialRect.height / 2
        - gridBounds.top + projectGrid.scrollTop * scale;
    const distances = state.slots.map(slot => Math.hypot(slot.x - x, slot.y - y));
    const index = distances.indexOf(Math.min(...distances));
    const sameTier = state.originalOrder[index]?.dataset.planTier === state.tier;
    state.card.classList.toggle("is-invalid-drop", !sameTier);
    if (!sameTier) return false;
    if (index !== state.targetIndex && distances[index] + 6 < distances[state.targetIndex]) {
        state.targetIndex = index;
        insertProjectCard(state, projectCardsInVisualOrder()[index], event);
    }
    return true;
}

function insertProjectCard(
    state,
    target,
    event
) {

    const cards =
        projectCardsInVisualOrder();

    const draggedIndex =
        cards.indexOf(state.card);

    const targetIndex =
        cards.indexOf(target);


    if (
        draggedIndex === -1 ||
        targetIndex === -1 ||
        draggedIndex === targetIndex
    ) {
        return;
    }


    const before =
        new Map(
            cards
                .filter(
                    card =>
                        card !== state.card
                )
                .map(card => [
                    card,
                    card.getBoundingClientRect()
                ])
        );


    for (const card of cards) {
        projectCardSwapAnimations
            .get(card)
            ?.cancel();
    }


    cards.splice(draggedIndex, 1);
    cards.splice(targetIndex, 0, state.card);


    for (const card of cards) {
        projectGrid.appendChild(card);
    }


    positionDraggedProjectCard(
        state,
        event
    );


    for (const card of cards) {

        if (projectReducedMotion.matches ||
            card === state.card ||
            !card.animate
        ) {
            continue;
        }


        const previousRect =
            before.get(card);

        const currentRect =
            card.getBoundingClientRect();

        const deltaX =
            previousRect.left -
            currentRect.left;

        const deltaY =
            previousRect.top -
            currentRect.top;


        if (
            Math.abs(deltaX) < 0.5 &&
            Math.abs(deltaY) < 0.5
        ) {
            continue;
        }


        const animation =
            card.animate(
                [
                    {
                        translate:
                            `${deltaX}px ${deltaY}px`
                    },
                    {
                        translate:
                            "0px 0px"
                    }
                ],
                {
                    duration: 180,
                    easing:
                        "cubic-bezier(0.2, 0.8, 0.2, 1)"
                }
            );


        projectCardSwapAnimations.set(
            card,
            animation
        );


        animation.finished
            .catch(() => {})
            .finally(() => {

                if (
                    projectCardSwapAnimations
                        .get(card) ===
                        animation
                ) {
                    projectCardSwapAnimations
                        .delete(card);
                }
            });
    }
}


let cancelProjectCardDrag = null;
frame.signal.addEventListener("abort", () => cancelProjectCardDrag?.(), { once: true });

projectGrid.addEventListener(
    "pointerdown",
    event => {

        if (
            projectSort !== "custom" ||
            event.button !== 0 ||
            event.target.closest(".hub-image-placement-controls") ||
            (
                event.pointerType &&
                event.pointerType !== "mouse"
            )
        ) {
            return;
        }


        const card =
            event.target.closest(
                ".home-project-card"
            );


        if (
            !card ||
            card.parentElement !== projectGrid
        ) {
            return;
        }


        cancelProjectCardDrag?.();
        const state = {
            card,
            tier: card.dataset.planTier,
            pointerId:
                event.pointerId,
            startX:
                event.clientX,
            startY:
                event.clientY,
            initialRect:
                card.getBoundingClientRect(),
            status:
                currentProjectStatus,
            dragging:
                false,
            originalOrder: projectCardsInVisualOrder(),
            finished:
                false
        };


        const move = moveEvent => {

            if (
                moveEvent.pointerId !==
                state.pointerId
            ) {
                return;
            }
            if (projectPanel.inert) { cancelProjectCardDrag?.(); return; }


            const distance =
                Math.hypot(
                    moveEvent.clientX -
                        state.startX,
                    moveEvent.clientY -
                        state.startY
                );


            if (
                !state.dragging &&
                distance < 7
            ) {
                return;
            }


            if (!state.dragging) {
                state.dragging = true;
                state.ghost = card.cloneNode(true);
                ownColorRoot?.(state.ghost);
                // The portaled drag card loses Home's inherited compact inset.
                state.ghost.style.setProperty("--hub-project-card-padding-block",
                    getComputedStyle(card).getPropertyValue("--hub-project-card-padding-block"));
                state.ghost.addClass("is-dragging");
                Object.assign(state.ghost.style, {
                    position: "fixed", width: `${state.initialRect.width}px`,
                    height: `${state.initialRect.height}px`, minWidth: "0",
                    left: `${state.initialRect.left}px`, top: `${state.initialRect.top}px`,
                    zIndex: "10000", pointerEvents: "none", margin: "0"
                });
                card.ownerDocument.body.appendChild(state.ghost);
                card.addClass("is-drop-placeholder");
                const gridBounds = projectGrid.getBoundingClientRect();
                const scale = projectGrid.currentCSSZoom || 1;
                state.slots = state.originalOrder.map(item => {
                    const rect = item.getBoundingClientRect();
                    return {
                        x: (rect.left + rect.right) / 2 - gridBounds.left + projectGrid.scrollLeft * scale,
                        y: (rect.top + rect.bottom) / 2 - gridBounds.top + projectGrid.scrollTop * scale
                    };
                });
                state.targetIndex = state.originalOrder.indexOf(card);
                projectGrid.addClass(
                    "is-reordering"
                );

                projectGrid.setPointerCapture(
                    state.pointerId
                );
            }


            moveEvent.preventDefault();


            positionDraggedProjectCard(
                state,
                moveEvent
            );


            updateProjectInsertion(state, moveEvent);
            projectDragPointer = () => updateProjectInsertion(state, moveEvent);
            updateProjectEdgeScroll(moveEvent, true);
        };


        const finish = finishEvent => {

            if (
                state.finished ||
                finishEvent.pointerId !==
                state.pointerId
            ) {
                return;
            }


            const validDrop = state.dragging && !projectPanel.inert && finishEvent.type === "pointerup" &&
                updateProjectInsertion(state, finishEvent);
            state.finished = true;
            cancelProjectCardDrag = null;
            projectDragPointer = null;
            stopProjectEdgeScroll();


            window.removeEventListener(
                "pointermove",
                move,
                true
            );
            window.removeEventListener(
                "pointerup",
                finish,
                true
            );
            window.removeEventListener(
                "pointercancel",
                finish,
                true
            );
            window.removeEventListener(
                "blur",
                finishFromBlur
            );
            window.removeEventListener("keydown", cancelFromKey, true);


            card.style.pointerEvents =
                "";


            if (
                projectGrid.hasPointerCapture(
                    state.pointerId
                )
            ) {
                projectGrid.releasePointerCapture(
                    state.pointerId
                );
            }


            if (!state.dragging) {
                return;
            }


            for (
                const projectCard
                of projectCardsInVisualOrder()
            ) {
                projectCardSwapAnimations
                    .get(projectCard)
                    ?.cancel();
                projectCardSwapAnimations
                    .delete(projectCard);
            }


            const releaseTranslate =
                card.style.translate;

            if (!validDrop) {
                for (const item of state.originalOrder) {
                    if (item.parentElement === projectGrid) projectGrid.appendChild(item);
                }
            }
            state.ghost?.remove();
            card.removeClass("is-drop-placeholder");
            card.removeClass("is-invalid-drop");
            card.style.visibility = "";
            card.style.translate = "";
            card.removeClass(
                "is-dragging"
            );
            projectGrid.removeClass(
                "is-reordering"
            );


            if (
                releaseTranslate && !projectReducedMotion.matches &&
                card.animate
            ) {
                const releaseAnimation =
                    card.animate(
                        [
                            {
                                translate:
                                    releaseTranslate
                            },
                            {
                                translate:
                                    "0px 0px"
                            }
                        ],
                        {
                            duration: 150,
                            easing:
                                "cubic-bezier(0.2, 0.8, 0.2, 1)"
                        }
                    );


                releaseAnimation.finished
                    .catch(() => {})
                    .finally(() => {
                        releaseAnimation.cancel();
                    });
            }


            suppressedProjectCardClicks.add(
                card
            );

            setTimeout(
                () => {
                    suppressedProjectCardClicks
                        .delete(card);
                },
                350
            );


            if (!validDrop) return;
            const tierCards = cards => cards.filter(item => item.dataset.planTier === state.tier);
            const reordered = tierCards(projectCardsInVisualOrder());
            if (tierCards(state.originalOrder).every((item, index) => reordered[index] === item)) return;

            rememberProjectCardOrder(
                state.status,
                mergeVisibleProjectCardOrder(
                    state.status,
                    reordered.map(item => item.dataset.projectId)
                )
            );
        };


        const finishFromBlur =
            () => {
                finish({
                    pointerId:
                        state.pointerId
                });
            };

        const cancelFromKey = event => {
            if (event.key === "Escape") {
                event.preventDefault();
                finishFromBlur();
            }
        };
        window.addEventListener("keydown", cancelFromKey, true);
        cancelProjectCardDrag = finishFromBlur;

        window.addEventListener(
            "pointermove",
            move,
            {
                capture: true,
                passive: false
            }
        );
        window.addEventListener(
            "pointerup",
            finish,
            true
        );
        window.addEventListener(
            "pointercancel",
            finish,
            true
        );
        window.addEventListener(
            "blur",
            finishFromBlur
        );
    }
);

root.addEventListener("hub-project-status", event => {
    const { path, status } = event.detail;

    const project = projects.find(
        project => project.path === path
    );

    if (!project) return;

    project.status = status;

    renderProjects(currentProjectStatus);
    renderProjectTabCounts();
    renderActiveContext();
});

root.addEventListener("hub-project-delete", event => {
    const { path, deleted } = event.detail;

    const project = projects.find(
        project => project.path === path
    );

    if (!project) return;

    project.deleted = deleted;

    renderProjects(currentProjectStatus);
    renderProjectTabCounts();
    renderActiveContext();
});

root.addEventListener("hub-project-rename", event => {
    const {
        oldPath,
        newPath,
        name
    } = event.detail;

    const project = projects.find(
        project => project.path === oldPath
    );

    if (!project) return;

    project.path = newPath;
    project.root = folderPath(newPath);
    project.name = name;

    renderProjects(currentProjectStatus);
    renderActiveContext();
});


root.addEventListener(
    "hub-project-created",
    event => {

        const {
            path,
            projectId,
            name,
            status,
            categoryId
        } = event.detail;


        const rootPath =
            folderPath(path);

        refreshProjectCategories();

        projects.push({
            sourcePath: path,
            sourceRoot: rootPath,

            path,
            root: rootPath,

            projectId,

            name,
            status,
            categoryId,

            deleted: false
        });


        renderProjects(currentProjectStatus);
        renderProjectTabCounts();
        renderActiveContext();
    }
);

// --------- CATEGORY ------------

root.addEventListener(
    "hub-project-category",
    event => {

        const {
            path,
            categoryId
        } = event.detail;


        const project =
            projects.find(
                project =>
                    project.path === path
            );

        if (!project) return;


        project.categoryId =
            categoryId;


        refreshProjectCategories();

        renderProjects(
            currentProjectStatus
        );
    }
);

root.addEventListener(
    "hub-categories-changed",
    event => {

        const {
            id,
            oldName
        } =
            event.detail ?? {};


        /*
         * Keep currently loaded Home
         * state synchronized while old
         * name-based projects migrate.
         */
        if (id && oldName) {

            for (
                const project
                of projects
            ) {
                if (
                    project.categoryId ===
                    oldName
                ) {
                    project.categoryId =
                        id;
                }
            }
        }


        refreshProjectCategories();

        renderProjects(
            currentProjectStatus
        );
    }
);

// ---------- TAB BUTTONS ----------

renderProjectTabCounts();
const addProject = window.hubCreateIconAction(projectTabs, "New project", "plus", () => {
    window.hubOpenProjectWizard?.(root, currentProjectStatus);
});
addProject.setAttribute("aria-haspopup", "dialog");

dv.component.registerEvent(app.workspace.on("hub:workspace-history", () => {
    if (frame.current() && projectSort === "recent") renderProjects(currentProjectStatus);
}));
window.hubPlan?.relevance?.subscribe(dv.component, snapshot => {
    if (frame.current() && projectPlanTiers(currentProjectStatus, snapshot) !== visiblePlanTiers) {
        renderProjects(currentProjectStatus);
    }
});
setResourcesCollapsed(sessionStorage.getItem("obsidian-hub::home-resources-collapsed") === "true");
renderProjects("active");

// RECENT ACTIVITY

const recent = panel(grid, "home-recent");

markDashboardRow(
    recent,
    5
);

// ---------- PROGRESS OVERVIEW ---------- 

// Progress colors are shared with Project and Resource Workspaces.


let workRatings = {};


let workContributors = {};


function getCombinedProgressReports() {
    return window.hubGetProgressReports?.({ kind: "all" }) ?? [];
}


function refreshWorkProgress() {

    const progress =
        window.hubGetWorkProgress?.(
            "all"
        )
        ?? {
            ratings: {},
            contributors: {}
        };


    workRatings =
        progress.ratings
        ?? {};


    workContributors =
        progress.contributors
        ?? {};
}



const currentProgressYear =
    today.year;


const MIN_PROGRESS_YEAR =
    1900;


let progressYears = [];


let progressYear =
    currentProgressYear;


function refreshProgressYears() {

    const ratedYears =
        Object.keys(workRatings)
            .filter(date =>
                /^\d{4}-\d{2}-\d{2}$/
                    .test(date)
            )
            .map(date =>
                Number(
                    date.slice(0, 4)
                )
            );


    const earliestProgressYear = Math.min(
        currentProgressYear, progressYear, ...ratedYears
    );


    progressYears =
        Array.from(
            {
                length:
                    currentProgressYear -
                    earliestProgressYear +
                    1
            },
            (_, index) =>
                earliestProgressYear +
                index
        );
}





const progressSection =
    recent.createDiv({
        cls:
            "home-progress-section"
    });


const progressHeader =
    recent.querySelector(
        ".home-panel-title"
    );


const reportAction = window.hubCreateIconAction(progressHeader, "Add report", "plus", () => window.hubLogProgress?.());
reportAction.setAttribute("aria-haspopup", "dialog");

const progressToolbar = root.ownerDocument.createElement("div");


const previousYear =
    progressToolbar.createEl(
        "button",
        {
            cls:
                "home-progress-nav"
        }
    );

window.hubSetIcon?.(
    previousYear,
    "chevron-left"
);


const progressYearLabel =
    progressToolbar.createDiv({
        cls:
            "home-progress-year"
    });


const nextYear =
    progressToolbar.createEl(
        "button",
        {
            cls:
                "home-progress-nav"
        }
    );

window.hubSetIcon?.(
    nextYear,
    "chevron-right"
);

const progressCalendar =
    progressSection.createDiv({
        cls:
            "home-progress-calendar"
    });

const layoutProgressHeatmap = createProgressHeatmap(progressCalendar, dv.component);

function renderProgressYear() {

    progressCalendar.empty();


    progressYearLabel.setText(
        String(progressYear)
    );


    const yearIndex =
        progressYears.indexOf(
            progressYear
        );


    previousYear.disabled =
        progressYear <=
            MIN_PROGRESS_YEAR;


    nextYear.disabled =
        yearIndex === -1 ||
        yearIndex >=
            progressYears.length - 1;


    const yearRatings =
        Object.entries(
            workRatings
        )
            .filter(
                ([date]) =>
                    Number(
                        date.slice(0, 4)
                    ) ===
                    progressYear
            )
            .map(
                ([date, score]) => ({
                    date,
                    score:
                        Number(score)
                })
            )
            .filter(
                item =>
                    Number.isFinite(
                        item.score
                    ) &&
                    item.score > 0 &&
                    item.score <= 4
            );


    if (
        typeof renderHeatmapCalendar
        !== "function"
    ) {

        el(
            progressCalendar,
            "div",
            "home-empty",
            "Heatmap Calendar is not enabled."
        );

        return;
    }


    const calendarData = {
        year:
            progressYear,

        colors:
            progressColors,

        intensityScaleStart: 1,
        intensityScaleEnd: 4,

        showCurrentDayBorder:
            progressYear ===
            currentProgressYear,

        entries:
            yearRatings
                .filter(item =>
                    item.score > 0
                )
                .map(item => ({
                    date:
                        item.date,
                    intensity:
                        item.score
                }))
    };


    renderHeatmapCalendar(
        progressCalendar,
        calendarData
    );


    /*
     * Position month labels according
     * to the actual calendar weeks.
     */
    placeHeatmapNavigation(progressCalendar, progressToolbar, previousYear, progressYearLabel, nextYear);
    layoutProgressHeatmap();


    /*
     * Add tooltip information to
     * recorded heatmap entries.
     */
    for (const item of yearRatings) {

        const element =
            progressCalendar
                .querySelector(
                    `[data-date="${item.date}"]`
                );


        if (!element) {
            continue;
        }

        element.style.backgroundColor =
            progressColor(
                item.score
            );

        const momentumText =
            item.score
                .toFixed(2)
                .replace(
                    /\.?0+$/,
                    ""
                );


        const contributorLines =
            (
                workContributors[
                    item.date
                ]
                ?? []
            ).map(
                contributor =>
                    `${contributor.name}: ${contributor.score}/4`
            );


        element.dataset.hubProgressDetails =
            [
                `${momentumText}/4`,
                ...contributorLines
            ].join("\n");
    }


    window.hubEnableProgressCalendarEditing?.(
        progressCalendar,
        {
            year:
                progressYear,

            projectId: { kind: "all" }
        }
    );
}


previousYear.addEventListener(
    "click",
    () => {

        const index =
            progressYears.indexOf(
                progressYear
            );


        if (
            progressYear <=
                MIN_PROGRESS_YEAR
        ) {
            return;
        }


        if (index <= 0) {

            progressYear--;

            progressYears.unshift(
                progressYear
            );

        } else {

            progressYear =
                progressYears[
                    index - 1
                ];
        }


        renderProgressYear();
    }
);


nextYear.addEventListener(
    "click",
    () => {

        const index =
            progressYears.indexOf(
                progressYear
            );


        if (
            index === -1 ||
            index >=
                progressYears.length - 1
        ) {
            return;
        }


        progressYear =
            progressYears[
                index + 1
            ];


        renderProgressYear();
    }
);

frame.beforePaint(() => { refreshWorkProgress(); refreshProgressYears(); renderProgressYear(); });


root.addEventListener(
    "hub-progress-changed",
    () => {

        refreshWorkProgress();
        refreshProgressYears();

        progressReports =
            getCombinedProgressReports();

        renderProgressYear();

        progressHistory.refresh("reports");
    }
);


const progressTabs = recent.createDiv({ cls: "home-progress-tabs hub-progress-history-heading" });
historyHeading(progressTabs);
const historyGrid = recent.createDiv();
const progressHistory = window.hubMountProgressHistory({
    root, panel: recent, heatmap: progressCalendar, toolbar: progressTabs, container: historyGrid,
    bodyClass: "home-progress-history-body home-progress-activity-body", signal: frame.signal,
    storageKey: "obsidian-hub::home-progress-view",
    renderers: { reports: renderRecentReports, activity: renderRecentActivity, tasks: renderCompletedTaskHistory },
    onLayout: scheduleRecentActivityHeight,
    onViewChange: () => {
        stopRecentScrollAnimation();
        recentBody = progressHistory.body(progressHistory.category);
        recentScrollTarget = recentBody.scrollTop;
        if (progressHistory.isVisible("tasks")) void refreshCompletedTaskHistory();
    }
});
let recentBody = progressHistory.body(progressHistory.category);
let historyReadDisposed = false, historyReadGeneration = 0, historyReadStatus = null;
const completedHistoryRead = window.hubCreateTaskHistoryRead?.({ component: dv.component, changed: () => queueMicrotask(() => { if (!historyReadDisposed && root.isConnected) void refreshCompletedTaskHistory(); }) });
dv.component.register(() => { historyReadDisposed = true; historyReadGeneration++; });


// ---------- ACTIVITY SCROLL HEIGHT ----------

let recentActivityHeightFrame =
    null;


function syncRecentActivityHeight() {
    if (recent.classList.contains("hub-dashboard-panel") || recent.classList.contains("is-progress-expanded")) {
        historyGrid.style.removeProperty("height");
        return;
    }

    if (
        !recent.isConnected
    ) {
        return;
    }


    const panelRect =
        recent
            .getBoundingClientRect();


    const bodyRect = historyGrid.getBoundingClientRect();

    const panelStyle =
        getComputedStyle(
            recent
        );


    const bottomPadding =
        parseFloat(
            panelStyle.paddingBottom
        ) || 0;


    /*
     * Everything above recentBody —
     * title, toolbar, months and heatmap —
     * keeps its natural rendered height.
     *
     * History receives only the remaining
     * space below it.
     */
    const availableHeight =
        Math.max(
            0,
            (panelRect.bottom - bodyRect.top) /
                (panelRect.height / parseFloat(panelStyle.height) || 1) -
            bottomPadding - (parseFloat(panelStyle.borderBottomWidth) || 0)
        );


    historyGrid.style.height =
        `${Math.floor(
            availableHeight
        )}px`;
}


function scheduleRecentActivityHeight() {

    if (
        recentActivityHeightFrame !==
        null
    ) {

        cancelAnimationFrame(
            recentActivityHeightFrame
        );
    }


    recentActivityHeightFrame =
        requestAnimationFrame(
            () => {

                recentActivityHeightFrame =
                    null;

                syncRecentActivityHeight();
            }
        );
}


const recentActivityHeightObserver =
    new ResizeObserver(
        scheduleRecentActivityHeight
    );


recentActivityHeightObserver.observe(
    recent
);


recentActivityHeightObserver.observe(
    progressSection
);


recentActivityHeightObserver.observe(
    progressCalendar
);

dv.component.register(() => {
    recentActivityHeightObserver.disconnect();
    if (recentActivityHeightFrame !== null) cancelAnimationFrame(recentActivityHeightFrame);
});

scheduleRecentActivityHeight();

// ---------- PROGRESS WHEEL SCROLL ----------

let recentScrollTarget =
    recentBody.scrollTop;


let recentScrollFrame =
    null;


function stopRecentScrollAnimation() {

    if (
        recentScrollFrame !==
        null
    ) {

        cancelAnimationFrame(
            recentScrollFrame
        );

        recentScrollFrame =
            null;
    }


    recentScrollTarget =
        recentBody.scrollTop;
}


function animateRecentScroll() {

    const maxScroll =
        Math.max(
            0,

            recentBody.scrollHeight -
            recentBody.clientHeight
        );


    recentScrollTarget =
        Math.max(
            0,

            Math.min(
                maxScroll,
                recentScrollTarget
            )
        );


    const current =
        recentBody.scrollTop;


    const distance =
        recentScrollTarget -
        current;


    if (
        Math.abs(
            distance
        ) < 0.5
    ) {

        recentBody.scrollTop =
            recentScrollTarget;


        recentScrollFrame =
            null;

        return;
    }


    recentBody.scrollTop =
        current +
        distance * 0.22;


    recentScrollFrame =
        requestAnimationFrame(
            animateRecentScroll
        );
}


for (const body of progressHistory.bodies) body.addEventListener(
    "scroll",
    () => {
        if (body !== recentBody) return;

        /*
         * Native/manual scrolling keeps
         * our target synchronized.
         */
        if (
            recentScrollFrame ===
            null
        ) {

            recentScrollTarget =
                recentBody.scrollTop;
        }
    }
);


recent.addEventListener(
    "wheel",
    event => {
        if (recent.classList.contains("is-progress-expanded") || event.target.closest("select, button")) return;

        /*
         * Directly over history:
         * use native scrolling.
         *
         * Cancel any previous animation
         * so it cannot fight the browser.
         */
        if (
            event.target.closest(
                ".home-progress-activity-body"
            )
        ) {

            stopRecentScrollAnimation();

            return;
        }


        const maxScroll =
            Math.max(
                0,

                recentBody.scrollHeight -
                recentBody.clientHeight
            );


        if (
            maxScroll <= 0
        ) {
            return;
        }


        let delta =
            event.deltaY;


        if (
            event.deltaMode === 1
        ) {

            delta *= 16;

        } else if (
            event.deltaMode === 2
        ) {

            delta *=
                recentBody.clientHeight;
        }


        if (
            delta === 0
        ) {
            return;
        }


        const current =
            recentBody.scrollTop;


        /*
         * At the actual boundary, release
         * scrolling to the main page.
         */
        if (
            (
                delta < 0 &&
                current <= 0.5
            ) ||
            (
                delta > 0 &&
                current >=
                    maxScroll - 0.5
            )
        ) {

            stopRecentScrollAnimation();

            return;
        }


        event.preventDefault();


        /*
         * Beginning a new animation starts
         * from the actual scroll position.
         */
        if (
            recentScrollFrame ===
            null
        ) {

            recentScrollTarget =
                current;
        }


        recentScrollTarget =
            Math.max(
                0,

                Math.min(
                    maxScroll,

                    recentScrollTarget +
                    delta
                )
            );


        if (
            recentScrollFrame ===
            null
        ) {

            recentScrollFrame =
                requestAnimationFrame(
                    animateRecentScroll
                );
        }
    },
    {
        passive:
            false
    }
);

function displayProjectName(
    name
) {

    return String(name ?? "")
        .replace(
            /^(Book|MSc Thesis|Novel|Research|Poetry)\s*-\s*/i,
            ""
        );
}

function activityLocationParts(
    item,
    project
) {

    const parts =
        String(
            item?.path ?? ""
        )
            .split("/")
            .filter(Boolean);


    const folders =
        parts[0] === "Projects"
            ? parts.slice(2, -1)
            : [];


    return [
        displayProjectName(
            project?.name
        ),
        ...folders
    ]
        .filter(Boolean);
}


function resourceActivityLocationParts(
    item,
    resource
) {

    const parts =
        String(
            item?.path ?? ""
        )
            .split("/")
            .filter(Boolean);


    const rootParts =
        String(resource?.root ?? "")
            .split("/")
            .filter(Boolean);


    return [
        resource?.label,
        ...parts.slice(
            rootParts.length,
            -1
        )
    ]
        .filter(Boolean);
}

function activityIcon(action) {

    const icons = {
        created:
            "file",

        edited:
            "file-pen-line",

        renamed:
            "pencil-line",

        deleted:
            "trash-2",

        "project-created":
            "folder-plus",

        "project-renamed":
            "folder-pen",

        "project-deleted":
            "trash-2"
    };


    return icons[action]
        ?? "activity";
}


function renderRecentReports(recentBody) {
    const historyPager = recentBody.hubHistoryPager;
    historyPager.reset();

    recentBody.hubMarkdown?.clear();
    recentBody.empty();


    const visibleReports = progressReports.filter(report => Number.isInteger(report.score) && report.score >= 1 && report.score <= 4);


    if (
        visibleReports.length === 0
    ) {

        el(
            recentBody,
            "div",
            "home-empty",
            "No progress reports yet."
        );

        return;
    }


    historyPager.render(visibleReports, (report) => {

        const row =
            recentBody.createDiv({
                cls:
                    "home-progress-report-row"
            });


        const header =
            row.createDiv({
                cls:
                    "home-progress-report-header"
            });


        const icon =
            header.createSpan({
                cls:
                    "home-recent-action-icon is-progress-report"
            });


        window.hubSetIcon?.(
            icon,
            "clipboard-check"
        );


        el(
            header,
            "span",
            "home-progress-report-project",
            displayProjectName(
                report.projectName
            )
        );


        if (report.score !== null) {
            el(
                header,
                "span",
                "home-progress-report-score",
                `${report.score}/4`
            );
        }


        const summary = el(
            row,
            "div",
            "home-progress-report-summary" +
                (
                    report.summary
                        ? ""
                        : " is-empty"
                ),
            report.summary ||
                "No summary recorded."
        );
        if (report.summary) {
            const context = report.targetKind === "resource"
                ? resourceTypes.find(type => (type.id ?? type.resourceType) === report.resourceId)
                : projects.find(project => project.projectId === report.projectId);
            summary.classList.add("hub-report-reflection");
            void recentBody.hubMarkdown?.render(summary, report.summary,
                context?.path || context?.hubPath || "Home.md");
        }


        const reportTime =
            row.createDiv({
                cls:
                    "home-progress-report-time"
            });


        reportTime.title = Number.isFinite(report.timestamp)
            ? formatDateTime(moment(report.timestamp)) : formatDate(moment(report.date, "YYYY-MM-DD"));
        el(
            reportTime,
            "div",
            "home-recent-date",
            historyDate(moment(report.date, "YYYY-MM-DD"))
        );


        if (
            Number.isFinite(
                report.timestamp
            )
        ) {
            el(
                reportTime,
                "div",
                "home-recent-clock",
                formatTime(moment(report.timestamp))
            );
        }


        makeActionableRow(
            row,
            event => {
                window.hubOpenProgressEditor?.(
                    report.date,
                    report.targetKind === "resource"
                        ? {
                            kind: "resource",
                            id: report.resourceId
                        }
                        : {
                            kind: "project",
                            id: report.projectId
                        }
                );
            }
        );

    });
}


async function refreshCompletedTaskHistory(render = true) {
    const ticket = ++historyReadGeneration;
    if (historyReadDisposed || !root.isConnected) return;
    try {
        if (!completedHistoryRead) throw new Error("Recorded task History reader is unavailable.");
        const result = await completedHistoryRead.read(() => historyReadDisposed || ticket !== historyReadGeneration || !root.isConnected);
        if (!result || historyReadDisposed || !root.isConnected || ticket !== historyReadGeneration) return;
        const recovering = !!historyReadStatus;
        historyReadStatus?.remove(); historyReadStatus = null;
        completedTaskHistory = result.records;
        completedHistoryRead.accept(result);
        if (render && (result.changed || recovering)) {
            completedHistoryRead.preserve(progressHistory.body("tasks"), () => progressHistory.refresh("tasks"));
            scheduleRecentActivityHeight();
        }
    } catch (error) {
        if (historyReadDisposed || !root.isConnected || ticket !== historyReadGeneration) return;
        if (!historyReadStatus) historyReadStatus = progressHistory.body("tasks").parentElement.createDiv({ cls: "home-empty hub-progress-task-status", text: homeTaskRead?.availability?.() === "loading" ? "Loading task History..." : "Task History is temporarily unavailable. Existing History is retained." });
        historyReadStatus.setAttribute("role", "status"); historyReadStatus.setAttribute("data-task-history-status", "");
        if (homeTaskRead?.availability?.() !== "loading") console.error("Recorded task History read failed", error);
    }
}

function renderCompletedTaskHistory(recentBody) {
    const historyPager = recentBody.hubHistoryPager;
    if (historyReadStatus && completedTaskHistory.length === 0) return;
    historyPager.reset();

    recentBody.hubMarkdown?.clear();
    recentBody.empty();


    const items =
        [...completedTaskHistory]
            .sort(
                (a, b) =>
                    a.nativeHistory && a.timestamp === null ? (b.nativeHistory && b.timestamp === null ? 0 : 1) : b.nativeHistory && b.timestamp === null ? -1 : Number(b.timestamp) -
                    Number(a.timestamp)
            );


    if (items.length === 0) {

        el(
            recentBody,
            "div",
            "home-empty",
            "No task progress recorded."
        );

        return;
    }


    historyPager.render(items, (item) => {

        const row =
            recentBody.createDiv({
                cls:
                    "home-recent-row home-completed-task-row"
            });
        row.historyReadKey = item.historyReadKey;


        const info =
            row.createDiv({
                cls:
                    "home-recent-info"
            });


        const titleRow =
            info.createDiv({
                cls:
                    "home-recent-title-row"
            });


        const icon =
            titleRow.createSpan({
                cls:
                    "home-recent-action-icon " + (item.kind === "step" ? "is-step-progress" : "is-completed-task")
            });


        window.hubSetIcon?.(
            icon,
            item.kind === "step" ? "circle-check" : "square-check"
        );


        const progressText = item.kind === "step" ? `${item.parentText} \u00b7 ${item.text}` : item.text;
        const title = el(titleRow, "div", "home-recent-title", progressText);
        void recentBody.hubMarkdown?.render(title, progressText, item.path || item.projectPath || "Home.md");


        const resourceId =
            item.resourceType ??
            (
                String(item.projectId ?? "")
                    .startsWith("resource:")
                    ? String(item.projectId)
                        .slice("resource:".length)
                    : null
            );


        const resource =
            resourceTypes.find(item =>
                item.resourceType === resourceId ||
                item.id === resourceId
            );


        const project =
            resource
                ? null
                : projects.find(
                    project =>
                        project.projectId ===
                            item.projectId
                );


        const projectName =
            displayProjectName(
                item.nativeHistory ? (item.projectName ?? (item.nativeHistory.owner ? item.nativeHistory.owner.type + ": " + item.nativeHistory.owner.id : "Unassigned")) : resource?.label ??
                project?.name ??
                item.projectName
            );


        if (projectName) {

            const location =
                info.createDiv({
                    cls:
                        "home-recent-type"
                });


            location.setText(
                projectName
            );
        }


        const when =
            moment(
                item.timestamp
            );

        const time =
            row.createDiv({
                cls:
                    "home-recent-time"
            });


        if (item.nativeHistory && item.timestamp === null) {
            row.setAttribute("data-history-undated", "true"); time.title = "Completion time unavailable";
            el(time, "div", "home-recent-date", "Completion time unavailable");
        } else {
        time.title = formatDateTime(when);
        el(
            time,
            "div",
            "home-recent-date",
            historyDate(when)
        );


        el(
            time,
            "div",
            "home-recent-clock",
            formatTime(when)
        );
        }


        const file = item.nativeHistory ? null :
            app.vault
                .getAbstractFileByPath(
                    item.path
                );


        if (file || item.nativeHistory?.navigation.state === "available") {

            row.addClass(
                "home-recent-clickable"
            );


            makeActionableRow(
                row,
                async () => {

                    const target = await completedHistoryRead.reveal(item);
                    if (!item.nativeHistory && target) await openFileFromHome(target.path);
                }
            );
        }
    });
}


function renderActiveProgressView() {
    for (const key of ["reports", "activity", "tasks", "plans", "oaths"]) progressHistory.refresh(key);
    scheduleRecentActivityHeight();
}

function renderRecentActivity(recentBody) {
    const historyPager = recentBody.hubHistoryPager;
    historyPager.reset();

    recentBody.hubMarkdown?.clear();
    recentBody.empty();


    const visibleItems =
        recentItems
            .map(item => {

                const isProjectEvent =
                    item.action
                        ?.startsWith(
                            "project-"
                        );


                const isResourceItem = historyKind(item) === "resource";


                const resourceId =
                    item.resourceType ??
                    (
                        String(item.projectId ?? "")
                            .startsWith("resource:")
                            ? String(item.projectId)
                                .slice("resource:".length)
                            : null
                    );


                const resource =
                    resourceTypes.find(resource =>
                        resource.id === resourceId ||
                        resource.resourceType === resourceId
                    ) ?? null;


                const project =
                    isResourceItem
                        ? null
                        : projects.find(
                            project =>
                                item.projectId === project.projectId ||
                                item.path ===
                                    project.sourcePath ||
                                item.path ===
                                    project.path ||
                                item.path?.startsWith(
                                    `${project.sourceRoot}/`
                                ) ||
                                item.path?.startsWith(
                                    `${project.root}/`
                                )
                        ) ?? null;


                return {
                    item,
                    project,
                    resource,
                    isProjectEvent
                };
            })
            .sort(
                (a, b) =>
                    Number(
                        b.item.timestamp
                    ) -
                    Number(
                        a.item.timestamp
                    )
            )
            ;

    if (
        visibleItems.length === 0
    ) {

        el(
            recentBody,
            "div",
            "home-empty",
            "No recent activity."
        );

        return;
    }


    historyPager.render(visibleItems, ({
            item,
            project,
            resource,
            isProjectEvent
        }) => {

        const row =
            recentBody.createDiv({
                cls:
                    "home-recent-row"
            });


        const info =
            row.createDiv({
                cls:
                    "home-recent-info"
            });


        let title;


        switch (item.action) {

            case "created":
                title =
                    `Created "${item.title}"`;
                break;


            case "edited":
                title =
                    `Edited "${item.title}"`;
                break;


            case "deleted":
                title =
                    `Deleted "${item.title}"`;
                break;


            case "renamed":
                title =
                    `Renamed "${item.oldTitle}" to "${item.title}"`;
                break;

            case "project-created":
                title =
                    `Created project "${displayProjectName(
                        item.title
                    )}"`;
                break;


            case "project-renamed":
                title =
                    `Renamed project "${displayProjectName(
                        item.oldTitle
                    )}" to "${displayProjectName(
                        item.title
                    )}"`;
                break;


            case "project-deleted":
                title =
                    `Deleted project "${displayProjectName(
                        item.title
                    )}"`;
                break;

            default:
                title =
                    item.title;
        }


    const titleRow =
        info.createDiv({
            cls:
                "home-recent-title-row"
        });


    const icon =
        titleRow.createSpan({
            cls:
                `home-recent-action-icon is-${item.action}`
        });


    window.hubSetIcon?.(
        icon,
        activityIcon(
            item.action
        )
    );


    el(
        titleRow,
        "span",
        "home-recent-title",
        title
    );

        if (
            !isProjectEvent &&
            (project || resource || item.project || item.projectName)
        ) {

            const breadcrumb =
                info.createDiv({
                    cls:
                        "home-recent-type home-recent-breadcrumb"
                });


            const parts =
                resource
                    ? resourceActivityLocationParts(
                        item,
                        resource
                    )
                    : project ? activityLocationParts(item, project)
                        : [item.projectName || item.project];


            parts.forEach(
                (part, index) => {

                    breadcrumb.createSpan({
                        cls:
                            "home-recent-breadcrumb-part" +
                            (
                                index === 0
                                    ? " is-project"
                                    : ""
                            ),

                        text:
                            part
                    });


                    if (
                        index <
                        parts.length - 1
                    ) {

                        const separator =
                            breadcrumb.createSpan({
                                cls:
                                    "home-recent-breadcrumb-separator"
                            });


                        window.hubSetIcon?.(
                            separator,
                            "chevron-right"
                        );
                    }
                }
            );
        }

        const timestamp =
            row.createDiv({
                cls:
                    "home-recent-time"
            });


        const when =
            moment(
                item.timestamp
            );


        timestamp.title = formatDateTime(when);
        el(
            timestamp,
            "div",
            "home-recent-date",
                historyDate(when)
        );


        el(
            timestamp,
            "div",
            "home-recent-clock",
            formatTime(when)
        );


        /*
         * Deleted files cannot be opened.
         */

        const isDeleted =
            item.action === "deleted" ||
            item.action ===
                "project-deleted";


        if (!isDeleted) {

            const openPath =
                isProjectEvent &&
                project
                    ? project.path
                    : item.path;


            const file =
                app.vault
                    .getAbstractFileByPath(
                        openPath
                    );


            if (file) {

                row.addClass(
                    "home-recent-clickable"
                );


                makeActionableRow(
                    row,
                    async () => {

                        await openFileFromHome(
                            openPath
                        );
                    }
                );
            }
        }
    });
}

root.addEventListener(
    "hub-activity-changed",
    () => {

        recentItems =
            window
                .hubGetActivityLog?.()
            ?? [];


        progressHistory.refresh("activity");
    }
);








async function loadTaskData(render = true) {
    const ticket = ++homeTaskGeneration;
    if (homeTaskDisposed || !root.isConnected) return;
    if (deferHomeTaskInteraction()) return;
    if (upcomingBody.hubTaskUi?.defer(() => { void loadTaskData(render); })) return;
    // Keep the existing owner objects: status/delete handlers update them in
    // place. Resolve relocated roots before assigning tasks to their owners.
    for (const owner of [...projects, ...resourceTypes]) {
        owner.path = owner.path;
        owner.root = owner.root;
    }
    try {
        if (!homeTaskRead) throw new Error("Home task reader is unavailable.");
        const result = await homeTaskRead.read();
        if (!result || homeTaskDisposed || !root.isConnected || ticket !== homeTaskGeneration) return;
        if (deferHomeTaskInteraction()) return;
        if (upcomingBody.hubTaskUi?.defer(() => { void loadTaskData(render); })) return;
        const stateChanged = homeTaskCountComplete !== (result.countComplete !== false) || homeTaskLoading !== (result.availability === "loading");
        homeTaskCountComplete = result.countComplete !== false; homeTaskLoading = result.availability === "loading";
        homeTaskStatus?.remove(); homeTaskStatus = null;
        if (!homeTaskCountComplete && result.items.length) {
            const loading = result.owners?.filter(owner => owner.availability === "loading").length ?? 0;
            const unavailable = result.owners?.filter(owner => owner.availability === "unavailable").length ?? 0;
            homeTaskStatus = upcoming.createDiv({ cls: "home-empty", text: loading || unavailable
                ? `Showing available tasks. ${loading ? loading + (loading === 1 ? " workspace loading." : " workspaces loading.") : ""} ${unavailable ? unavailable + (unavailable === 1 ? " workspace unavailable." : " workspaces unavailable.") : ""}`.trim()
                : "Refreshing tasks. The list is incomplete." });
            homeTaskStatus.setAttribute("role", "status");
        }
        if (result.changed) {
            projectTasks = result.items.filter(item => item.owner.contextKind !== "resource");
            resourceTasks = result.items.filter(item => item.owner.contextKind === "resource");
            homeTaskRead.accept(result.items);
        }
        if (render && (result.changed || stateChanged)) renderTaskContext();
    } catch (error) {
        if (homeTaskDisposed || !root.isConnected || ticket !== homeTaskGeneration) return;
        homeTaskLoading = homeTaskRead?.availability?.() === "loading";
        if (homeTaskRead?.availability) { homeTaskCountComplete = false; homeTaskCount = null; if (typeof homeContext !== "undefined") homeContext.setText("Welcome back."); }
        if ([...projectTasks, ...resourceTasks].length && !homeTaskStatus) homeTaskStatus = upcoming.createDiv({ cls: "home-empty", text: homeTaskLoading ? "Loading tasks..." : "Tasks are temporarily unavailable. Existing tasks are retained." });
        homeTaskStatus?.setAttribute("role", "status");
        if (render) renderTaskContext();
        if (!homeTaskLoading) console.error("Home task read failed", error);
    }
}

async function loadSecondaryData() {
    if (homeTaskDisposed || !root.isConnected) return;
    // Independent panels must not queue behind native admission or task reads.
    void loadTaskData();

    recentItems =
        window.hubGetActivityLog?.()
        ?? [];

    progressReports =
        getCombinedProgressReports();

    renderActiveProgressView();
    void refreshCompletedTaskHistory();
}


function homeTaskItems() {
    const relevance = window.hubPlan?.relevance?.snapshot;
    return [...projectTasks.filter(item => isActiveProject(item.owner) ||
        (!item.owner.deleted && relevance?.task(item.task))), ...resourceTasks];
}

function renderTaskContext(refreshExpanded = true) {
    const homeTasks = homeTaskItems();
    homeTaskCount = homeTaskCountComplete ? (window.hubTaskGroups?.(homeTasks).active ?? homeTasks.filter(item => !item.task.completed)).length : null;


    if (!homeTaskCountComplete && typeof homeContext !== "undefined") homeContext.setText("Welcome back.");
    else updateHomeContext();


    renderTasksToDo(homeTasks);
    if (refreshExpanded) expandedTasks?.render();
}

function renderActiveContext() {
    renderTaskContext();
    renderActiveProgressView();
}

// Subscribe before the final capture, so metadata becoming ready during this
// render cannot strand Home with an empty Project/owner snapshot.
function refreshHomeProjects() {
    if (homeTaskDisposed || !root.isConnected || !window.hubGetHomeProjects) return;
    const records = homeProjectRecords();
    const fields = ["projectId", "path", "root", "name", "status", "categoryId"];
    const before = JSON.stringify(projects.map(project => fields.map(key => project[key])));
    const next = records.map(record => {
        const existing = projects.find(project => project.projectId === record.projectId);
        return existing ? Object.assign(existing, record) : record;
    });
    if (before === JSON.stringify(next.map(project => fields.map(key => project[key])))) return;
    projects.splice(0, projects.length, ...next);
    renderProjects(currentProjectStatus);
    renderProjectTabCounts();
    renderActiveContext();
    void loadTaskData();
}
if (window.hubGetHomeProjects && app.metadataCache?.on) {
    dv.component.registerEvent(app.metadataCache.on("resolved", refreshHomeProjects));
    dv.component.registerEvent(app.metadataCache.on("changed", file => {
        if (projects.some(project => project.path === file.path)
            || app.metadataCache.getFileCache(file)?.frontmatter?.type === "project") refreshHomeProjects();
    }));
}
renderTaskContext();
frame.beforePaint(() => {
    if (!homeTaskRead) return;
    expandedTasks = window.hubMountExpandedTasks?.({
        panel: upcoming, compactBody: upcomingBody, signal: frame.signal, grouping: taskGrouping.state, groupButton: taskGrouping.button,
        readItems: homeTaskItems,
        availability: () => homeTaskCountComplete ? "current" : homeTaskLoading ? "loading" : "unavailable",
        reader: homeTaskRead, onEdit: reconcileHomeTaskEdit, onDisclosure: () => renderTaskContext(false)
    });
});
frame.beforePaint(() => {
    let plansRoot;
    if (window.hubPlan?.mountPlans) {
        plansRoot = glance.createDiv({ attr: { hidden: "" } });
        plans = window.hubPlan.mountPlans(plansRoot, plansLifecycle, plansButton);
    }
    panelExpansion = window.hubMountExpansionHost?.({
    host: grid,
    signal: frame.signal,
    stateOwner: dv.container,
    panels: [
        { element: calendar, header: calendarHeader, title: "Calendar", icon: "calendar-days",
            center: dashboardCalendar.center, scrollOwners: [dashboardCalendar.scroll] },
        { element: glance, header: focusHeader, title: "Plan", icon: "goal", actions: [addPlanButton],
            center: plansButton,
            transitionBodies: plansRoot && { compact: focusBody, expanded: plansRoot },
            onExpandedChange: active => {
                if (!plans) return;
                focusBody.hidden = active;
                plans.setVisible(active);
            } },
        { element: upcoming, header: upcomingHeader, title: "Tasks", icon: "list-todo",
            actions: [taskGrouping.button, addTaskButton], scrollOwners: [upcomingBody],
            transitionBodies: expandedTasks && { compact: upcomingBody, expanded: expandedTasks.host },
            onExpandedChange: active => expandedTasks?.setExpanded(active) },
        { element: projectPanel, header: projectTabs, title: "Workspaces", icon: "folder-kanban",
            navigationLabel: "Projects",
            center: projectStatuses.group, actions: [sortButton, addProject], scrollOwners: [workspacesBody, projectGrid],
            onLayout: () => { cancelProjectCardDrag?.(); stopProjectEdgeScroll(); updateProjectOverflowIndicators(); } },
        { element: recent, header: progressHeader, title: "Progress", icon: "rocket", actions: [reportAction],
            onExpandedChange: active => progressHistory.setExpanded(active), onLayout: scheduleRecentActivityHeight }
    ]
    });
    syncRecentActivityHeight();
});
frame.defer(() => { refreshHomeProjects(); void loadSecondaryData(); });
frame.commit();
window.hubEnterDashboard?.(root);
