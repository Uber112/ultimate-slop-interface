import {english} from '../english.mjs';
const MODULE_ID = "ultimate-slop-interface";
const OVERLAY_ID = "aqd-overlay";
const MAX_RECENT = 20;

class AftermathQuickDirectories {
  constructor() {
    this.tab = "actors";
    this.folder = "all";
    this.query = "";
    this.overlay = null;
    this.draggedDocument = null;
    this._refreshTimer = null;
  }

  init() {
    game.settings.register(MODULE_ID, "favorites", {
      scope: "client",
      config: false,
      type: Object,
      default: { Actor: [], Scene: [], Item: [] }
    });

    game.settings.register(MODULE_ID, "recent", {
      scope: "client",
      config: false,
      type: Object,
      default: { Actor: [], Scene: [], Item: [] }
    });

    game.settings.register(MODULE_ID, "viewMode", {
      scope: "client",
      config: false,
      type: String,
      default: "grid"
    });

    game.settings.register(MODULE_ID, "actorTileSize", {
      scope: "client",
      config: false,
      type: Number,
      default: 130
    });

    game.settings.register(MODULE_ID, "sceneTileSize", {
      scope: "client",
      config: false,
      type: Number,
      default: 210
    });

    game.settings.register(MODULE_ID, "itemTileSize", {
      scope: "client",
      config: false,
      type: Number,
      default: 130
    });

    game.settings.register(MODULE_ID, "lastTab", {
      scope: "client",
      config: false,
      type: String,
      default: "actors"
    });

    game.settings.register(MODULE_ID, "collapsedFolders", {
      scope: "client",
      config: false,
      type: Object,
      default: { Actor: [], Scene: [], Item: [] }
    });

    game.settings.register(MODULE_ID, "sidebarWidths", {
      scope: "client",
      config: false,
      type: Object,
      default: { Actor: 176, Scene: 230, Item: 176 }
    });

    game.settings.register(MODULE_ID, "windowSizes", {
      scope: "client",
      config: false,
      type: Object,
      default: {
        actors: { width: 640, height: 0 },
        scenes: { width: 1180, height: 780 },
        items: { width: 640, height: 0 }
      }
    });

    game.keybindings.register(MODULE_ID, "openActors", {
      name: "USIDirectory.Keybindings.ActorsName",
      hint: "USIDirectory.Keybindings.ActorsHint",
      editable: [{ key: "F2" }],
      onDown: () => {
        this.toggle("actors");
        return true;
      },
      restricted: true,
      precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL
    });

    game.keybindings.register(MODULE_ID, "openScenes", {
      name: "USIDirectory.Keybindings.ScenesName",
      hint: "USIDirectory.Keybindings.ScenesHint",
      editable: [{ key: "F3" }],
      onDown: () => {
        this.toggle("scenes");
        return true;
      },
      restricted: true,
      precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL
    });

    game.keybindings.register(MODULE_ID, "openItems", {
      name: "USIDirectory.Keybindings.ItemsName",
      hint: "USIDirectory.Keybindings.ItemsHint",
      editable: [{ key: "F4" }],
      onDown: () => {
        this.toggle("items");
        return true;
      },
      restricted: true,
      precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL
    });
  }

  ready() {
    this.tab = game.settings.get(MODULE_ID, "lastTab") || "actors";
    globalThis.AftermathQuickDirectories = {
      open: (tab = this.tab) => this.open(tab),
      close: () => this.close(),
      toggle: (tab = this.tab) => this.toggle(tab)
    };

    for (const documentName of ["Actor", "Scene", "Item", "Folder"]) {
      Hooks.on(`create${documentName}`, () => this.queueRefresh());
      Hooks.on(`update${documentName}`, () => this.queueRefresh());
      Hooks.on(`delete${documentName}`, () => this.queueRefresh());
    }
    Hooks.on("canvasReady", () => this.queueRefresh());

    const finishDrag = () => this.finishDocumentDrag();
    window.addEventListener("dragend", finishDrag, true);
    window.addEventListener("drop", () => window.setTimeout(finishDrag, 0), true);
    window.addEventListener("mouseup", () => window.setTimeout(finishDrag, 0), true);
    window.addEventListener("blur", finishDrag);
  }

  localize(key) {
    return english(key);
  }

  currentDocumentName() {
    return this.tab === "scenes" ? "Scene" : this.tab === "items" ? "Item" : "Actor";
  }

  documentCollection(documentName) {
    if (documentName === "Scene") return game.scenes;
    if (documentName === "Item") return game.items;
    return game.actors;
  }

  toggle(tab) {
    if (this.overlay && this.tab === tab) return this.close();
    return this.open(tab);
  }

  async open(tab = "actors") {
    if (!game.user.isGM) return;
    game.modules.get(MODULE_ID).api?.prepareGM?.();
    this.tab = ["actors", "scenes", "items"].includes(tab) ? tab : "actors";
    await game.settings.set(MODULE_ID, "lastTab", this.tab);

    if (!this.overlay) {
      this.overlay = document.createElement("div");
      this.overlay.id = OVERLAY_ID;
      this.overlay.className = "aqd-overlay";
      this.overlay.innerHTML = `<div class="aqd-backdrop"></div><section class="aqd-window" role="dialog" aria-modal="true" aria-label="${this.escape(this.localize("USIDirectory.Title"))}"></section>`;
      document.body.appendChild(this.overlay);
      this.bindGlobalListeners();
      requestAnimationFrame(() => this.overlay?.classList.add("is-open"));
    }

    this.finishDocumentDrag();
    this.folder = "all";
    this.query = "";
    this.render();
    requestAnimationFrame(() => this.overlay?.querySelector(".aqd-search-input")?.focus());
  }

