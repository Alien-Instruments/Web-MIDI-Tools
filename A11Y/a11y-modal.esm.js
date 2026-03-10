export class A11yModal {
  constructor({ mount } = {}) {
    this.mount = mount || document.body;
    this._active = null;
    this._previousFocus = null;

    this.root = document.createElement("div");
    this.root.setAttribute("aria-live", "polite");
    this.root.className = "a11y-modal-root";
    this.mount.appendChild(this.root);
  }

  _open({
    title,
    bodyContent,
    labelledById,
    describedById,
    buttons,
    className,
  } = {}) {
    return new Promise((resolve) => {
      this._previousFocus = document.activeElement;

      const backdrop = document.createElement("div");
      backdrop.className = "am-backdrop";

      const dialog = document.createElement("div");
      dialog.className = "am-dialog";
      if (className)
        className.split(/\s+/).forEach((c) => c && dialog.classList.add(c));
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");

      const headingId =
        labelledById || `am-title-${Math.random().toString(36).slice(2)}`;
      const descId =
        describedById || `am-desc-${Math.random().toString(36).slice(2)}`;
      dialog.setAttribute("aria-labelledby", headingId);
      dialog.setAttribute("aria-describedby", descId);

      const header = document.createElement("div");
      header.className = "am-header";
      const h = document.createElement("h2");
      h.id = headingId;
      h.textContent = title || "Dialog";
      header.appendChild(h);

      const body = document.createElement("div");
      body.className = "am-body";
      body.id = descId;
      body.appendChild(bodyContent || document.createElement("div"));

      const footer = document.createElement("div");
      footer.className = "am-footer";

      (buttons || []).forEach((b) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = `am-btn ${b.class || ""}`.trim();
        el.textContent = b.text;
        el.addEventListener("click", () => close(b.value));
        footer.appendChild(el);
      });

      dialog.append(header, body, footer);
      backdrop.appendChild(dialog);
      this.root.appendChild(backdrop);
      this._active = backdrop;

      const focusables = () =>
        dialog.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );

      const keyHandler = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          close(null);
        } else if (e.key === "Tab") {
          const fs = focusables();
          if (!fs.length) return;
          const first = fs[0],
            last = fs[fs.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      };
      document.addEventListener("keydown", keyHandler, true);

      let settled = false;
      const cleanup = () => {
        document.removeEventListener("keydown", keyHandler, true);
        backdrop.remove();
        this._active = null;
        if (this._previousFocus && this._previousFocus.focus)
          this._previousFocus.focus();
      };
      const close = (value) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(value);
      };

      backdrop.addEventListener("mousedown", (e) => {
        if (e.target === backdrop) close(null);
      });
      setTimeout(() => {
        (focusables()[0] || dialog).focus();
      }, 0);
    });
  }

  async alert({
    title = "Notice",
    message = "",
    okText = "OK",
    className,
  } = {}) {
    const p = document.createElement("p");
    p.textContent = message;
    await this._open({
      title,
      bodyContent: p,
      className,
      buttons: [{ text: okText, value: true, class: "primary", role: "ok" }],
    });
  }

  async confirm({
    title = "Confirm",
    message = "",
    confirmText = "OK",
    cancelText = "Cancel",
    className,
  } = {}) {
    const p = document.createElement("p");
    p.textContent = message;
    const result = await this._open({
      title,
      bodyContent: p,
      className,
      buttons: [
        { text: cancelText, value: false },
        { text: confirmText, value: true, class: "primary" },
      ],
    });
    return !!result;
  }

  async prompt({
    title = "Input",
    label = "",
    value = "",
    placeholder = "",
    okText = "Save",
    cancelText = "Cancel",
    validate,
    className,
  } = {}) {
    const wrap = document.createElement("div");
    const id = `am-input-${Math.random().toString(36).slice(2)}`;
    const lab = document.createElement("label");
    lab.setAttribute("for", id);
    lab.textContent = label || "Value";
    const input = document.createElement("input");
    input.id = id;
    input.className = "am-input";
    input.value = value;
    input.placeholder = placeholder;
    const sr = document.createElement("div");
    sr.className = "sr-only";
    sr.id = `${id}-err`;
    wrap.append(lab, input, sr);

    const result = await this._open({
      title,
      bodyContent: wrap,
      className,
      buttons: [
        { text: cancelText, value: null },
        { text: okText, value: "__ok__", class: "primary" },
      ],
    });

    if (result === "__ok__") {
      const val = input.value.trim();
      if (typeof validate === "function") {
        const msg = validate(val);
        if (msg) {
          await this.alert({ title: "Please fix", message: msg, className });
          return this.prompt({
            title,
            label,
            value: val,
            placeholder,
            okText,
            cancelText,
            validate,
            className,
          });
        }
      }
      return val || null;
    }
    return null;
  }
}
