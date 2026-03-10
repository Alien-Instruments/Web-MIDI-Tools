// ---- modal helpers -----------------
function getModal() {
  // If already constructed (or explicitly set), return it (can be null)
  if ("__modal" in window && window.__modal !== undefined) {
    return window.__modal;
  }
  if (window.A11yModal) {
    window.__modal = new window.A11yModal();
    return window.__modal;
  }
  window.__modal = null;
  return null;
}

const ui = {
  alert: async ({ title = "Notice", message = "", className = "" } = {}) => {
    const modal = getModal();
    return modal ? modal.alert({ title, message, className }) : alert(message);
  },
  confirm: async ({
    title = "Confirm",
    message = "",
    confirmText = "OK",
    cancelText = "Cancel",
    className = "",
  } = {}) => {
    const modal = getModal();
    return modal
      ? modal.confirm({ title, message, confirmText, cancelText, className })
      : confirm(message);
  },
  prompt: async ({
    title = "Input",
    label = "Value",
    value = "",
    placeholder = "",
    okText = "Save",
    cancelText = "Cancel",
    validate,
    className = "",
  } = {}) => {
    const modal = getModal();
    if (modal) {
      return modal.prompt({
        title,
        label,
        value,
        placeholder,
        okText,
        cancelText,
        validate,
        className,
      });
    }
    const r = prompt(label, value);
    if (validate) {
      const msg = validate(r?.trim() || "");
      if (msg) {
        alert(msg);
        return null;
      }
    }
    return (r && r.trim()) || null;
  },
};