  close() {
    if (!this.overlay) return;
    const closing = this.overlay;
    this.overlay = null;
    closing.classList.remove("is-open");
    window.setTimeout(() => closing.remove(), 140);
  }

  bindGlobalListeners() {
    const overlay = this.overlay;
    overlay.querySelector(".aqd-backdrop").addEventListener("click", () => this.close());
    overlay.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) this.close();
        return;
      }

      const tab = event.key === "F2" ? "actors" : event.key === "F3" ? "scenes" : event.key === "F4" ? "items" : null;
      if (!tab) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) this.toggle(tab);
    }, true);
  }

  queueRefresh() {
    if (!this.overlay) return;
    window.clearTimeout(this._refreshTimer);
    this._refreshTimer = window.setTimeout(() => this.render(), 60);
  }

  render() {
    if (!this.overlay) return;
    this.overlay.classList.toggle("is-actors", this.tab === "actors");
    this.overlay.classList.toggle("is-scenes", this.tab === "scenes");
    this.overlay.classList.toggle("is-items", this.tab === "items");
    const windowElement = this.overlay.querySelector(".aqd-window");
    const sidebarScroll = windowElement.querySelector(".aqd-sidebar")?.scrollTop || 0;
    const documentName = this.currentDocumentName();
    this.applySavedLayout(windowElement, documentName);
    const items = this.getItems(documentName);
    const folders = this.getFolders(documentName);
    const filtered = this.filterItems(items, folders, documentName);
    const viewMode = game.settings.get(MODULE_ID, "viewMode") || "grid";
    const tileSetting = documentName === "Scene" ? "sceneTileSize" : documentName === "Item" ? "itemTileSize" : "actorTileSize";
    const tileMinimum = documentName === "Scene" ? 150 : 90;
    const tileMaximum = documentName === "Scene" ? 360 : 220;
    const tileDefault = documentName === "Scene" ? 210 : 130;
    const tileSize = Math.max(tileMinimum, Math.min(tileMaximum, Number(game.settings.get(MODULE_ID, tileSetting)) || tileDefault));

    windowElement.innerHTML = `
      <header class="aqd-header">
        <div class="aqd-brand">
          <span class="aqd-brand-mark"><i class="fa-solid fa-compass"></i></span>
          <div>
            <h1>${this.escape(this.localize("USIDirectory.Title"))}</h1>
            <span>${this.escape(this.localize("USIDirectory.Subtitle"))}</span>
          </div>
        </div>
        ${this.tab === "items" || game.modules.get(MODULE_ID).api?.enabled?.("studio")===false ? "" : '<button type="button" class="usi-open-studio" data-action="studio">' + (this.tab === "actors" ? "Token Studio" : "Map Studio") + '</button>'}
        <button type="button" class="aqd-icon-button aqd-close" data-action="close" aria-label="${this.escape(this.localize("USIDirectory.Close"))}" data-tooltip="${this.escape(this.localize("USIDirectory.Close"))}">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </header>

      <nav class="aqd-tabs" aria-label="${this.escape(this.localize("USIDirectory.Title"))}">
        ${this.tabButton("actors", "fa-user-group", "USIDirectory.Actors", this.getItems("Actor").length)}
        ${this.tabButton("scenes", "fa-map", "USIDirectory.Scenes", this.getItems("Scene").length)}
        ${this.tabButton("items", "fa-sack", "USIDirectory.Items", this.getItems("Item").length)}
      </nav>

      <div class="aqd-toolbar">
        <label class="aqd-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input class="aqd-search-input" type="search" value="${this.escape(this.query)}" placeholder="${this.escape(this.localize(documentName === "Actor" ? "USIDirectory.SearchActors" : documentName === "Scene" ? "USIDirectory.SearchScenes" : "USIDirectory.SearchItems"))}" autocomplete="off" spellcheck="false">
          ${this.query ? `<button type="button" data-action="clear-search" aria-label="${this.escape(this.localize("USIDirectory.ClearSearch"))}"><i class="fa-solid fa-circle-xmark"></i></button>` : ""}
        </label>
        <label class="aqd-tile-size ${viewMode === "list" ? "is-disabled" : ""}" data-tooltip="${this.escape(this.localize("USIDirectory.TileSize"))}">
          <i class="fa-solid fa-compress" aria-hidden="true"></i>
          <input class="aqd-tile-size-input" type="range" min="${tileMinimum}" max="${tileMaximum}" step="10" value="${tileSize}" data-setting="${tileSetting}" aria-label="${this.escape(this.localize("USIDirectory.TileSize"))}" ${viewMode === "list" ? "disabled" : ""}>
          <i class="fa-solid fa-expand" aria-hidden="true"></i>
          <output class="aqd-tile-size-value">${tileSize}</output>
        </label>
        <div class="aqd-view-switch" role="group" aria-label="${this.escape(this.localize("USIDirectory.View"))}">
          <button type="button" data-action="view-grid" class="${viewMode === "grid" ? "active" : ""}" data-tooltip="${this.escape(this.localize("USIDirectory.Grid"))}"><i class="fa-solid fa-grip"></i></button>
          <button type="button" data-action="view-list" class="${viewMode === "list" ? "active" : ""}" data-tooltip="${this.escape(this.localize("USIDirectory.List"))}"><i class="fa-solid fa-list"></i></button>
        </div>
      </div>

      <div class="aqd-body">
        <aside class="aqd-sidebar">
          <div class="aqd-sidebar-label">${this.escape(this.localize("USIDirectory.Library"))}</div>
          ${this.filterButton("all", "fa-layer-group", "USIDirectory.All", items.length)}
          ${this.filterButton("favorites", "fa-star", "USIDirectory.Favorites", this.getFavoriteCount(items, documentName))}
          ${this.filterButton("recent", "fa-clock-rotate-left", "USIDirectory.Recent", this.getRecentCount(items, documentName))}
          <div class="aqd-sidebar-label aqd-folders-label">${this.escape(this.localize("USIDirectory.Folders"))}</div>
          ${this.unfiledButton(this.getUnfiledCount(items))}
          <div class="aqd-folder-tree">
            ${this.renderFolderTree(folders, items, documentName)}
          </div>
        </aside>

        <div class="aqd-sidebar-resizer" data-resize="sidebar" role="separator" aria-orientation="vertical" aria-label="${this.escape(this.localize("USIDirectory.ResizeSidebar"))}" data-tooltip="${this.escape(this.localize("USIDirectory.ResizeSidebar"))}"></div>

        <main class="aqd-content is-${this.escape(this.tab)}" style="--aqd-tile-size:${tileSize}px">
          <div class="aqd-results-bar">
            <strong>${this.escape(this.currentHeading(folders))}</strong>
            <span>${this.escape(game.i18n.format("USIDirectory.Results", { count: filtered.length }))}</span>
          </div>
          ${this.renderResults(filtered, folders, documentName, viewMode)}
        </main>
      </div>

      <footer class="aqd-footer">
        <span><kbd>${this.tab === "actors" ? "F2" : this.tab === "scenes" ? "F3" : "F4"}</kbd> ${this.escape(this.localize("USIDirectory.ToggleHint"))}</span>
        <span><kbd>Esc</kbd> ${this.escape(this.localize("USIDirectory.Close"))}</span>
      </footer>
      <button type="button" class="aqd-window-resizer" data-resize="window" aria-label="${this.escape(this.localize("USIDirectory.ResizeWindow"))}" data-tooltip="${this.escape(this.localize("USIDirectory.ResizeWindow"))}"><span></span></button>`;

    this.bindRenderedListeners(windowElement);
    const sidebar = windowElement.querySelector(".aqd-sidebar");
    if (sidebar) sidebar.scrollTop = sidebarScroll;
  }

  bindRenderedListeners(root) {
    root.querySelectorAll("[data-action]").forEach(element => {
      element.addEventListener("click", event => this.handleAction(event));
    });

    const search = root.querySelector(".aqd-search-input");
    search?.addEventListener("input", event => {
      this.query = event.currentTarget.value;
      this.renderPreservingSearch();
    });

    const tileSize = root.querySelector(".aqd-tile-size-input");
    tileSize?.addEventListener("input", event => {
      const minimum = Number(event.currentTarget.min);
      const maximum = Number(event.currentTarget.max);
      const value = Math.max(minimum, Math.min(maximum, Number(event.currentTarget.value)));
      root.querySelector(".aqd-content")?.style.setProperty("--aqd-tile-size", `${value}px`);
      const output = root.querySelector(".aqd-tile-size-value");
      if (output) output.textContent = String(value);
    });
    tileSize?.addEventListener("change", event => {
      const minimum = Number(event.currentTarget.min);
      const maximum = Number(event.currentTarget.max);
      const value = Math.max(minimum, Math.min(maximum, Number(event.currentTarget.value)));
      game.settings.set(MODULE_ID, event.currentTarget.dataset.setting, value);
    });

    root.querySelectorAll(".aqd-card[data-doc-id]").forEach(card => {
      card.addEventListener("click", event => {
        if (event.target.closest("button")) return;
        this.openDocument(card.dataset.docId);
      });
      card.draggable = true;
      card.addEventListener("dragstart", event => this.beginDocumentDrag(event, card.dataset.docId), true);
      card.addEventListener("dragend", () => this.finishDocumentDrag());
    });

    root.querySelectorAll("[data-drop-folder]").forEach(target => {
      target.addEventListener("dragenter", event => this.handleFolderDragOver(event));
      target.addEventListener("dragover", event => this.handleFolderDragOver(event));
      target.addEventListener("dragleave", event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.classList.remove("is-drop-target");
      });
      target.addEventListener("drop", event => this.handleFolderDrop(event));
    });

    root.querySelector('[data-resize="sidebar"]')?.addEventListener("pointerdown", event => this.startSidebarResize(event));
    root.querySelector('[data-resize="window"]')?.addEventListener("pointerdown", event => this.startWindowResize(event));
  }

  renderPreservingSearch() {
    const position = this.overlay?.querySelector(".aqd-content")?.scrollTop || 0;
    this.render();
    const search = this.overlay?.querySelector(".aqd-search-input");
    if (search) {
      search.focus();
      search.setSelectionRange(search.value.length, search.value.length);
    }
    const content = this.overlay?.querySelector(".aqd-content");
    if (content) content.scrollTop = position;
  }

  applySavedLayout(windowElement, documentName) {
    const sidebarWidths = game.settings.get(MODULE_ID, "sidebarWidths") || {};
    const fallbackSidebar = documentName === "Scene" ? 230 : 176;
    const sidebarWidth = Math.max(150, Math.min(460, Number(sidebarWidths[documentName]) || fallbackSidebar));
    windowElement.style.setProperty("--aqd-sidebar-width", `${sidebarWidth}px`);

    const windowSizes = game.settings.get(MODULE_ID, "windowSizes") || {};
    const size = windowSizes[this.tab] || {};
    const fallbackWidth = this.tab === "scenes" ? 1180 : 640;
    const width = Number(size.width) || fallbackWidth;
    this.overlay.style.setProperty("--aqd-window-width", `${width}px`);
    if (Number(size.height) > 0) this.overlay.style.setProperty("--aqd-window-height", `${Number(size.height)}px`);
    else this.overlay.style.removeProperty("--aqd-window-height");
  }

  startSidebarResize(event) {
    if (event.button !== 0) return;
    event.preventDefault();
    const body = event.currentTarget.closest(".aqd-body");
    const windowElement = event.currentTarget.closest(".aqd-window");
    if (!body || !windowElement) return;

    const documentName = this.currentDocumentName();
    const bodyRect = body.getBoundingClientRect();
    let finalWidth = Number.parseFloat(getComputedStyle(windowElement).getPropertyValue("--aqd-sidebar-width")) || (documentName === "Scene" ? 230 : 176);
    document.documentElement.classList.add("aqd-resizing-sidebar");

    const move = moveEvent => {
      const maximum = Math.max(150, Math.min(460, bodyRect.width - 280));
      finalWidth = Math.max(150, Math.min(maximum, moveEvent.clientX - bodyRect.left));
      windowElement.style.setProperty("--aqd-sidebar-width", `${Math.round(finalWidth)}px`);
    };
    const finish = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      document.documentElement.classList.remove("aqd-resizing-sidebar");
      const stored = game.settings.get(MODULE_ID, "sidebarWidths") || {};
      game.settings.set(MODULE_ID, "sidebarWidths", {
        Actor: documentName === "Actor" ? Math.round(finalWidth) : Number(stored.Actor) || 176,
        Scene: documentName === "Scene" ? Math.round(finalWidth) : Number(stored.Scene) || 230,
        Item: documentName === "Item" ? Math.round(finalWidth) : Number(stored.Item) || 176
      });
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  startWindowResize(event) {
    if (event.button !== 0) return;
    event.preventDefault();
    const windowElement = event.currentTarget.closest(".aqd-window");
    if (!windowElement) return;

    const startRect = windowElement.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const resizeFactor = this.tab === "scenes" ? 2 : 1;
    let finalWidth = startRect.width;
    let finalHeight = startRect.height;
    document.documentElement.classList.add("aqd-resizing-window");

    const move = moveEvent => {
      const maximumWidth = Math.max(480, window.innerWidth - 32);
      const maximumHeight = Math.max(420, window.innerHeight - 32);
      const minimumWidth = Math.min(this.tab === "scenes" ? 640 : 520, maximumWidth);
      const minimumHeight = Math.min(460, maximumHeight);
      finalWidth = Math.max(minimumWidth, Math.min(maximumWidth, startRect.width + (moveEvent.clientX - startX) * resizeFactor));
      finalHeight = Math.max(minimumHeight, Math.min(maximumHeight, startRect.height + (moveEvent.clientY - startY) * resizeFactor));
      this.overlay.style.setProperty("--aqd-window-width", `${Math.round(finalWidth)}px`);
      this.overlay.style.setProperty("--aqd-window-height", `${Math.round(finalHeight)}px`);
    };
    const finish = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      document.documentElement.classList.remove("aqd-resizing-window");
      const stored = game.settings.get(MODULE_ID, "windowSizes") || {};
      game.settings.set(MODULE_ID, "windowSizes", {
        actors: this.tab === "actors" ? { width: Math.round(finalWidth), height: Math.round(finalHeight) } : (stored.actors || { width: 640, height: 0 }),
        scenes: this.tab === "scenes" ? { width: Math.round(finalWidth), height: Math.round(finalHeight) } : (stored.scenes || { width: 1180, height: 780 }),
        items: this.tab === "items" ? { width: Math.round(finalWidth), height: Math.round(finalHeight) } : (stored.items || { width: 640, height: 0 })
      });
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  async handleAction(event) {
    event.preventDefault();
    event.stopPropagation();
    const button = event.currentTarget;
    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "close") return this.close();
    if (action === "studio") return game.modules.get(MODULE_ID).api.gm(this.tab === "scenes" ? "maps" : "tokens");
    if (action === "tab") {
      this.tab = button.dataset.tab;
      this.folder = "all";
      this.query = "";
      await game.settings.set(MODULE_ID, "lastTab", this.tab);
      return this.render();
    }
    if (action === "filter") {
      this.folder = button.dataset.filter;
      return this.render();
    }
    if (action === "toggle-folder") return this.toggleFolderCollapsed(id);
    if (action === "clear-search") {
      this.query = "";
      this.render();
      return this.overlay?.querySelector(".aqd-search-input")?.focus();
    }
    if (action === "view-grid" || action === "view-list") {
      await game.settings.set(MODULE_ID, "viewMode", action === "view-list" ? "list" : "grid");
      return this.render();
    }
    if (action === "favorite") return this.toggleFavorite(id);
    if (action === "open") return this.openDocument(id);
    if (action === "change-image") return this.changeDocumentImage(id);
    if (action === "view-scene") return this.viewScene(id);
    if (action === "activate-scene") return this.activateScene(id);
    if (action === "configure-scene") return this.configureScene(id);
  }

  getItems(documentName) {
    if (documentName === "Actor") {
      return game.actors.contents.filter(actor => actor.visible || actor.testUserPermission(game.user, "LIMITED"));
    }
    if (documentName === "Item") {
      return game.items.contents.filter(item => item.visible || item.testUserPermission(game.user, "LIMITED"));
    }
    return game.scenes.contents.filter(scene =>
      game.user.isGM || scene.active || scene.isView || scene.navigation || scene.testUserPermission(game.user, "OBSERVER")
    );
  }

  getFolders(documentName) {
    return game.folders
      .filter(folder => folder.type === documentName && (folder.visible ?? true))
      .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, game.i18n.lang));
  }

  filterItems(items, folders, documentName) {
    const normalizedQuery = this.normalize(this.query);
    const favorites = new Set(this.getStoredList("favorites", documentName));
    const recent = this.getStoredList("recent", documentName);
    const recentOrder = new Map(recent.map((id, index) => [id, index]));
    const folderMap = new Map(folders.map(folder => [folder.id, folder]));

    let filtered = items.filter(item => {
      if (this.folder === "favorites" && !favorites.has(item.id)) return false;
      if (this.folder === "recent" && !recentOrder.has(item.id)) return false;
      if (this.folder === "unfiled" && (item.folder?.id || item.folder)) return false;
      if (!["all", "favorites", "recent", "unfiled"].includes(this.folder) && !this.isInFolderBranch(item, this.folder, folderMap)) return false;
      if (!normalizedQuery) return true;
      const searchable = [item.name, item.type, item.folder?.name].filter(Boolean).join(" ");
      return this.normalize(searchable).includes(normalizedQuery);
    });

    if (this.folder === "recent") {
      filtered.sort((a, b) => recentOrder.get(a.id) - recentOrder.get(b.id));
    } else {
      filtered.sort((a, b) => {
        const favoriteDifference = Number(favorites.has(b.id)) - Number(favorites.has(a.id));
        return favoriteDifference || a.name.localeCompare(b.name, game.i18n.lang, { sensitivity: "base" });
      });
    }
    return filtered;
  }

  isInFolderBranch(item, selectedFolderId, folderMap) {
    let folderId = item.folder?.id || item.folder || null;
    while (folderId) {
      if (folderId === selectedFolderId) return true;
      const folder = folderMap.get(folderId);
      folderId = folder?.folder?.id || folder?.folder || null;
    }
    return false;
  }

  renderFolderTree(folders, items, documentName) {
    if (!folders.length) return `<div class="aqd-no-folders">${this.escape(this.localize("USIDirectory.NoFolders"))}</div>`;
    const children = new Map();
    const folderMap = new Map(folders.map(folder => [folder.id, folder]));
    const collapsed = this.getCollapsedFolders(documentName);
    for (const folder of folders) {
      const parentId = folder.folder?.id || "root";
      if (!children.has(parentId)) children.set(parentId, []);
      children.get(parentId).push(folder);
    }

    const renderLevel = (parentId, depth) => (children.get(parentId) || []).map(folder => {
      const count = items.filter(item => this.isInFolderBranch(item, folder.id, folderMap)).length;
      const hasChildren = (children.get(folder.id) || []).length > 0;
      const isCollapsed = hasChildren && collapsed.has(folder.id);
      return `${this.folderButton(folder, depth, count, hasChildren, isCollapsed)}${isCollapsed ? "" : renderLevel(folder.id, depth + 1)}`;
    }).join("");

    return renderLevel("root", 0);
  }

  folderButton(folder, depth, count, hasChildren, isCollapsed) {
    const folderId = this.escape(folder.id);
    const toggle = hasChildren
      ? `<button type="button" class="aqd-folder-toggle" data-action="toggle-folder" data-id="${folderId}" aria-expanded="${isCollapsed ? "false" : "true"}" aria-label="${this.escape(this.localize(isCollapsed ? "USIDirectory.ExpandFolder" : "USIDirectory.CollapseFolder"))}" data-tooltip="${this.escape(this.localize(isCollapsed ? "USIDirectory.ExpandFolder" : "USIDirectory.CollapseFolder"))}">
          <i class="fa-solid ${isCollapsed ? "fa-chevron-right" : "fa-chevron-down"}"></i>
        </button>`
      : `<span class="aqd-folder-toggle-spacer" aria-hidden="true"></span>`;

    return `<div class="aqd-folder-row" style="--folder-depth:${Math.min(depth, 6)}">
      ${toggle}
      <button type="button" class="aqd-filter aqd-folder-filter ${this.folder === folder.id ? "active" : ""}" data-action="filter" data-filter="${folderId}" data-drop-folder="${folderId}">
        <i class="fa-solid ${hasChildren && !isCollapsed ? "fa-folder-open" : "fa-folder"}"></i>
        <span title="${this.escape(folder.name)}">${this.escape(folder.name)}</span>
        <em>${count}</em>
      </button>
    </div>`;
  }

  getCollapsedFolders(documentName) {
    const stored = game.settings.get(MODULE_ID, "collapsedFolders") || {};
    return new Set(Array.isArray(stored[documentName]) ? stored[documentName] : []);
  }

  async toggleFolderCollapsed(folderId) {
    const documentName = this.currentDocumentName();
    const stored = game.settings.get(MODULE_ID, "collapsedFolders") || {};
    const collapsed = this.getCollapsedFolders(documentName);
    if (collapsed.has(folderId)) collapsed.delete(folderId);
    else collapsed.add(folderId);

    await game.settings.set(MODULE_ID, "collapsedFolders", {
      Actor: documentName === "Actor" ? [...collapsed] : [...(stored.Actor || [])],
      Scene: documentName === "Scene" ? [...collapsed] : [...(stored.Scene || [])],
      Item: documentName === "Item" ? [...collapsed] : [...(stored.Item || [])]
    });
    return this.render();
  }

  unfiledButton(count) {
    return `<button type="button" class="aqd-filter ${this.folder === "unfiled" ? "active" : ""}" data-action="filter" data-filter="unfiled" data-drop-folder="">
      <i class="fa-solid fa-box-open"></i>
      <span>${this.escape(this.localize("USIDirectory.Unfiled"))}</span>
      <em>${count}</em>
    </button>`;
  }

  tabButton(tab, icon, labelKey, count) {
    return `<button type="button" class="aqd-tab ${this.tab === tab ? "active" : ""}" data-action="tab" data-tab="${tab}">
      <i class="fa-solid ${icon}"></i>
      <span>${this.escape(this.localize(labelKey))}</span>
      <em>${count}</em>
    </button>`;
  }

  filterButton(filter, icon, labelKey, count) {
    return `<button type="button" class="aqd-filter ${this.folder === filter ? "active" : ""}" data-action="filter" data-filter="${filter}">
      <i class="fa-solid ${icon}"></i>
      <span>${this.escape(this.localize(labelKey))}</span>
      <em>${count}</em>
    </button>`;
  }

  renderResults(items, folders, documentName, viewMode) {
    if (!items.length && (this.folder !== "all" || this.query.trim())) return this.renderEmpty();

    const cardsClass = viewMode === "list" ? "is-list" : "is-grid";
    if (this.folder !== "all") {
      return `<div class="aqd-cards ${cardsClass}">${items.map(item => this.renderCard(item, documentName)).join("")}</div>`;
    }

    const sections = this.groupItemsByFolder(items, folders);
    return `<div class="aqd-folder-sections">
      ${sections.map(section => `
        <section class="aqd-folder-section" data-folder-section="${this.escape(section.id)}">
          <div class="aqd-folder-section-header" data-drop-folder="${section.unfiled ? "" : this.escape(section.id)}">
            <div>
              <i class="fa-solid ${section.unfiled ? "fa-layer-group" : "fa-folder-open"}"></i>
              <strong>${this.escape(section.name)}</strong>
            </div>
            <span>${section.items.length}</span>
          </div>
          <div class="aqd-cards ${cardsClass}">
            ${section.items.length
              ? section.items.map(item => this.renderCard(item, documentName)).join("")
              : `<div class="aqd-empty-folder-drop" data-drop-folder="${section.unfiled ? "" : this.escape(section.id)}">
                  <i class="fa-solid fa-arrow-down"></i>
                  <span>${this.escape(this.localize("USIDirectory.DropHere"))}</span>
                </div>`}
          </div>
        </section>`).join("")}
    </div>`;
  }

  groupItemsByFolder(items, folders) {
    const folderMap = new Map(folders.map(folder => [folder.id, folder]));
    const grouped = new Map();
    const unfiled = [];

    for (const item of items) {
      const folderId = item.folder?.id || item.folder || null;
      if (!folderId || !folderMap.has(folderId)) {
        unfiled.push(item);
        continue;
      }
      if (!grouped.has(folderId)) grouped.set(folderId, []);
      grouped.get(folderId).push(item);
    }

    const sections = [{
      id: "unfiled",
      name: this.localize("USIDirectory.Unfiled"),
      items: unfiled,
      unfiled: true
    }];

    for (const folder of this.orderFolders(folders)) {
      const folderItems = grouped.get(folder.id) || [];
      sections.push({
        id: folder.id,
        name: this.folderPath(folder, folderMap),
        items: folderItems,
        unfiled: false
      });
    }

    return sections;
  }

  orderFolders(folders) {
    const children = new Map();
    const knownIds = new Set(folders.map(folder => folder.id));

    for (const folder of folders) {
      const parentId = folder.folder?.id || folder.folder || null;
      const key = parentId && knownIds.has(parentId) ? parentId : "root";
      if (!children.has(key)) children.set(key, []);
      children.get(key).push(folder);
    }

    const compare = (a, b) => a.sort - b.sort || a.name.localeCompare(b.name, game.i18n.lang);
    for (const entries of children.values()) entries.sort(compare);

    const ordered = [];
    const visited = new Set();
    const visit = parentId => {
      for (const folder of children.get(parentId) || []) {
        if (visited.has(folder.id)) continue;
        visited.add(folder.id);
        ordered.push(folder);
        visit(folder.id);
      }
    };

    visit("root");
    for (const folder of folders.slice().sort(compare)) {
      if (!visited.has(folder.id)) {
        ordered.push(folder);
        visit(folder.id);
      }
    }
    return ordered;
  }

  folderPath(folder, folderMap) {
    const names = [];
    const visited = new Set();
    let current = folder;

    while (current && !visited.has(current.id)) {
      visited.add(current.id);
      names.unshift(current.name);
      const parentId = current.folder?.id || current.folder || null;
      current = parentId ? folderMap.get(parentId) : null;
    }

    return names.join(" / ");
  }

  renderCard(item, documentName) {
    const favorites = new Set(this.getStoredList("favorites", documentName));
    const favorite = favorites.has(item.id);
    const image = documentName === "Scene" ? item.thumbnail : item.img;
    const type = documentName === "Actor" ? this.actorType(item) : documentName === "Item" ? this.itemType(item) : this.sceneDetails(item);
    const badges = documentName === "Scene" ? this.sceneBadges(item) : "";
    const canEditImage = item.canUserModify?.(game.user, "update") ?? game.user.isGM;
    const buttons = documentName === "Scene"
      ? `<button type="button" class="aqd-card-action" data-action="view-scene" data-id="${this.escape(item.id)}" data-tooltip="${this.escape(this.localize("USIDirectory.ViewScene"))}"><i class="fa-solid fa-eye"></i></button>
         ${game.user.isGM ? `<button type="button" class="aqd-card-action aqd-activate" data-action="activate-scene" data-id="${this.escape(item.id)}" data-tooltip="${this.escape(this.localize("USIDirectory.ActivateScene"))}"><i class="fa-solid fa-users-viewfinder"></i></button>
         <button type="button" class="aqd-card-action" data-action="configure-scene" data-id="${this.escape(item.id)}" data-tooltip="${this.escape(this.localize("USIDirectory.ConfigureScene"))}"><i class="fa-solid fa-gear"></i></button>` : ""}`
      : `<button type="button" class="aqd-card-action" data-action="open" data-id="${this.escape(item.id)}" data-tooltip="${this.escape(this.localize(documentName === "Actor" ? "USIDirectory.OpenActor" : "USIDirectory.OpenItem"))}"><i class="fa-solid fa-arrow-up-right-from-square"></i></button>`;
    const placeholderIcon = documentName === "Actor" ? "fa-user" : documentName === "Item" ? "fa-sack" : "fa-map";

    return `<article class="aqd-card is-draggable ${item.active ? "is-active-scene" : ""}" data-doc-id="${this.escape(item.id)}" tabindex="0" draggable="true">
      <div class="aqd-card-image">
        ${image ? `<img src="${this.escape(image)}" alt="" loading="lazy" draggable="false">` : `<div class="aqd-image-placeholder"><i class="fa-solid ${placeholderIcon}"></i></div>`}
        <div class="aqd-image-shade"></div>
        ${badges}
        ${canEditImage ? `<button type="button" class="aqd-edit-image" data-action="change-image" data-id="${this.escape(item.id)}" data-tooltip="${this.escape(this.localize("USIDirectory.ChangeImage"))}"><i class="fa-solid fa-image"></i></button>` : ""}
        <button type="button" class="aqd-favorite ${favorite ? "active" : ""}" data-action="favorite" data-id="${this.escape(item.id)}" data-tooltip="${this.escape(this.localize(favorite ? "USIDirectory.RemoveFavorite" : "USIDirectory.AddFavorite"))}">
          <i class="${favorite ? "fa-solid" : "fa-regular"} fa-star"></i>
        </button>
      </div>
      <div class="aqd-card-info">
        <div class="aqd-card-text">
          <strong title="${this.escape(item.name)}">${this.escape(item.name)}</strong>
          <span>${this.escape(type)}</span>
        </div>
        <div class="aqd-card-actions">${buttons}</div>
      </div>
    </article>`;
  }

  sceneBadges(scene) {
    const badges = [];
    if (scene.active) badges.push(`<span class="aqd-badge is-active"><i class="fa-solid fa-circle-play"></i>${this.escape(this.localize("USIDirectory.Active"))}</span>`);
    else if (scene.isView) badges.push(`<span class="aqd-badge"><i class="fa-solid fa-eye"></i>${this.escape(this.localize("USIDirectory.Viewing"))}</span>`);
    if (scene.navigation) badges.push(`<span class="aqd-badge is-nav"><i class="fa-solid fa-compass"></i></span>`);
    return `<div class="aqd-badges">${badges.join("")}</div>`;
  }

  actorType(actor) {
    const label = CONFIG.Actor?.typeLabels?.[actor.type];
    const localized = label ? english(label) : actor.type;
    return actor.folder ? `${localized} · ${actor.folder.name}` : localized;
  }

  itemType(item) {
    const label = CONFIG.Item?.typeLabels?.[item.type];
    const localized = label ? english(label) : item.type;
    return item.folder ? `${localized} · ${item.folder.name}` : localized;
  }

  sceneDetails(scene) {
    const folder = scene.folder?.name;
    if (scene.active) return folder ? `${this.localize("USIDirectory.Active")} · ${folder}` : this.localize("USIDirectory.Active");
    return folder || this.localize("USIDirectory.Scene");
  }

  renderEmpty() {
    return `<div class="aqd-empty">
      <div><i class="fa-solid fa-magnifying-glass"></i></div>
      <h2>${this.escape(this.localize("USIDirectory.NothingFound"))}</h2>
      <p>${this.escape(this.localize("USIDirectory.TryAnotherSearch"))}</p>
    </div>`;
  }

  currentHeading(folders) {
    if (this.folder === "all") return this.localize(this.tab === "actors" ? "USIDirectory.AllActors" : this.tab === "scenes" ? "USIDirectory.AllScenes" : "USIDirectory.AllItems");
    if (this.folder === "favorites") return this.localize("USIDirectory.Favorites");
    if (this.folder === "recent") return this.localize("USIDirectory.Recent");
    if (this.folder === "unfiled") return this.localize("USIDirectory.Unfiled");
    return folders.find(folder => folder.id === this.folder)?.name || this.localize("USIDirectory.All");
  }

  async toggleFavorite(id) {
    const documentName = this.currentDocumentName();
    const stored = game.settings.get(MODULE_ID, "favorites") || { Actor: [], Scene: [], Item: [] };
    const list = new Set(stored[documentName] || []);
    list.has(id) ? list.delete(id) : list.add(id);
    stored[documentName] = [...list];
    await game.settings.set(MODULE_ID, "favorites", stored);
    this.render();
  }

  async recordRecent(documentName, id) {
    const stored = game.settings.get(MODULE_ID, "recent") || { Actor: [], Scene: [], Item: [] };
    stored[documentName] = [id, ...(stored[documentName] || []).filter(entry => entry !== id)].slice(0, MAX_RECENT);
    await game.settings.set(MODULE_ID, "recent", stored);
  }

  getStoredList(setting, documentName) {
    return game.settings.get(MODULE_ID, setting)?.[documentName] || [];
  }

  getFavoriteCount(items, documentName) {
    const valid = new Set(items.map(item => item.id));
    return this.getStoredList("favorites", documentName).filter(id => valid.has(id)).length;
  }

  getRecentCount(items, documentName) {
    const valid = new Set(items.map(item => item.id));
    return this.getStoredList("recent", documentName).filter(id => valid.has(id)).length;
  }

  getUnfiledCount(items) {
    return items.filter(item => !(item.folder?.id || item.folder)).length;
  }

  async openDocument(id) {
    if (this.tab === "scenes") return this.viewScene(id);
    const documentName = this.currentDocumentName();
    const document = this.documentCollection(documentName).get(id);
    if (!document) return;
    await this.recordRecent(documentName, id);
    document.sheet?.render({ force: true });
  }

  async changeDocumentImage(id) {
    const documentName = this.currentDocumentName();
    const document = this.documentCollection(documentName).get(id);
    if (!document) return;
    if (!document.canUserModify?.(game.user, "update")) {
      ui.notifications.warn(this.localize("USIDirectory.CannotChangeImage"));
      return;
    }

    const current = documentName === "Scene" ? document.background?.src || "" : document.img || "";
    const FilePickerClass = foundry.applications?.apps?.FilePicker?.implementation
      || foundry.applications?.apps?.FilePicker
      || globalThis.FilePicker;
    if (typeof FilePickerClass !== "function") {
      ui.notifications.error(this.localize("USIDirectory.FilePickerUnavailable"));
      return;
    }

    const overlay = this.overlay;
    const restoreOverlay = () => overlay?.classList.remove("is-choosing-image");
    overlay?.classList.add("is-choosing-image");

    try {
      const picker = new FilePickerClass({
        type: "image",
        current,
        callback: async path => {
          restoreOverlay();
          if (!path) return;
          try {
            const update = documentName === "Scene" ? { "background.src": path } : { img: path };
            await document.update(update);
            this.render();
          } catch (error) {
            console.error(`${MODULE_ID} | Failed to change ${documentName} image`, error);
            ui.notifications.error(this.localize("USIDirectory.ImageChangeFailed"));
          }
        }
      });
      picker.addEventListener?.("close", restoreOverlay, { once: true });
      await picker.browse(current || undefined);
    } catch (error) {
      restoreOverlay();
      console.error(`${MODULE_ID} | Failed to open FilePicker`, error);
      ui.notifications.error(this.localize("USIDirectory.FilePickerUnavailable"));
    }
  }

  async viewScene(id) {
    const scene = game.scenes.get(id);
    if (!scene) return;
    await this.recordRecent("Scene", id);
    await scene.view();
    this.close();
  }

  async activateScene(id) {
    if (!game.user.isGM) return;
    const scene = game.scenes.get(id);
    if (!scene) return;
    await this.recordRecent("Scene", id);
    await scene.activate();
    this.close();
  }

  configureScene(id) {
    if (!game.user.isGM) return;
    const scene = game.scenes.get(id);
    scene?.sheet.render({ force: true });
  }

  beginDocumentDrag(event, id) {
    const documentName = this.currentDocumentName();
    const document = this.documentCollection(documentName).get(id);
    if (!document || !event.dataTransfer) return;
    event.stopPropagation();
    this.draggedDocument = { documentName, id };
    const dragData = JSON.stringify(document.toDragData());
    event.dataTransfer.clearData();
    event.dataTransfer.setData("text/plain", dragData);
    event.dataTransfer.effectAllowed = documentName === "Scene" ? "move" : "copyMove";
    event.currentTarget?.classList.add("is-drag-source");
  }

  handleFolderDragOver(event) {
    if (!this.draggedDocument) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    event.currentTarget.classList.add("is-drop-target");
  }

  async handleFolderDrop(event) {
    if (!this.draggedDocument) return;
    event.preventDefault();
    event.stopPropagation();
    const targetFolderId = event.currentTarget.dataset.dropFolder || null;
    event.currentTarget.classList.remove("is-drop-target");
    await this.moveDraggedDocument(targetFolderId);
  }

  async moveDraggedDocument(targetFolderId) {
    const dragged = this.draggedDocument;
    if (!dragged) return;
    const collection = this.documentCollection(dragged.documentName);
    const document = collection.get(dragged.id);
    const targetFolder = targetFolderId ? game.folders.get(targetFolderId) : null;
    const currentFolderId = document?.folder?.id || document?.folder || null;

    if (!document || (targetFolder && targetFolder.type !== dragged.documentName)) return this.finishDocumentDrag();
    if (currentFolderId === targetFolderId) return this.finishDocumentDrag();
    if (!document.canUserModify(game.user, "update")) {
      ui.notifications.warn(this.localize("USIDirectory.CannotMove"));
      return this.finishDocumentDrag();
    }

    try {
      await document.update({ folder: targetFolderId });
      this.finishDocumentDrag();
      this.render();
    } catch (error) {
      console.error(`${MODULE_ID} | Failed to move ${dragged.documentName} ${dragged.id}`, error);
      ui.notifications.error(this.localize("USIDirectory.MoveFailed"));
      this.finishDocumentDrag();
    }
  }

  finishDocumentDrag() {
    this.draggedDocument = null;
    this.overlay?.classList.remove("is-dragging");
    this.overlay?.querySelectorAll(".aqd-card.is-drag-source").forEach(card => card.classList.remove("is-drag-source"));
    this.overlay?.querySelectorAll(".is-drop-target").forEach(target => target.classList.remove("is-drop-target"));
  }

  normalize(value) {
    return String(value || "").trim().toLocaleLowerCase(game.i18n.lang);
  }

  escape(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
}

export const quickDirectories = new AftermathQuickDirectories();
