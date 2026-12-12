
let categoriesData = [];
let allLists = [];
let selectedPath = [];

const expandedCategories = new Set();

const content = document.getElementById("content");
const categories = document.getElementById("categories");
const search = document.getElementById("search");
const resetCopied = document.getElementById("resetCopied");

const pastePiHoleButton = document.getElementById("pastePiHole");
const clearPiHoleButton = document.getElementById("clearPiHole");
const piholeStatus = document.getElementById("piholeStatus");

const openPiHolePopup = document.getElementById("openPiHolePopup");
const piholePopup = document.getElementById("piholePopup");

const showMissingPiHole = document.getElementById("showMissingPiHole");
const missingPiHoleContainer = document.getElementById("missingPiHoleContainer");
const missingPiHoleList = document.getElementById("missingPiHoleList");


// ==========================================
// PI-HOLE POPUP
// ==========================================

if (openPiHolePopup && piholePopup) {

    openPiHolePopup.addEventListener("click", () => {

        const isOpen = !piholePopup.hidden;

        piholePopup.hidden = isOpen;

        openPiHolePopup.setAttribute(
            "aria-expanded",
            String(!isOpen)
        );

    });

    document.addEventListener("click", (event) => {

        if (
            !piholePopup.contains(event.target) &&
            !openPiHolePopup.contains(event.target)
        ) {

            piholePopup.hidden = true;

            openPiHolePopup.setAttribute(
                "aria-expanded",
                "false"
            );

        }

    });

    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {

            piholePopup.hidden = true;

            openPiHolePopup.setAttribute(
                "aria-expanded",
                "false"
            );

        }

    });

}


// ==========================================
// PI-HOLE STORAGE
// ==========================================

function loadPiHoleUrls() {

    try {

        const saved = JSON.parse(
            localStorage.getItem("piHoleUrls") || "[]"
        );

        return new Set(
            Array.isArray(saved) ? saved : []
        );

    } catch {

        return new Set();

    }

}

let piHoleUrls = loadPiHoleUrls();


function normalizeUrl(value) {

    if (typeof value !== "string" || !value.trim()) {
        return "";
    }

    try {

        const url = new URL(value.trim());

        if (!["http:", "https:"].includes(url.protocol)) {
            return "";
        }

        url.hash = "";

        if (url.pathname.length > 1) {
            url.pathname = url.pathname.replace(/\/+$/, "");
        }

        return url.href;

    } catch {

        return "";

    }

}


function extractPiHoleUrls(text) {

    const matches =
        text.match(/https?:\/\/[^\s<>"']+/gi) || [];

    return matches
        .map(url => url.replace(/[),.;\]}]+$/g, ""))
        .map(normalizeUrl)
        .filter(Boolean);

}


function savePiHoleUrls() {

    localStorage.setItem(
        "piHoleUrls",
        JSON.stringify([...piHoleUrls])
    );

}


function isInPiHole(url) {

    const normalized = normalizeUrl(url);

    return normalized !== "" &&
        piHoleUrls.has(normalized);

}


// ==========================================
// MISSING PI-HOLE LISTS
// ==========================================

function resetMissingPiHole() {

    if (missingPiHoleList) {
        missingPiHoleList.replaceChildren();
    }

    if (missingPiHoleContainer) {
        missingPiHoleContainer.hidden = true;
    }

    if (showMissingPiHole) {
        showMissingPiHole.hidden = true;
        showMissingPiHole.textContent = "Show not found";
    }

}


function displayMissingPiHole(missingUrls) {

    if (
        !showMissingPiHole ||
        !missingPiHoleContainer ||
        !missingPiHoleList
    ) {
        return;
    }

    missingPiHoleList.replaceChildren();

    missingUrls.forEach(url => {

        const li = document.createElement("li");

        li.textContent = url;

        missingPiHoleList.appendChild(li);

    });

    showMissingPiHole.hidden = missingUrls.length === 0;
    missingPiHoleContainer.hidden = true;

    showMissingPiHole.textContent = "Show not found";

}


if (
    showMissingPiHole &&
    missingPiHoleContainer
) {

    showMissingPiHole.addEventListener("click", () => {

        const isHidden = missingPiHoleContainer.hidden;

        missingPiHoleContainer.hidden = !isHidden;

        showMissingPiHole.textContent = isHidden
            ? "Hide not found"
            : "Show not found";

    });

}