(function () {
  // ---- config --------------------------------------------------------------
  const DEFAULT_VARS = {
    "--color-bg": "#ffffff",
    "--color-text": "#111111",
    "--color-link": "#777777",
    "--color-border": "#000000",
    "--border-radius": "6px",
    "--border-thickness": "2px",
    "--color-focus": "#000000",
    "--focus-size": "4px",
    "--focus-style": "dashed",
    "--color-shadow": "#000000",
    "--shadow-size": "6px",
    "--color-btn-brd": "#111111",
    "--color-btn-fill": "#ffffff",
    "--color-btn-font": "#111111",
    "--button-radius": "5px",
    "--color-slt-brd": "#111111",
    "--color-slt-fill": "#ffffff",
    "--color-slt-font": "#111111",
    "--select-radius": "2px",
    "--color-lbl-brd": "#ffffff",
    "--color-lbl-fill": "#ABABAB",
    "--color-lbl-font": "#111111",
    "--label-radius": "2px",
    "--color-title-brd": "#000000",
    "--color-title-fill": "#ffffff",
    "--color-title-font": "#000000",
    "--color-slid-track": "#565656",
    "--color-slid-thumb": "#313131",
    "--color-slid-outline": "#ffffff",
    "--color-pop-brd": "#000000",
    "--color-pop-fill": "#ffffff",
    "--color-pop-font": "#000000",
    "--color-list-brd": "#000000",
    "--color-list-fill": "#ffffff",
    "--color-list-font": "#000000",
    "--color-list-high": "#565656",
    // fonts
    "--font-family": "Arial, sans-serif",
    "--font-size": "20pt",
    "--font-weight": "normal",
    "--font-style": "normal",
    "--font-variant": "normal",
    "--font-dec": "normal",
    "--underline-offset": "2px",
    "--letter-space": "normal",
    "--word-space": "normal",
    "--line-space": "normal",
    "--text-tran": "none",
    // Add more as needed
  };

  const VAR_META = {
    "--color-bg": { label: "Page Background", group: "Page" },
    "--color-text": { label: "Font", group: "Page" },
    "--color-link": { label: "Links", group: "Page" },
    "--color-border": { label: "Borders", group: "Page" },
    "--color-focus": { label: "Focus", group: "Page" },
    "--focus-size": {
      label: "Focus Size",
      group: "Page",
      type: "select",
      options: ["1px", "2px", "3px", "4px", "5px", "6px"],
    },
    "--focus-style": {
      label: "Focus Style",
      group: "Page",
      type: "select",
      options: [
        "dotted",
        "solid",
        "dashed",
        "double",
        "groove",
        "ridge",
        "hidden",
      ],
    },
    "--border-radius": {
      label: "Border Radius",
      group: "Page",
      type: "select",
      options: [
        "1px",
        "2px",
        "3px",
        "4px",
        "5px",
        "6px",
        "7px",
        "8px",
        "9px",
        "10px",
      ],
    },
    "--border-thickness": {
      label: "Border Thickness",
      group: "Page",
      type: "select",
      options: [
        "1px",
        "2px",
        "3px",
        "4px",
        "5px",
        "6px",
        "7px",
        "8px",
        "9px",
        "10px",
      ],
    },
    "--color-shadow": { label: "Shadow Color", group: "Page" },
    "--shadow-size": {
      label: "Shadow Size",
      group: "Page",
      type: "select",
      options: ["0px", "1px", "2px", "3px", "4px", "5px", "6px", "7px", "8px"],
    },
    // Button
    "--color-btn-brd": { label: "Button Border", group: "Button" },
    "--color-btn-fill": { label: "Button Fill", group: "Button" },
    "--color-btn-font": { label: "Button Font", group: "Button" },
    "--button-radius": {
      label: "Corner Radius",
      group: "Button",
      type: "select",
      options: ["2px", "3px", "4px", "5px", "6px", "7px", "8px", "9px", "10px"],
    },
    // Menu
    "--color-slt-brd": { label: "Menu Border", group: "Menu" },
    "--color-slt-fill": { label: "Menu Fill", group: "Menu" },
    "--color-slt-font": { label: "Menu Font", group: "Menu" },
    "--select-radius": {
      label: "Corner Radius",
      group: "Menu",
      type: "select",
      options: ["2px", "3px", "4px", "5px", "6px", "7px", "8px", "9px", "10px"],
    },
    // Label
    "--color-lbl-brd": { label: "Label Border", group: "Label" },
    "--color-lbl-fill": { label: "Label Fill", group: "Label" },
    "--color-lbl-font": { label: "Label Font", group: "Label" },
    "--label-radius": {
      label: "Corner Radius",
      group: "Label",
      type: "select",
      options: ["2px", "3px", "4px", "5px", "6px", "7px", "8px", "9px", "10px"],
    },
    //Tool Tips
    "--color-title-brd": { label: "Tool Tip Border", group: "Tool Tips" },
    "--color-title-fill": { label: "Tool Tip Fill", group: "Tool Tips" },
    "--color-title-font": { label: "Tool Tip Font", group: "Tool Tips" },
    //Slider
    "--color-slid-track": {
      label: "Slider Track",
      group: "Slider",
      // Adds a slider for opacity
      type: "hex8",
      alpha: 0.12,
    },
    "--color-slid-thumb": { label: "Slider Thumb", group: "Slider" },
    "--color-slid-outline": { label: "Slider Outline", group: "Slider" },

    // Pop up
    "--color-pop-brd": { label: "Pop Up Outline", group: "Pop Up" },
    "--color-pop-fill": { label: "Pop Up Fill", group: "Pop Up" },
    "--color-pop-font": { label: "Pop Up Font", group: "Pop Up" },
    //MIDI message table
    "--color-list-brd": { label: "List Outline", group: "List" },
    "--color-list-fill": { label: "List Fill", group: "List" },
    "--color-list-font": { label: "List Font", group: "List" },
    "--color-list-high": {
      label: "List Highlight",
      group: "List",
      type: "hex8",
      alpha: 0.12,
    },
    // Fonts
    "--font-family": {
      label: "Font Family",
      group: "Fonts",
      type: "select",
      options: [
        "Arial",
        "Helvetica",
        "Verdana",
        "Tahoma",
        "Trebuchet MS",
        "Times New Roman",
        "Georgia",
        "Courier New",
        "OpenDyslexic",
        "monospace",
      ],
    },
    "--font-size": {
      label: "Font Size",
      group: "Fonts",
      type: "select",
      options: ["10pt", "12pt", "14pt", "16pt", "18pt", "20pt", "22pt", "24pt"],
    },
    "--font-weight": {
      label: "Font Weight",
      group: "Fonts",
      type: "select",
      options: ["normal", "bold"],
    },
    "--font-style": {
      label: "Font Style",
      group: "Fonts",
      type: "select",
      options: ["normal", "italic", "oblique"],
    },
    "--font-variant": {
      label: "Font Variant",
      group: "Fonts",
      type: "select",
      options: ["normal", "small-caps", "all-small-caps"],
    },
    "--font-dec": {
      label: "Underline",
      group: "Fonts",
      type: "select",
      options: [
        "normal",
        "underline",
        "underline dashed",
        "underline dotted",
        "underline double",
      ],
    },
    "--underline-offset": {
      label: "Underline Offset",
      group: "Fonts",
      type: "select",
      options: ["2px", "3px", "4px", "5px", "6px", "7px", "8px"],
    },
    "--letter-space": {
      label: "Letter Spacing",
      group: "Fonts",
      type: "select",
      options: [
        "normal",
        "1px",
        "2px",
        "3px",
        "4px",
        "5px",
        "6px",
        "7px",
        "8px",
      ],
    },
    "--word-space": {
      label: "Word Spacing",
      group: "Fonts",
      type: "select",
      options: [
        "normal",
        "1px",
        "2px",
        "3px",
        "4px",
        "5px",
        "6px",
        "7px",
        "8px",
        "9px",
        "10px",
        "12px",
        "14px",
      ],
    },
    "--line-space": {
      label: "Line Spacing",
      group: "Fonts",
      type: "select",
      options: [
        "normal",
        "1px",
        "2px",
        "3px",
        "4px",
        "5px",
        "6px",
        "7px",
        "8px",
        "9px",
        "10px",
        "12px",
        "14px",
      ],
    },
    "--text-tran": {
      label: "Text Transform",
      group: "Fonts",
      type: "select",
      options: ["none", "uppercase", "lowercase", "capitalize"],
    },
    // Add more settings here and they will auto populate into the interface modal,
    // add new groups to the group order below for position within the modal.
  };

  const GROUP_ORDER = [
    "Fonts",
    "Page",
    "Button",
    "Menu",
    "Label",
    "Slider",
    "Tool Tips",
    "Pop Up",
    "List",
  ];

  const STORAGE_KEY = "accessible-theme-vars";
  const CONTAINER_SELECTOR = "#color-controls";

  // ---- presets --------------------------------------------------------------
  const PRESETS_KEY = "accessible-theme-presets";
  const DEFAULT_PRESET_NAME_KEY = "accessible-theme-default-preset";
  const CURRENT_PRESET_NAME_KEY = "accessible-theme-current-preset";
  let currentPresetName = localStorage.getItem(CURRENT_PRESET_NAME_KEY) || "";

  let factoryPresets = {};

  // Resolve factory.json relative to THIS script file
  const FACTORY_JSON_URL = (() => {
    // Prefer the currently executing <script> tag
    const cur = document.currentScript;
    const src =
      (cur && cur.src) ||
      // Fallback: last script on the page
      (document.scripts[document.scripts.length - 1] || {}).src ||
      location.href;
    return new URL("./factory.json", src).toString();
  })();

  async function loadFactoryPresets() {
    try {
      const res = await fetch(FACTORY_JSON_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status} at ${FACTORY_JSON_URL}`);
      const data = await res.json();
      if (data && typeof data === "object") {
        factoryPresets = data;
      }
    } catch (e) {
      console.warn("[theme] Could not load factory presets:", e);
      factoryPresets = {};
    }
  }

  function isFactoryPreset(name) {
    return Object.prototype.hasOwnProperty.call(factoryPresets, name);
  }

  function savePresets(presets) {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
  }

  // ---- helpers -------------------------------------------------------------
  const TOOLTIP_KEY = "accessible-tooltips-enabled";
  function readTooltipPreference() {
    try {
      const raw = localStorage.getItem(TOOLTIP_KEY);
      if (raw == null) return true;
      const parsed = JSON.parse(raw);
      return typeof parsed === "boolean" ? parsed : true;
    } catch {
      return true;
    }
  }
  let tooltipsEnabled = readTooltipPreference();
  let lastFocusBeforeModal = null;

  function closestFromTarget(target, selector) {
    return target instanceof Element ? target.closest(selector) : null;
  }

  function applyTooltipFlag() {
    document.documentElement.setAttribute(
      "data-tooltips",
      tooltipsEnabled ? "off" : "on",
    );
  }

  function setupFallbackModalHookup() {
    // If a dedicated modal controller exists, let it own modal behavior.
    if (window.A11yModal) return;

    const openBtn = document.getElementById("open-cc");
    const modal = document.getElementById("cc-modal");
    const panel = document.getElementById("color-controls");
    if (!openBtn || !modal || !panel) return;

    function syncExpanded(isOpen) {
      openBtn.setAttribute("aria-expanded", String(isOpen));
    }

    function openModal() {
      lastFocusBeforeModal = document.activeElement;
      modal.hidden = false;
      panel.hidden = false;
      syncExpanded(true);

      const focusTarget =
        modal.querySelector("[data-close]") ||
        panel.querySelector("button, input, select, textarea, [tabindex]");
      if (focusTarget && typeof focusTarget.focus === "function") {
        focusTarget.focus();
      }
    }

    function closeModal() {
      modal.hidden = true;
      panel.hidden = true;
      syncExpanded(false);

      if (
        lastFocusBeforeModal &&
        typeof lastFocusBeforeModal.focus === "function"
      ) {
        lastFocusBeforeModal.focus();
      } else {
        openBtn.focus();
      }
    }

    openBtn.addEventListener("click", () => {
      if (modal.hidden) openModal();
      else closeModal();
    });

    modal.addEventListener("click", (e) => {
      if (closestFromTarget(e.target, "[data-close]")) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  const $ = (sel, el = document) => el.querySelector(sel);
  const el = (tag, props = {}, ...children) => {
    const n = document.createElement(tag);
    Object.assign(n, props);
    for (const c of children) n.append(c);
    return n;
  };
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const toAlphaByte = (aFloat) => Math.round(clamp01(parseFloat(aFloat)) * 255);

  async function savePresetAs(name) {
    if (!name) return;
    if (isFactoryPreset(name)) {
      await ui.alert({
        title: "Not allowed",
        message: `"${name}" is a factory preset name and cannot be overwritten.`,
      });
      return;
    }
    presets[name] = { ...vars };
    savePresets(presets);
  }

  async function deletePreset(name) {
    if (isFactoryPreset(name)) {
      await ui.alert({
        title: "Not allowed",
        message: "Factory presets cannot be deleted.",
      });
      return;
    }
    if (!presets[name]) return;
    delete presets[name];
    savePresets(presets);
    if (defaultPresetName === name) {
      defaultPresetName = "";
      localStorage.removeItem(DEFAULT_PRESET_NAME_KEY);
    }
  }

  function loadPreset(name) {
    const p = isFactoryPreset(name) ? factoryPresets[name] : presets[name];
    if (!p) return false;
    vars = { ...vars, ...p };
    currentPresetName = name;
    localStorage.setItem(CURRENT_PRESET_NAME_KEY, currentPresetName);
    applyToRoot();
    save();
    return true;
  }

  // ---- state ---------------------------------------------------------------
  let vars = {
    ...DEFAULT_VARS,
    ...(() => {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      } catch {
        return {};
      }
    })(),
  };
  let presets = (() => {
    try {
      return JSON.parse(localStorage.getItem(PRESETS_KEY)) || {};
    } catch {
      return {};
    }
  })();

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vars));
  }

  function applyToRoot() {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  }

  let defaultPresetName = localStorage.getItem(DEFAULT_PRESET_NAME_KEY) || "";

  // ---- UI ------------------------------------------------------------------
  function makeRow(varName) {
    const meta = VAR_META[varName] || {};
    const friendly = meta.label || varName;
    const type = meta.type || "color";

    const wrap = el("div");
    wrap.dataset.var = varName;
    wrap.dataset.group = meta.group || "Misc";
    wrap.style.display = "grid";
    wrap.style.gridTemplateColumns =
      type === "hex8"
        ? "minmax(12rem, 18rem) 10rem 10rem"
        : "minmax(12rem, 18rem) 1fr";
    wrap.style.alignItems = "center";
    wrap.style.gap = "0.75rem";
    wrap.style.margin = "0.5rem 0";

    const idBase = `ctrl-${varName.replace(/^--/, "").replace(/[^a-z0-9]+/gi, "-")}`;

    // SELECT
    if (type === "select") {
      const select = el("select", { id: idBase });
      (meta.options || []).forEach((opt) => {
        select.append(el("option", { value: opt, textContent: opt }));
      });
      if (vars[varName] != null) {
        const exists = Array.from(select.options).some(
          (o) => o.value === vars[varName],
        );
        if (!exists) {
          select.append(
            el("option", { value: vars[varName], textContent: vars[varName] }),
          );
        }
      }
      select.value = vars[varName];

      select.addEventListener("change", () => {
        vars[varName] = select.value;
        applyToRoot();
        save();
        // Broadcast all var changes (handy for live updates)
        document.dispatchEvent(
          new CustomEvent("theme-var-changed", {
            detail: { name: varName, value: select.value },
          }),
        );
      });

      const label = el("label", { textContent: friendly, htmlFor: idBase });
      wrap.append(label, select);

      return wrap;
    }

    // HEX8 (color + alpha slider)
    if (type === "hex8") {
      const current = vars[varName] || "#000000FF";
      const match = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(current || "");
      const base = match ? `#${match[1]}` : "#000000";
      const alpha = match ? parseInt(match[2], 16) / 255 : 1;

      const colorId = idBase;
      const opacityId = idBase + "-opacity";

      const label = el("label", { textContent: friendly, htmlFor: colorId });

      const colorInput = el("input", {
        type: "color",
        id: colorId,
        value: base,
      });

      const opacityLabel = el("label", {
        textContent: "Opacity",
        htmlFor: opacityId,
      });
      const opacityInput = el("input", {
        id: opacityId,
        type: "range",
        min: 0,
        max: 1,
        step: 0.01,
        value: (meta.alpha ?? alpha).toString(),
      });

      function update() {
        const aa = toAlphaByte(opacityInput.value)
          .toString(16)
          .padStart(2, "0");
        vars[varName] = `${colorInput.value}${aa}`; // #RRGGBBAA
        applyToRoot();
        save();
      }
      colorInput.addEventListener("input", update);
      opacityInput.addEventListener("input", update);

      const opacityContainer = el("div", { className: "opacity-container" });
      opacityContainer.append(opacityLabel, opacityInput);

      wrap.append(label, colorInput, opacityContainer);
      return wrap;
    }

    // COLOR (default)
    const input = el("input", {
      type: "color",
      id: idBase,
      value: vars[varName] || "#000000",
    });
    input.addEventListener("input", () => {
      vars[varName] = input.value;
      applyToRoot();
      save();
    });
    const label = el("label", { textContent: friendly, htmlFor: idBase });
    wrap.append(label, input);
    return wrap;
  }

  function buildUI() {
    const mount = $(CONTAINER_SELECTOR);
    if (!mount) return;

    const title = el("h3", { textContent: "Colors & Fonts" });
    mount.append(title);

    // Tooltip toggle
    const ttWrap = el("div");
    ttWrap.style.display = "grid";
    ttWrap.style.gridTemplateColumns = "minmax(12rem, 18rem) 12rem";
    ttWrap.style.alignItems = "center";
    ttWrap.style.gap = "0.75rem";
    ttWrap.style.margin = "0.25rem 0 0.75rem";
    ttWrap.setAttribute("data-title", "Toggle Tooltips");

    const ttSelect = el("select", { id: "tt-select" });
    ttSelect.setAttribute("aria-label", "Toggle Tooltips");
    ttSelect.append(
      el("option", { value: "on", textContent: "On" }),
      el("option", { value: "off", textContent: "Off" }),
    );
    ttSelect.value = tooltipsEnabled ? "off" : "on";
    ttSelect.addEventListener("change", () => {
      tooltipsEnabled = ttSelect.value === "off";
      localStorage.setItem(TOOLTIP_KEY, JSON.stringify(tooltipsEnabled));
      applyTooltipFlag();
    });
    const ttLabel = el("label", {
      textContent: "Tooltips",
      htmlFor: "tt-select",
    });
    ttWrap.append(ttLabel, ttSelect);
    mount.append(ttWrap);

    // Preset manager UI (selection auto-loads)
    const presetWrap = el("div");
    presetWrap.style.display = "grid";
    presetWrap.style.gridTemplateColumns = "1fr auto auto auto";
    presetWrap.style.gridTemplateRows = "auto auto";
    presetWrap.style.gap = "0.5rem";
    presetWrap.style.alignItems = "center";
    presetWrap.style.margin = "0.5rem 0 0.75rem";

    const presetLabel = el("label", {
      textContent: "Presets",
      htmlFor: "preset-select-2",
    });
    presetLabel.style.gridColumn = "1 / -1";
    presetLabel.style.width = "25rem";
    presetLabel.setAttribute("data-title", "Preset Themes");
    const presetSelect = el("select", { id: "preset-select-2" });
    presetSelect.setAttribute("aria-label", "Select Theme");
    presetSelect.style.width = "26rem";
    function refreshPresetOptions(selectNameToKeep) {
      presetSelect.innerHTML = "";
      presetSelect.append(
        el("option", { value: "", textContent: "-- choose --" }),
      );

      const userNames = Object.keys(presets);
      const factoryNames = Object.keys(factoryPresets);
      const allPresets = [
        ...factoryNames.map((n) => ({ name: n, factory: true })),
        ...userNames.map((n) => ({ name: n, factory: false })),
      ].sort((a, b) => a.name.localeCompare(b.name));

      allPresets.forEach(({ name, factory }) => {
        const label =
          (factory ? "🔒 " : "") +
          (name === defaultPresetName ? `★ ${name}` : name);
        const opt = el("option", { value: name, textContent: label });
        presetSelect.append(opt);
      });

      // Prefer the explicit name passed in, otherwise use the remembered current preset
      const toSelect = selectNameToKeep || currentPresetName || "";
      if (
        toSelect &&
        [...presetSelect.options].some((o) => o.value === toSelect)
      ) {
        presetSelect.value = toSelect;
      } else {
        // fallback to placeholder
        presetSelect.value = "";
      }
    }

    // Initial fill: preselect current (or default if none chosen yet)
    refreshPresetOptions();

    // Create buttons container
    const buttonRow = el("div");
    buttonRow.style.display = "flex";
    buttonRow.style.gap = "0.5rem";
    buttonRow.style.gridColumn = "1 / -1"; // span across full width

    // Auto-load on change
    presetSelect.addEventListener("change", () => {
      const name = presetSelect.value;
      if (!name) return;
      if (loadPreset(name)) {
        // Rebuild, and pass the selection so the new UI shows the chosen preset
        const mount = $(CONTAINER_SELECTOR);
        if (mount) {
          mount.innerHTML = "";
          buildUI();
        }
      }
    });

    const saveAsBtn = el("button", { type: "button", textContent: "Save as…" });
    saveAsBtn.setAttribute("data-title", "Save Current Theme");
    saveAsBtn.onclick = async () => {
      const suggested = currentPresetName || "";
      const name = await ui.prompt({
        title: "Save Theme As",
        label: "Preset name",
        value: suggested,
        validate: (v) => {
          if (!v) return "Name is required";
          if (isFactoryPreset(v))
            return "Factory presets cannot be overwritten.";
          return null;
        },
      });
      if (!name) return;

      if (presets[name]) {
        const ok = await ui.confirm({
          title: "Overwrite preset?",
          message: `Preset "${name}" exists. Overwrite?`,
          confirmText: "Overwrite",
          cancelText: "Cancel",
        });
        if (!ok) return;
      }

      savePresetAs(name);
      refreshPresetOptions(name);
      await ui.alert({ title: "Saved", message: `Saved as "${name}".` });
    };

    const deleteBtn = el("button", { type: "button", textContent: "Delete" });
    deleteBtn.setAttribute("data-title", "Delete Selected Preset");
    deleteBtn.onclick = async () => {
      const name = presetSelect.value;
      if (!name) return;

      if (isFactoryPreset(name)) {
        await ui.alert({
          title: "Not allowed",
          message: "Factory presets cannot be deleted.",
        });
        return;
      }

      const ok = await ui.confirm({
        title: "Delete preset",
        message: `Delete preset "${name}"? This cannot be undone.`,
        confirmText: "Delete",
        cancelText: "Cancel",
      });
      if (!ok) return;

      deletePreset(name);
      refreshPresetOptions("");
    };

    const defaultBtn = el("button", {
      type: "button",
      textContent: "Set Default",
    });
    defaultBtn.setAttribute("data-title", "Set Preset To Default");
    defaultBtn.onclick = () => {
      const name = presetSelect.value;
      if (!name) return;
      defaultPresetName = name;
      localStorage.setItem(DEFAULT_PRESET_NAME_KEY, name);
      refreshPresetOptions(name);
    };

    buttonRow.append(saveAsBtn, deleteBtn, defaultBtn);

    presetWrap.append(presetLabel, presetSelect, buttonRow);
    mount.append(presetWrap);

    // Build groups
    const groups = {};
    Object.keys(vars).forEach((varName) => {
      const g = (VAR_META[varName] && VAR_META[varName].group) || "Misc";
      (groups[g] ||= []).push(varName);
    });

    // Sort groups
    const orderedGroups = Object.keys(groups).sort((a, b) => {
      const ia = GROUP_ORDER.indexOf(a);
      const ib = GROUP_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });

    // Render each group (collapsed by default)
    orderedGroups.forEach((groupName) => {
      const details = el("details");
      details.className = "group";
      details.style.margin = "0.75rem";
      details.style.padding = "0.25rem 0.75rem 0.75rem";

      const summary = el("summary", { textContent: groupName });
      summary.style.cursor = "pointer";
      summary.style.fontWeight = "700";
      summary.style.padding = "0.5rem 0";
      details.append(summary);

      const list = el("div");
      groups[groupName].forEach((varName) => list.append(makeRow(varName)));
      details.append(list);
      mount.append(details);
    });

    // Buttons
    const btns = el("div");
    btns.style.display = "flex";
    btns.style.flexWrap = "wrap";
    btns.style.gap = "0.5rem";
    btns.style.marginTop = "0.75rem";

    const resetBtn = el("button", {
      textContent: "Reset to defaults",
      type: "button",
    });
    resetBtn.onclick = () => {
      vars = { ...DEFAULT_VARS };
      applyToRoot();
      save();
      mount.innerHTML = "";
      buildUI();
    };

    const exportBtn = el("button", {
      textContent: "Export Presets",
      type: "button",
    });
    exportBtn.onclick = () => {
      // Export user presets only (factory are built-in)
      const blob = new Blob([JSON.stringify(presets, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = el("a", { href: url, download: "theme-presets.json" });
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    };

    const importBtn = el("button", {
      textContent: "Import Presets",
      type: "button",
    });
    importBtn.onclick = () => {
      const inp = el("input", { type: "file", accept: "application/json" });
      inp.onchange = () => {
        const file = inp.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(reader.result);
            // Merge *user* presets only
            presets = { ...presets, ...data };
            savePresets(presets);
            mount.innerHTML = "";
            buildUI();
          } catch (e) {
            alert("Invalid JSON");
          }
        };
        reader.readAsText(file);
      };
      inp.click();
    };

    const closeBtn = el("button", { type: "button", textContent: "Close" });
    closeBtn.setAttribute("data-close", ""); // let your modal delegation handle it

    [resetBtn, exportBtn, importBtn, closeBtn].forEach((b) => {
      b.style.cursor = "pointer";
    });
    btns.append(resetBtn, exportBtn, importBtn, closeBtn);
    mount.append(btns);
  }

  // ---- tooltip viewport collision handling ---------------------------------
  function setupTooltipCollisionHandling() {
    let probe = null;

    function ensureProbe() {
      if (probe) return probe;
      probe = document.createElement("div");
      probe.style.position = "fixed";
      probe.style.left = "-99999px";
      probe.style.top = "0";
      probe.style.visibility = "hidden";
      probe.style.pointerEvents = "none";
      probe.style.zIndex = "100000";
      document.body.appendChild(probe);
      return probe;
    }

    function measureTooltip(el) {
      const text = el.getAttribute("data-title") || "";
      const p = ensureProbe();

      // Copy the important visual rules so measurement matches ::after
      const cs = getComputedStyle(el);
      p.textContent = text;
      p.style.fontFamily = cs.fontFamily;
      p.style.fontSize = cs.fontSize;
      p.style.fontWeight = cs.fontWeight;
      p.style.fontStyle = cs.fontStyle;
      p.style.letterSpacing = cs.letterSpacing;
      p.style.wordSpacing = cs.wordSpacing;
      p.style.lineHeight = cs.lineHeight;

      // Match tooltip styling constraints
      p.style.padding = "4px 8px";
      p.style.border = "1px solid transparent";
      p.style.whiteSpace = "normal";
      p.style.overflowWrap = "anywhere";
      p.style.width = "max-content";
      p.style.maxWidth = `min(28rem, ${Math.floor(window.innerWidth * 0.9)}px)`;

      // Force layout
      const rect = p.getBoundingClientRect();
      return rect.width;
    }

    function update(el) {
      if (!el) return;

      // Don’t bother when tooltips are disabled
      if (document.documentElement.getAttribute("data-tooltips") !== "on")
        return;

      const anchor = el.getBoundingClientRect();
      const tooltipW = measureTooltip(el);
      const vw = window.innerWidth;
      const pad = 8;

      el.classList.remove("tt-left", "tt-right", "tt-center");

      const idealLeft = anchor.left + anchor.width / 2 - tooltipW / 2;
      const idealRight = idealLeft + tooltipW;

      if (idealLeft < pad) {
        el.classList.add("tt-left");
      } else if (idealRight > vw - pad) {
        el.classList.add("tt-right");
      } else {
        el.classList.add("tt-center");
      }
    }

    // Use pointer events so it works with mouse + pen, and focus for keyboard users
    document.addEventListener(
      "pointerenter",
      (e) => {
        const el = closestFromTarget(e.target, "[data-title]");
        if (el) update(el);
      },
      true,
    );

    document.addEventListener("focusin", (e) => {
      const el = closestFromTarget(e.target, "[data-title]");
      if (el) update(el);
    });

    window.addEventListener("resize", () => {
      const el = document.querySelector(
        ".tt-left[data-title], .tt-right[data-title], .tt-center[data-title]",
      );
      if (el) update(el);
    });
  }

  // ---- boot ----------------------------------------------------------------
  loadFactoryPresets().then(() => {
    buildUI();
    setupFallbackModalHookup();
    setupTooltipCollisionHandling();
    applyToRoot();
    applyTooltipFlag();
    // If a default preset was saved (factory or user), try to apply it once on boot
    if (defaultPresetName) {
      loadPreset(defaultPresetName);
    }
  });
})();
