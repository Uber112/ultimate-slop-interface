import {english} from '../english.mjs';
const ID = "ultimate-slop-interface";
const { ApplicationV2 } = foundry.applications.api;
const picker = () => foundry.applications.apps.FilePicker.implementation;
const t = key => english("USIStudio." + key);
const imagePattern = /\.(?:png|jpe?g|webp|avif|gif|svg|bmp|apng)$/i;
const worldPath = () => "worlds/" + game.world.id;
const route = path => foundry.utils.getRoute(path);
const nameOf = path => {
  const name = path.split("/").filter(Boolean).at(-1) ?? "";
  try { return decodeURIComponent(name); }
  catch { return name; }
};
const frames = [
  ["none", null, 0.5],
  ["blue", "Benjosity_frame-blue8", 0.45],
  ["green", "Benjosity_frame-green5", 0.45],
  ["black", "Benjosity_frame-black", 0.45],
  ["orange4", "Benjosity_frame-orange4", 0.45],
  ["orange5", "Benjosity_frame-orange5", 0.45],
  ["drehatlas", "Drehatlas_token_schwarz", 0.41]
];
const actorTypes = () => (game.documentTypes.Actor ?? []).filter(type => type !== "base");
const pf2eSizes = Object.freeze({ tiny: 0.5, sm: 1, med: 1, lg: 2, huge: 3, grg: 4 });
const pf2eCreatureTypes = new Set(["character", "npc", "familiar"]);
const tokenScaleLimits = { min: 0.2, max: 3 };
const el = (tag, text, attrs = {}) => {
  const node = Object.assign(document.createElement(tag), attrs);
  if (text) node.textContent = text;
  return node;
};
const button = (key, click) => {
  const node = el("button", t(key), { type: "button" });
  node.addEventListener("click", click);
  return node;
};
const loadImage = async src => {
  const image = new Image();
  if (new URL(src, window.location.href).origin !== window.location.origin) image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  return image;
};