// ==========================================
// PASTE PI-HOLE LISTS
// ==========================================

if (pastePiHoleButton && piholeStatus) {

    pastePiHoleButton.addEventListener("click", async () => {

        let clipboardText = "";

        // Try Clipboard API first
        if (navigator.clipboard && window.isSecureContext) {
            try {
                clipboardText = await navigator.clipboard.readText();
            } catch (error) {
                console.warn("Clipboard API failed:", error);
            }
        }

        // iOS fallback
        if (!clipboardText) {
            clipboardText = prompt(
                "Paste your Pi-hole Lists page contents here:"
            ) || "";
        }

        if (!clipboardText.trim()) {
            piholeStatus.textContent = "Your clipboard is empty.";
            resetMissingPiHole();
            return;
        }

        const extractedUrls = extractPiHoleUrls(clipboardText);

        if (extractedUrls.length === 0) {
            piholeStatus.textContent =
                "No URLs found. Copy the contents of your Pi-hole Lists page.";

            resetMissingPiHole();
            return;
        }

        piHoleUrls = new Set(extractedUrls);

        savePiHoleUrls();

        const websiteUrls = new Set(
            allLists
                .map(list => normalizeUrl(list.url))
                .filter(Boolean)
        );

        const missingUrls = [...piHoleUrls].filter(
            url => !websiteUrls.has(url)
        );

        const matchingCount =
            piHoleUrls.size - missingUrls.length;

        piholeStatus.textContent =
            `${matchingCount} of your ${piHoleUrls.size} blocklists found on this website.`;

        displayMissingPiHole(missingUrls);

        renderLists();

    });

}


// ==========================================
// CLEAR PI-HOLE LISTS
// ==========================================

if (clearPiHoleButton && piholeStatus) {

    clearPiHoleButton.addEventListener("click", () => {

        piHoleUrls.clear();

        localStorage.removeItem("piHoleUrls");

        piholeStatus.textContent = "";

        resetMissingPiHole();

        renderLists();

    });

}


// ==========================================
// COPIED STORAGE
// ==========================================

function getCopiedLists() {

    try {

        return JSON.parse(
            localStorage.getItem("copiedLists") || "[]"
        );

    } catch {

        return [];

    }

}


function saveCopiedLists(lists) {

    localStorage.setItem(
        "copiedLists",
        JSON.stringify(lists)
    );

}


// ==========================================
// LOAD JSON
// ==========================================

async function loadLists() {

    try {

        const response = await fetch("lists.json");

        if (!response.ok) {
            throw new Error(
                `Could not load lists.json (${response.status})`
            );
        }

        categoriesData = await response.json();

        if (!Array.isArray(categoriesData)) {
            throw new Error(
                "lists.json must contain a JSON array"
            );
        }

        // Load credits from the first object.
        const creditsList = document.getElementById("creditsList");

        if (creditsList) {

            const sources = categoriesData[0]?.sources ?? [];

            creditsList.replaceChildren();

            if (sources.length === 0) {

                creditsList.textContent = "No sources available.";

            } else {

                sources.forEach(source => {

                    console.log("Credit source:", source.name, source.url);

                    const li = document.createElement("li");
                    const link = document.createElement("a");

                    link.href = source.url;
                    link.textContent = source.name;
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";

                    li.appendChild(link);

                    if (source.type) {
                        li.append(` (${source.type})`);
                    }

                    creditsList.appendChild(li);

                });

            }

        }

        // Exclude the credits object from category processing.
        const categoryData = categoriesData.slice(1);

        allLists = [];

        collectLists(categoryData);

        renderCategories();
        renderLists();

        // Refresh missing URLs if Pi-hole data was already saved.
        if (piHoleUrls.size > 0) {

            const websiteUrls = new Set(
                allLists
                    .map(list => normalizeUrl(list.url))
                    .filter(Boolean)
            );

            const missingUrls = [...piHoleUrls].filter(
                url => !websiteUrls.has(url)
            );

            const matchingCount =
                piHoleUrls.size - missingUrls.length;

            if (piholeStatus) {
                piholeStatus.textContent =
                    `${matchingCount} of your ${piHoleUrls.size} blocklists found on this website.`;
            }

            displayMissingPiHole(missingUrls);

        }

        updateSidebarHeight();

    } catch (error) {

        content.replaceChildren();

        const message = document.createElement("div");

        message.className = "error";

        message.textContent =
            "Error loading blocklists: " + error.message;

        content.appendChild(message);

        console.error("loadLists error:", error);

    }

}


