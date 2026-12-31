import { Studio, frames, el, button, loadImage, imagePattern, route, t } from "./studio.mjs";

// Reuse the studio's crop controls and encoder, but return the image through
// Foundry's original picker. No actors are created or independently updated.
class PickerEditor extends Studio {
  frame = frames[0];
  circular = false;

  build(filePicker) {
    this.filePicker = filePicker;
    this.panel = el("aside", "", { className: "ats-editor ats-picker-editor" });
    this.panel.setAttribute("aria-label", t("PickerEditor"));
    this.widthInput = el("input", "", { type: "range", min: 900, max: 1600, step: 20, value: 1200 });
    this.widthInput.setAttribute("aria-label", t("PickerWidth"));
    this.widthInput.addEventListener("input", () => this.resizePicker());
    this.preview = el("canvas", "", { width: 512, height: 512, tabIndex: 0 });
    this.preview.setAttribute("aria-label", t("Preview"));
    this.bindPreview(this.preview);
    const row = (key, input) => {
      const label = el("label", t(key));
      input.setAttribute("aria-label", t(key));
      label.append(input);
      return label;
    };
    const frame = el("select");
    for (const [key] of frames) frame.add(new Option(t("Frame_" + key), key));
    frame.value = this.frame[0];
    frame.addEventListener("change", () => void this.selectFrame(frames.find(f => f[0] === frame.value)));
    this.zoomInput = el("input", "", { type: "range", min: 0.25, max: 5, step: 0.01, value: 1 });
    this.zoomInput.addEventListener("input", () => this.setZoom(Number(this.zoomInput.value)));
    const circular = el("input", "", { type: "checkbox" });
    circular.addEventListener("change", () => { this.circular = circular.checked; this.draw(); });
    this.status = el("p", t("PickerHint"), { className: "ats-picker-status" });
    this.status.setAttribute("aria-live", "polite");
    this.applyButton = button("PickerApply", () => void this.run(() => this.apply()));
    this.exportButton = button("Download", () => void this.run(() => this.download()));
    this.panel.append(el("h3", t("PickerEditor")), row("PickerWidth", this.widthInput), this.preview, this.status,
      el("p", t("MoveHint")), row("Frame", frame), row("CircularCrop", circular),
      row("Zoom", this.zoomInput), button("Reset", () => this.reset()),
      this.applyButton, this.exportButton, el("p", t("PickerTargetHint")));
    // Keep controls inside the existing form from submitting it on Enter.
    this.panel.addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); }
    });
    this.syncButtons();
    return this.panel;
  }

  resizePicker() {
    const root = this.panel.closest(".ats-picker");
    if (!root) return;
    const view = root.ownerDocument.defaultView;
    const width = Math.min(Number(this.widthInput.value), view.innerWidth - 24);
    root.style.setProperty("--ats-picker-width", `${width}px`);
    this.filePicker.setPosition({ width, height: "auto" });
  }

  async selectImage(path) {
    if (!path || !imagePattern.test(path.split(/[?#]/)[0])) {
      this.imageVersion = (this.imageVersion ?? 0) + 1;
      this.image = null;
      this.imagePath = null;
      this.imagePending = false;
      this.pendingPath = null;
      this.status.textContent = t("PickerHint");
      this.draw();
      this.syncButtons();
      return;
    }
    if (path === this.imagePath || path === this.pendingPath) return;
    const version = this.imageVersion = (this.imageVersion ?? 0) + 1;
    this.pendingPath = path;
    this.imagePending = true;
    this.status.textContent = t("Loading");
    this.syncButtons();
    try {
      const image = await loadImage(route(path));
      if (version !== this.imageVersion) return;
      this.image = image;
      this.imagePath = path;
      this.status.textContent = path.split("/").at(-1);
      this.reset();
    } catch (error) {
      if (version !== this.imageVersion) return;
      this.image = null;
      this.imagePath = null;
      this.status.textContent = t("ImageError");
      this.draw();
      this.report(error, "ImageError");
    } finally {
      if (version === this.imageVersion) {
        this.imagePending = false;
        this.pendingPath = null;
        this.syncButtons();
      }
    }
  }

  draw(canvas = this.preview) {
    if (!canvas) return;
    if (this.circular || this.frame[1]) return super.draw(canvas);
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    if (!this.image) return;
    const factor = size * this.zoom / Math.max(this.image.naturalWidth, this.image.naturalHeight);
    const w = this.image.naturalWidth * factor;
    const h = this.image.naturalHeight * factor;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(this.image, (0.5 + this.x) * size - w / 2, (0.5 + this.y) * size - h / 2, w, h);
  }

  syncButtons() {
    const disabled = this.busy || !this.image || this.imagePending || this.framePending || this.frameError;
    if (this.applyButton) this.applyButton.disabled = disabled;
    if (this.exportButton) this.exportButton.disabled = disabled;
    if (this.panel) {
      for (const control of this.panel.querySelectorAll("input, select, button")) {
        if (control !== this.applyButton && control !== this.exportButton) control.disabled = this.busy;
      }
    }
  }

  async apply() {
    if (!this.image || this.imagePending || this.framePending || this.frameError) return;
    const fp = this.filePicker;
    // Save first: an upload failure must leave the NPC and picker unchanged.
    const path = await this.saveToken();
    if (!fp.rendered) return;
    if (fp.field) {
      fp.field.value = path;
      fp.field.dispatchEvent(new Event("change", { bubbles: true, cancelable: true }));
    }
    if (fp.callback) await fp.callback(path, fp);
    await fp.close();
  }
}

const editors = new WeakMap();
export function installPicker(){
Hooks.on("renderFilePicker", (fp, html) => {
  if (!game.user.isGM || fp.options.tileSize || !["image", "imagevideo", "texture", "graphics"].includes(fp.type)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  const content = root?.querySelector(".window-content");
  if (!content) return;
  let editor = editors.get(fp);
  if (!editor) {
    editor = new PickerEditor();
    editor.build(fp);
    editors.set(fp, editor);
    root.addEventListener("submit", event => {
      if (editor.busy) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, { capture: true });
    // Listen on the application element, which survives partial body renders.
    root.addEventListener("click", event => {
      if (editor.busy) return;
      const row = event.target.closest?.('[data-action="pickFile"]');
      if (row && root.contains(row)) void editor.selectImage(row.dataset.path);
    });
    root.addEventListener("change", event => {
      if (event.target.name === "file" && !editor.busy) void editor.selectImage(event.target.value);
    });
  }
  root.classList.add("ats-picker");
  if (editor.panel.parentElement !== content) content.append(editor.panel);
  if (!editor.initialized) {
    editor.initialized = true;
    editor.resizePicker();
    // Foundry may reapply its 560px default as the render finishes.
    // Resize again after that pass, with CSS keeping the columns usable meanwhile.
    requestAnimationFrame(() => { if (fp.rendered) editor.resizePicker(); });
    void editor.selectFrame(editor.frame);
  }
  // Browsing folders or changing display mode preserves the current crop.
  if (!editor.busy && (!editor.selectionInitialized || fp.request !== editor.lastRequest)) {
    editor.selectionInitialized = true;
    editor.lastRequest = fp.request;
    const selected = root.querySelector('input[name="file"]')?.value;
    if (selected) void editor.selectImage(selected);
  }
});

Hooks.on("closeFilePicker", fp => {
  const editor = editors.get(fp);
  if (!editor) return;
  editor.imageVersion = (editor.imageVersion ?? 0) + 1;
  editor.frameVersion = (editor.frameVersion ?? 0) + 1;
  editors.delete(fp);
});

}