class Studio extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "usi-token-studio", classes: ["ats"], position: { width: 940, height: 690 },
    window: { title: "USIStudio.Title", resizable: true, icon: "fa-solid fa-images" }
  };

  directory = worldPath();
  frame = frames[1];
  zoom = 1;
  sceneTokenScale = null;
  x = 0;
  y = 0;
  busy = false;
  mode = "actors";

  async _renderHTML() {
    const container = el("div", "", { className: "ats-studio" });
    const modes = el("nav", "", { className: "ats-modes" });
    this.actorMode = button("ActorMode", () => this.setMode("actors"));
    this.mapMode = button("MapMode", () => this.setMode("maps"));
    modes.append(this.actorMode, this.mapMode);
    const root = el("div", "", { className: "ats-layout" });
    const browser = el("section", "", { className: "ats-browser" });
    const editor = el("section", "", { className: "ats-editor" });
    this.editor = editor;
    const nav = el("div", "", { className: "ats-nav" });
    const parent = button("Up", () => this.browse(this.directory.split("/").slice(0, -1).join("/")));
    this.path = el("span", "", { className: "ats-path" });
    nav.append(parent, this.path, button("Refresh", () => this.browse(this.directory)));
    const search = el("input", "", { type: "search", placeholder: t("Search") });
    search.setAttribute("aria-label", t("Search"));
    this.grid = el("div", "", { className: "ats-grid" });
    search.addEventListener("input", () => {
      const query = search.value.toLocaleLowerCase().trim();
      for (const item of this.grid.children) {
        item.hidden = Boolean(item.dataset.name && !item.dataset.name.includes(query));
      }
    });
    this.search = search;
    this.parentButton = parent;
    const upload = el("input", "", { type: "file", accept: "image/*", hidden: true });
    upload.addEventListener("change", async () => {
      const file = upload.files[0];
      upload.value = "";
      if (!file) return;
      const dir = this.directory;
      await this.run(async () => {
        if (!imagePattern.test(file.name)) throw new Error(t("Unsupported"));
        const preview = URL.createObjectURL(file);
        try { await loadImage(preview); }
        finally { URL.revokeObjectURL(preview); }
        const path = await this.uploadFile(dir, file);
        if (this.directory === dir) await this.browse(dir);
        await this.selectImage(path);
      });
    });
    browser.append(nav, search, button("Upload", () => {
      if (!this.busy) upload.click();
    }), upload, this.grid);
    this.preview = el("canvas", "", { width: 512, height: 512, tabIndex: 0 });
    this.preview.setAttribute("aria-label", t("Preview"));
    this.bindPreview(this.preview);
    const frame = el("select");
    for (const [key] of frames) frame.add(new Option(t("Frame_" + key), key));
    frame.value = this.frame[0];
    frame.addEventListener("change", () => this.selectFrame(frames.find(entry => entry[0] === frame.value)));
    this.zoomInput = el("input", "", { type: "range", min: 0.25, max: 5, step: 0.01, value: this.zoom });
    this.zoomInput.addEventListener("input", () => this.setZoom(Number(this.zoomInput.value)));
    this.actors = el("select");
    this.refreshActors();
    this.actors.addEventListener("change", () => {
      this.actorId = this.actors.value;
      this.syncButtons();
    });
    const row = (key, input) => {
      const label = el("label", t(key));
      input.setAttribute("aria-label", t(key));
      label.append(input);
      return label;
    };
    this.exportButton = button("Download", () => this.run(() => this.download()));
    this.assignButton = button("Assign", () => this.run(() => this.assign()));
    const actions = el("div", "", { className: "ats-actions" });
    actions.append(this.exportButton, this.assignButton);
    this.creatureSize = el("select");
    this.creatureSize.add(new Option(t("DefaultValue"), ""));
    for (const [size, cells] of Object.entries(pf2eSizes)) {
      const side = new Intl.NumberFormat(game.i18n.lang).format(cells);
      this.creatureSize.add(new Option(t("Size_" + size) + " · " + side + " × " + side, size));
    }
    const tokenScale = el("input", "", {
      type: "range", step: "0.05", ...tokenScaleLimits, value: this.sceneTokenScale ?? 1
    });
    const scaleValue = el("span", "", { className: "ats-scale-value" });
    const scaleFormat = new Intl.NumberFormat(game.i18n.lang, { maximumFractionDigits: 2 });
    const showScale = () => {
      const value = this.sceneTokenScale;
      const label = value === null ? t("DefaultValue") : scaleFormat.format(value) + "×";
      scaleValue.textContent = label;
      tokenScale.setAttribute("aria-valuetext", label);
    };
    tokenScale.addEventListener("input", () => {
      this.sceneTokenScale = tokenScale.valueAsNumber;
      showScale();
    });
    const resetScale = button("ResetTokenScale", () => {
      this.sceneTokenScale = null;
      tokenScale.value = "1";
      showScale();
    });
    const scaleControls = el("div", "", { className: "ats-scale-controls" });
    scaleControls.append(row("TokenScale", tokenScale), scaleValue, resetScale);
    showScale();
    this.actorName = el("input", "", { type: "text", maxLength: 100 });
    this.actorName.addEventListener("input", () => this.syncButtons());
    this.actorType = el("select");
    for (const type of actorTypes()) {
      const key = CONFIG.Actor.typeLabels?.[type] ?? "TYPES.Actor." + type;
      const label = ["character", "npc", "familiar", "companion"].includes(type)
        ? t("Type_" + type) : (game.i18n.has(key) ? english(key) : type);
      this.actorType.add(new Option(label, type));
    }
    if (actorTypes().includes("npc")) this.actorType.value = "npc";
    this.actorFolder = el("select");
    this.loadFolders(this.actorFolder, "Actor");
    this.createButton = button("CreateActor", () => this.run(() => this.createActor()));
    editor.append(this.preview, el("p", t("MoveHint")), row("Frame", frame),
      row("Zoom", this.zoomInput), button("Reset", () => this.reset()));
    if (game.system.id === "pf2e") editor.append(row("CreatureSize", this.creatureSize));
    editor.append(scaleControls,
      row("Actor", this.actors), actions, el("hr"),
      row("ActorName", this.actorName), row("ActorType", this.actorType),
      row("ActorFolder", this.actorFolder), this.createButton);

    this.mapPanel = el("section", "", { className: "ats-editor ats-map" });
    this.mapPreview = el("img", "", { alt: "", hidden: true });
    this.sceneName = el("input", "", { type: "text", maxLength: 100 });
    this.sceneFolder = el("select");
    this.loadFolders(this.sceneFolder, "Scene");
    this.createSceneButton = button("CreateScene", () => this.run(() => this.createScene()));
    this.mapPanel.append(this.mapPreview, row("SceneName", this.sceneName),
      row("SceneFolder", this.sceneFolder), this.createSceneButton);
    root.append(browser, editor, this.mapPanel);
    container.append(modes, root);
    return container;
  }

  _replaceHTML(root, content) {
    content.replaceChildren(root);
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.setMode(this.mode);
    void this.browse(this.directory);
    void this.selectFrame(this.frame);
  }

  setMode(mode) {
    this.mode = mode;
    const maps = mode === "maps";
    this.editor.hidden = maps;
    this.mapPanel.hidden = !maps;
    this.actorMode.setAttribute("aria-pressed", String(!maps));
    this.mapMode.setAttribute("aria-pressed", String(maps));
    this.syncButtons();
  }

  refreshActors() {
    this.actors.replaceChildren(new Option(t("ChooseActor"), ""));
    for (const actor of game.actors.contents.filter(a => a.canUserModify(game.user, "update"))
      .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang))) {
      const folder = actor.folder?.name;
      this.actors.add(new Option(folder ? actor.name + " · " + folder : actor.name, actor.id));
    }
    this.actors.value = this.actorId ?? "";
  }

  loadFolders(select, type) {
    const folders = game.folders.contents.filter(folder => folder.type === type);
    const options = folders.map(folder => {
      const names = [folder.name];
      for (let parent = folder.folder; parent; parent = parent.folder) names.unshift(parent.name);
      return new Option(names.join(" / "), folder.id);
    });
    options.sort((a, b) => a.text.localeCompare(b.text, game.i18n.lang, { numeric: true }));
    select.replaceChildren(new Option(t("FolderRoot"), ""), ...options);
  }

  selectedFolder(select, type) {
    const id = select.value || null;
    if (id && game.folders.get(id)?.type !== type) {
      this.loadFolders(select, type);
      throw new Error(t("FolderMissing"));
    }
    return id;
  }

  async browse(directory) {
    const version = this.browseVersion = (this.browseVersion ?? 0) + 1;
    this.directory = directory;
    this.path.textContent = directory;
    this.parentButton.disabled = directory === worldPath();
    this.grid.replaceChildren(el("p", t("Loading")));
    try {
      const result = await picker().browse("data", directory);
      if (version !== this.browseVersion) return;
      const folders = (result.dirs ?? []).map(path => {
        const node = button("Folder", () => this.browse(path));
        node.textContent = "📁 " + nameOf(path);
        return [path, node];
      });
      const images = (result.files ?? []).filter(path => imagePattern.test(path)).map(path => {
        const node = button("Select", () => this.selectImage(path));
        const img = el("img", "", { alt: "", loading: "lazy", decoding: "async", src: route(path) });
        node.replaceChildren(img, el("span", nameOf(path)));
        return [path, node];
      });
      const sort = (a, b) => nameOf(a[0]).localeCompare(nameOf(b[0]), game.i18n.lang, { numeric: true });
      const entries = [...folders.sort(sort), ...images.sort(sort)];
      this.grid.replaceChildren(...entries.map(([path, node]) => {
        node.title = nameOf(path);
        node.dataset.name = nameOf(path).toLocaleLowerCase();
        node.hidden = !node.dataset.name.includes(this.search.value.toLocaleLowerCase().trim());
        return node;
      }));
      if (!entries.length) this.grid.append(el("p", t("Empty")));
    } catch (error) {
      if (version === this.browseVersion) {
        this.grid.replaceChildren(el("p", t("BrowseError")));
        console.error(ID, error);
      }
    }
  }

  async selectImage(path) {
    const version = this.imageVersion = (this.imageVersion ?? 0) + 1;
    this.imagePending = true;
    this.syncButtons();
    try {
      const image = await loadImage(route(path));
      if (version !== this.imageVersion) return;
      this.image = image;
      this.imagePath = path;
      this.mapPreview.src = image.src;
      this.mapPreview.alt = nameOf(path);
      this.mapPreview.hidden = false;
      this.sceneName.placeholder = this.defaultSceneName();
      this.reset();
    } catch (error) {
      if (version === this.imageVersion) this.report(error, "ImageError");
    } finally {
      if (version === this.imageVersion) {
        this.imagePending = false;
        this.syncButtons();
      }
    }
  }

  async selectFrame(frame) {
    this.frame = frame;
    const version = this.frameVersion = (this.frameVersion ?? 0) + 1;
    this.framePending = true;
    this.frameError = false;
    this.frameImage = null;
    this.draw();
    this.syncButtons();
    try {
      const image = frame[1] ? await loadImage(route("modules/" + ID + "/gm/frames/" + frame[1] + ".png")) : null;
      if (version === this.frameVersion) this.frameImage = image;
    } catch (error) {
      if (version === this.frameVersion) {
        this.frameError = true;
        this.report(error, "FrameError");
      }
    } finally {
      if (version === this.frameVersion) {
        this.framePending = false;
        this.draw();
        this.syncButtons();
      }
    }
  }

  bindPreview(canvas) {
    let drag;
    canvas.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || !this.image) return;
      event.stopPropagation();
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId) return;
      const width = canvas.getBoundingClientRect().width;
      this.x += (event.clientX - drag.x) / width;
      this.y += (event.clientY - drag.y) / width;
      drag.x = event.clientX;
      drag.y = event.clientY;
      this.draw();
    });
    canvas.addEventListener("lostpointercapture", () => { drag = null; });
    canvas.addEventListener("wheel", event => {
      if (!this.image) return;
      event.preventDefault();
      this.setZoom(this.zoom * (event.deltaY < 0 ? 1.08 : 1 / 1.08));
    }, { passive: false });
    canvas.addEventListener("keydown", event => {
      const vectors = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const vector = vectors[event.key];
      if (!vector || !this.image) return;
      event.preventDefault();
      event.stopPropagation();
      this.x += vector[0] * 0.015;
      this.y += vector[1] * 0.015;
      this.draw();
    });
  }

  setZoom(value) {
    this.zoom = Math.min(5, Math.max(0.25, value));
    this.zoomInput.value = this.zoom;
    this.draw();
  }

  reset() {
    this.x = this.y = 0;
    this.setZoom(1);
  }

  draw(canvas = this.preview) {
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    const mid = size / 2;
    const radius = this.frame[2];
    ctx.clearRect(0, 0, size, size);
    if (this.image) {
      const iw = this.image.naturalWidth;
      const ih = this.image.naturalHeight;
      const factor = 2 * radius * this.zoom / Math.min(iw, ih);
      const w = iw * factor;
      const h = ih * factor;
      ctx.save();
      ctx.beginPath();
      ctx.arc(mid, mid, radius * size, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(this.image, (0.5 + this.x - w / 2) * size, (0.5 + this.y - h / 2) * size, w * size, h * size);
      ctx.restore();
    }
    if (this.frameImage) ctx.drawImage(this.frameImage, 0, 0, size, size);
  }

  syncButtons() {
    const disabled = this.busy || !this.image || this.imagePending || this.framePending || this.frameError;
    this.exportButton.disabled = disabled;
    this.assignButton.disabled = disabled || !this.actors.value;
    this.createButton.disabled = disabled || !this.actorName.value.trim() || !this.actorType.value;
    this.createSceneButton.disabled = this.busy || !this.imagePath || this.imagePending;
  }

  async run(action) {
    if (this.busy) return;
    this.busy = true;
    this.syncButtons();
    try { await action(); }
    catch (error) { this.report(error, "ActionError"); }
    finally {
      this.busy = false;
      this.syncButtons();
    }
  }

  report(error, key) {
    console.error(ID, error);
    ui.notifications.error(t(key) + (error?.message ? " " + error.message : ""));
  }

  async webp() {
    const canvas = el("canvas", "", { width: 512, height: 512 });
    this.draw(canvas);
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob?.type === "image/webp") resolve(blob);
        else reject(new Error(t("EncodeError")));
      }, "image/webp", 0.75);
    });
  }

  async download() {
    const url = URL.createObjectURL(await this.webp());
    el("a", "", { href: url, download: "token.webp" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async uploadFile(dir, file) {
    const result = await picker().upload("data", dir, file, {}, { notify: false });
    if (!result?.path) throw new Error(result?.message ?? t("UploadError"));
    return result.path;
  }

  tokenSettings(type, actor) {
    const prototypeToken = { texture: {}, randomImg: false, ring: { enabled: false } };
    const update = { prototypeToken };
    const pf2e = game.system.id === "pf2e";
    const size = pf2e ? this.creatureSize.value : "";
    const scale = this.sceneTokenScale;
    const manualScale = scale !== null;
    if (manualScale) {
      const texture = actor?.prototypeToken.texture;
      prototypeToken.texture.scaleX = texture?.scaleX < 0 ? -scale : scale;
      prototypeToken.texture.scaleY = texture?.scaleY < 0 ? -scale : scale;
    }
    if (size) {
      prototypeToken.width = prototypeToken.height = pf2eSizes[size];
      if (pf2eCreatureTypes.has(type)) update.system = { traits: { size: { value: size } } };
    }
    if (pf2e && (manualScale || size && !update.system)) {
      prototypeToken.flags = { pf2e: {} };
      if (manualScale) prototypeToken.flags.pf2e.autoscale = false;
      if (size && !update.system) prototypeToken.flags.pf2e.linkToActorSize = false;
    }
    return update;
  }

  async assign() {
    const actor = game.actors.get(this.actorId);
    if (!actor?.canUserModify(game.user, "update")) throw new Error(t("ActorMissing"));
    const update = this.tokenSettings(actor.type, actor);
    const path = await this.saveToken();
    update.prototypeToken.texture.src = path;
    try {
      const updated = await actor.update(update);
      if (!updated && actor.prototypeToken.texture.src !== path) throw new Error(t("ActorUpdateCancelled"));
    } catch (error) {
      throw new Error(t("AssignError") + " " + path + ". " + error.message);
    }
    ui.notifications.info(game.i18n.format("USIStudio.Assigned", { name: actor.name }));
  }

  async createActor() {
    const name = this.actorName.value.trim();
    const type = this.actorType.value;
    if (!name || !actorTypes().includes(type)) throw new Error(t("ActorDetails"));
    const folder = this.selectedFolder(this.actorFolder, "Actor");
    const img = this.imagePath;
    const settings = this.tokenSettings(type);
    const src = await this.saveToken();
    settings.prototypeToken.texture.src = src;
    try {
      const actor = await foundry.documents.Actor.implementation.create({
        name, type, folder, img, ...settings
      });
      if (!actor) throw new Error(t("ActorUpdateCancelled"));
      this.actorId = actor.id;
    } catch (error) {
      throw new Error(t("CreateError") + " " + src + ". " + error.message);
    }
    if (this.actorName.value.trim() === name) this.actorName.value = "";
    this.refreshActors();
    ui.notifications.info(game.i18n.format("USIStudio.Created", { name }));
  }

  defaultSceneName() {
    return nameOf(this.imagePath).replace(imagePattern, "").trim().slice(0, 100) || t("NewScene");
  }

  async createScene() {
    const Scene = foundry.documents.Scene.implementation;
    const name = this.sceneName.value.trim() || this.defaultSceneName();
    const folder = this.selectedFolder(this.sceneFolder, "Scene");
    const levelId = foundry.utils.randomID();
    const scene = await Scene.create({
      name, folder, active: false,
      width: this.image.naturalWidth, height: this.image.naturalHeight,
      initialLevel: levelId,
      levels: [{ _id: levelId, name: t("GroundLevel"), background: { src: this.imagePath } }]
    }, { renderSheet: false });
    if (!scene) throw new Error(t("SceneCancelled"));
    if (this.sceneName.value.trim() === name) this.sceneName.value = "";
    ui.notifications.info(game.i18n.format("USIStudio.SceneCreated", { name: scene.name }));
  }

  async saveToken() {
    const blob = await this.webp();
    const dir = worldPath() + "/aftermath-tokens";
    const files = picker();
    const root = await files.browse("data", worldPath());
    if (!root.dirs?.some(path => nameOf(path) === "aftermath-tokens")) {
      try { await files.createDirectory("data", dir); }
      catch (error) {
        const retry = await files.browse("data", worldPath());
        if (!retry.dirs?.some(path => nameOf(path) === "aftermath-tokens")) throw error;
      }
    }
    const suffix = Array.from(crypto.getRandomValues(new Uint32Array(2)), n => n.toString(16)).join("-");
    const file = new File([blob], "token-" + suffix + ".webp", { type: "image/webp" });
    return this.uploadFile(dir, file);
  }
}

let studio;
export function openStudio(mode = "actors") {
  if (!game.user.isGM) return;
  game.modules.get(ID).api?.prepareGM?.();
  globalThis.AftermathQuickDirectories?.close();
  if (!studio?.rendered) {
    studio = new Studio();
    studio.mode = mode;
    void studio.render({ force: true });
  } else {
    studio.setMode(mode);
    void studio.maximize();
    studio.bringToFront();
  }
}

export function installStudio() {
  game.keybindings.register(ID, "openStudio", {
    name: "USIStudio.Title", hint: "USIStudio.OpenHint", restricted: true,
    editable: [{ key: "KeyT", modifiers: ["Alt", "Shift"] }],
    onDown: () => { openStudio(); return true; }
  });

for (const [hook, label, mode] of [
  ["renderActorDirectory", "Title", "actors"],
  ["renderSceneDirectory", "MapStudio", "maps"]
]) {
  Hooks.on(hook, (_app, html) => {
    if (!game.user.isGM || html.querySelector(".ats-launch")) return;
    const launch = button(label, () => openStudio(mode));
    launch.className = "ats-launch";
    (html.querySelector(".directory-header") ?? html).prepend(launch);
  });
}

}

export { Studio, frames, el, button, loadImage, imagePattern, route, t };