// ==========================================
// COLLECT ALL LISTS
// ==========================================

function collectLists(nodes, parentPath = []) {

    nodes.forEach(node => {

        const currentPath = [
            ...parentPath,
            node.name
        ];

        (node.lists || []).forEach(list => {

            allLists.push({
                ...list,
                categoryPath: currentPath
            });

        });

        if (node.subcategories) {

            collectLists(
                node.subcategories,
                currentPath
            );

        }

    });

}


// ==========================================
// FIND CATEGORY BY PATH
// ==========================================

function findCategoryByPath(path) {

    let nodes = categoriesData;
    let category = null;

    for (const name of path) {

        category = nodes.find(
            node => node.name === name
        );

        if (!category) {
            return null;
        }

        nodes = category.subcategories || [];

    }

    return category;

}


// ==========================================
// CREATE CATEGORY DESCRIPTION
// ==========================================

function createCategoryDescription(category) {

    if (!category?.description && !category?.notice) {
        return null;
    }

    const paragraph = document.createElement("p");

    paragraph.className = "category-description";

    if (category.description) {
        paragraph.textContent = category.description;
    }

    if (category.notice) {

        const notice = document.createElement("span");

        notice.className = "category-warning";
        notice.textContent = category.notice;

        paragraph.append(
            document.createTextNode(
                category.description ? " " : ""
            ),
            notice
        );

    }

    return paragraph;

}


// ==========================================
// CATEGORY SELECTION
// ==========================================

function selectCategory(path) {

    selectedPath = path;

    for (let i = 1; i < path.length; i++) {

        expandedCategories.add(
            JSON.stringify(path.slice(0, i))
        );

    }

    renderCategories();
    renderLists();

}


// ==========================================
// SIDEBAR
// ==========================================

function renderCategories() {

    categories.replaceChildren();

    const allButton = document.createElement("button");

    allButton.textContent = "All";

    allButton.className =
        selectedPath.length === 0 ? "active" : "";

    allButton.addEventListener("click", () => {
        selectCategory([]);
    });

    categories.appendChild(allButton);

    renderMenuItems(
        categoriesData.slice(1),
        categories,
        []
    );

}

function renderMenuItems(nodes, parent, parentPath) {

    nodes.forEach(node => {

        const path = [
            ...parentPath,
            node.name
        ];

        const pathKey = JSON.stringify(path);

        const item = document.createElement("div");

        item.className = "menu-item";

        const row = document.createElement("div");

        row.className = "menu-row";

        const selectButton =
            document.createElement("button");

        selectButton.className = "menu-select";
        selectButton.textContent = node.name;

        if (JSON.stringify(selectedPath) === pathKey) {
            selectButton.classList.add("active");
        }

        selectButton.addEventListener("click", () => {
            selectCategory(path);
        });

        row.appendChild(selectButton);

        const children = node.subcategories || [];

        if (children.length > 0) {

            const arrow = document.createElement("button");

            arrow.className = "menu-arrow";

            const expanded =
                expandedCategories.has(pathKey);

            arrow.textContent = expanded ? "▾" : "▸";

            arrow.setAttribute(
                "aria-label",
                expanded
                    ? "Collapse category"
                    : "Expand category"
            );

            arrow.setAttribute(
                "aria-expanded",
                String(expanded)
            );

            arrow.addEventListener("click", () => {

                if (expanded) {
                    expandedCategories.delete(pathKey);
                } else {
                    expandedCategories.add(pathKey);
                }

                renderCategories();

            });

            row.appendChild(arrow);

        }

        item.appendChild(row);

        if (
            children.length > 0 &&
            expandedCategories.has(pathKey)
        ) {

            const submenu = document.createElement("div");

            submenu.className = "menu-level";

            renderMenuItems(
                children,
                submenu,
                path
            );

            item.appendChild(submenu);

        }

        parent.appendChild(item);

    });

}


// ==========================================
// RENDER BLOCKLISTS
// ==========================================

function renderLists() {

    const query = search.value.trim().toLowerCase();

    const copiedLists = getCopiedLists();

    const filtered = allLists.filter(list => {

        const matchesCategory =
            selectedPath.length === 0 ||
            selectedPath.every(
                (part, index) => list.categoryPath[index] === part
            );

        const queryLower = query.trim().toLowerCase();

        const shouldIgnoreDomain =
            !["domain", "domains"].includes(queryLower);

        const cleanText = (value) => {
            const text = (value || "").toLowerCase();

            return shouldIgnoreDomain
                ? text.replace(/\bdomains?\b/gi, " ")
                : text;
        };

        const name = cleanText(list.name);
        const description = cleanText(list.description);
        const categoryPath = cleanText(
            (list.categoryPath || []).join(" ")
        );

        const matchesSearch =
            !queryLower ||
            name.includes(queryLower) ||
            description.includes(queryLower) ||
            categoryPath.includes(queryLower);

        return matchesCategory && matchesSearch;
    });

    content.replaceChildren();

    const heading = document.createElement("h2");

    heading.textContent = selectedPath.length
        ? selectedPath[selectedPath.length - 1]
        : "All blocklists";

    content.appendChild(heading);

    if (selectedPath.length > 0) {

        const selectedCategory =
            findCategoryByPath(selectedPath);

        const categoryDescription =
            createCategoryDescription(selectedCategory);

        if (categoryDescription) {
            content.appendChild(categoryDescription);
        }

    }

    const count = document.createElement("p");

    count.className = "result-count";
    count.textContent = `${filtered.length} blocklists`;

    content.appendChild(count);

    if (filtered.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty";
        empty.textContent = "No blocklists found.";

        content.appendChild(empty);

        return;

    }

    const groups = new Map();

    filtered.forEach(list => {

        const groupName = list.categoryPath.join(" / ");

        if (!groups.has(groupName)) {
            groups.set(groupName, []);
        }

        groups.get(groupName).push(list);

    });

    groups.forEach((lists, groupName) => {

        const section = document.createElement("section");

        section.className = "category";

        if (groups.size > 1) {

            const groupHeading =
                document.createElement("h3");

            groupHeading.textContent = groupName;

            section.appendChild(groupHeading);

            const groupCategory =
                findCategoryByPath(lists[0].categoryPath);

            const groupDescription =
                createCategoryDescription(groupCategory);

            if (groupDescription) {
                section.appendChild(groupDescription);
            }

        }

        lists.forEach(list => {

            const card = document.createElement("div");

            card.className = "list";


            // COPIED STATUS

            const isCopied =
                copiedLists.includes(list.url);

            if (isCopied) {

                card.classList.add("is-copied");

                const removeCopied =
                    document.createElement("button");

                removeCopied.className = "copied-remove";
                removeCopied.type = "button";
                removeCopied.textContent = "×";

                removeCopied.setAttribute(
                    "aria-label",
                    "Remove copied status"
                );

                removeCopied.addEventListener("click", () => {

                    const saved = getCopiedLists().filter(
                        url => url !== list.url
                    );

                    saveCopiedLists(saved);

                    renderLists();

                });

                card.appendChild(removeCopied);

            }


            // TITLE

            const title = document.createElement("h3");

            title.textContent =
                list.name || "Unnamed list";


            // COPIED BADGE

            if (isCopied) {

                const indicator =
                    document.createElement("span");

                indicator.className = "copied-indicator";
                indicator.textContent = "✓ Copied";

                title.appendChild(indicator);

            }


            // PI-HOLE BADGE

            if (isInPiHole(list.url)) {

                const addedBadge =
                    document.createElement("span");

                addedBadge.className = "already-added";
                addedBadge.textContent = "✓ Already added";

                title.appendChild(addedBadge);

            }


            // DESCRIPTION

            const description =
                document.createElement("p");

            description.textContent =
                list.description || "";


            // ORIGINAL LINK

            const link = document.createElement("a");

            link.href = list.url || "#";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "View list";

            // POPUP

            const popup = document.createElement("div");

            const popupId =
                `list-popup-${allLists.indexOf(list)}`;

            popup.id = popupId;
            popup.popover = "hint";
            popup.className = "list-popup";

            const popupUrl = document.createElement("p");

            popupUrl.className = "popup-url";
            popupUrl.textContent =
                list.url || "No URL available";

            popup.append(popupUrl);


            // POPUP POSITIONING

            link.addEventListener("mouseenter", (e) => {

                popup.style.left = `${e.clientX}px`;
                popup.style.top = `${e.clientY - 40}px`;

                popup.showPopover();

            });

            link.addEventListener("mousemove", (e) => {

                popup.style.left = `${e.clientX}px`;
                popup.style.top = `${e.clientY - 40}px`;

            });

            link.addEventListener("mouseleave", () => {

                popup.hidePopover();

            });


        // COPY BUTTON

        const copy = document.createElement("button");

        copy.type = "button";
        copy.textContent = "Copy URL";

        copy.addEventListener("click", async () => {
            if (!list.url) return;

            copy.textContent = "Copying...";

            let success = false;

            // Modern Clipboard API
            if (navigator.clipboard && window.isSecureContext) {
                try {
                    await navigator.clipboard.writeText(list.url);
                    success = true;
                } catch (error) {
                    console.warn("Clipboard API failed:", error);
                }
            }

            // iOS fallback
            if (!success) {
                const textarea = document.createElement("textarea");

                textarea.value = list.url;
                textarea.readOnly = true;

                document.body.appendChild(textarea);

                textarea.focus();
                textarea.select();
                textarea.setSelectionRange(0, textarea.value.length);

                try {
                    success = document.execCommand("copy");
                } catch (error) {
                    console.error("Copy failed:", error);
                }

                textarea.remove();
            }

            // Show error if copying failed
            if (!success) {
                copy.textContent = "Copy failed";

                setTimeout(() => {
                    copy.textContent = "Copy URL";
                }, 2500);

                return;
            }

            // Save copied status
            const saved = getCopiedLists();

            if (!saved.includes(list.url)) {
                saved.push(list.url);
            }

            saveCopiedLists(saved);

            renderLists();
        });


            // APPEND CARD CONTENT

            card.append(
                title,
                description,
                link,
                popup,
                copy
            );

            section.appendChild(card);

        });

        content.appendChild(section);

    });

}


// ==========================================
// RESET COPIED STATUS
// ==========================================

if (resetCopied) {

    resetCopied.addEventListener("click", () => {

        localStorage.removeItem("copiedLists");

        renderLists();

    });

}


// ==========================================
// FIX SIDEBAR HEIGHT
// ==========================================

const sidebar = document.querySelector(".sidebar");
const toolbar = document.querySelector(".toolbar");

function updateSidebarHeight() {

    if (!sidebar) return;

    if (window.innerWidth <= 650) {

        sidebar.style.height = "";
        sidebar.style.maxHeight = "";

        return;

    }

    const sidebarTop =
        sidebar.getBoundingClientRect().top;

    const availableHeight =
        window.innerHeight - Math.max(0, sidebarTop);

    sidebar.style.height = `${availableHeight}px`;
    sidebar.style.maxHeight = `${availableHeight}px`;

}

window.addEventListener(
    "resize",
    updateSidebarHeight
);

window.addEventListener(
    "scroll",
    updateSidebarHeight,
    { passive: true }
);

if (
    "ResizeObserver" in window &&
    toolbar &&
    sidebar
) {

    const resizeObserver =
        new ResizeObserver(updateSidebarHeight);

    resizeObserver.observe(toolbar);
    resizeObserver.observe(sidebar);

}

updateSidebarHeight();


// ==========================================
// SEARCH
// ==========================================

if (search) {
    search.addEventListener("input", renderLists);
}

/* ==========================================
   CREDITS POPUP
========================================== */

const creditsButton = document.getElementById("openCredits");
const creditsPopup = document.getElementById("creditsPopup");

if (creditsButton && creditsPopup) {

    // Toggle popup
    creditsButton.addEventListener("click", (event) => {
        event.stopPropagation();

        const isOpen = !creditsPopup.hidden;

        creditsPopup.hidden = isOpen;
        creditsButton.setAttribute("aria-expanded", String(!isOpen));
    });

    // Close when clicking outside
    document.addEventListener("click", (event) => {
        if (
            !creditsPopup.contains(event.target) &&
            !creditsButton.contains(event.target)
        ) {
            creditsPopup.hidden = true;
            creditsButton.setAttribute("aria-expanded", "false");
        }
    });

    // Close with Escape
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            creditsPopup.hidden = true;
            creditsButton.setAttribute("aria-expanded", "false");
        }
    });
}


// ==========================================
// INITIALIZE
// ==========================================


loadLists();

