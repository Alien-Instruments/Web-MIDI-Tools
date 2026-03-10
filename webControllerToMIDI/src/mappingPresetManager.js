const DEFAULT_STORAGE_KEY = "webControllerToMIDI.mappingPresets.v1";

function cloneJSON(value) {
  return JSON.parse(JSON.stringify(value));
}

function stripRuntimeFields(value) {
  if (Array.isArray(value)) {
    return value.map(stripRuntimeFields);
  }
  if (!value || typeof value !== "object") {
    return value;
  }

  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (k.startsWith("_")) continue;
    out[k] = stripRuntimeFields(v);
  }
  return out;
}

function readStore(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { presets: {}, order: [] };

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { presets: {}, order: [] };

    const presets =
      parsed.presets && typeof parsed.presets === "object" ? parsed.presets : {};
    const order = Array.isArray(parsed.order) ? parsed.order : Object.keys(presets);

    return { presets, order: order.filter((n) => typeof n === "string") };
  } catch {
    return { presets: {}, order: [] };
  }
}

function writeStore(storageKey, store) {
  localStorage.setItem(storageKey, JSON.stringify(store));
}

function normalizeName(name) {
  return String(name ?? "").trim();
}

function buildSelectOptions(selectEl, names, selectedName = "") {
  if (!selectEl) return;
  selectEl.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = names.length ? "(select preset)" : "(no presets saved)";
  selectEl.appendChild(placeholder);

  for (const name of names) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    selectEl.appendChild(opt);
  }

  if (selectedName && names.includes(selectedName)) {
    selectEl.value = selectedName;
  } else {
    selectEl.value = "";
  }
}

export function createMappingPresetManager({
  storageKey = DEFAULT_STORAGE_KEY,
  selectEl,
  nameEl,
  saveBtn,
  loadBtn,
  deleteBtn,
  statusEl,
  getMappings,
  applyMappings,
}) {
  const nameWrapEl = nameEl?.closest("label") ?? null;

  const setStatus = (msg, isError = false) => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.classList.toggle("danger", !!isError);
  };

  const isNameEditorOpen = () => !!nameWrapEl && !nameWrapEl.hidden;

  const setNameEditorOpen = (isOpen, { focus = false } = {}) => {
    if (!nameWrapEl) return;
    nameWrapEl.hidden = !isOpen;

    if (isOpen && focus && nameEl) {
      nameEl.focus();
      nameEl.select();
    }
  };

  const listNames = () => {
    const store = readStore(storageKey);
    const names = store.order.filter((name) => name in store.presets);
    const extra = Object.keys(store.presets).filter((name) => !names.includes(name));
    return [...names, ...extra];
  };

  const refresh = (selectedName = "") => {
    buildSelectOptions(selectEl, listNames(), selectedName);
  };

  const savePreset = (name) => {
    const presetName = normalizeName(name);
    if (!presetName) {
      setStatus("Enter a preset name before saving.", true);
      return false;
    }

    let mappings;
    try {
      mappings = getMappings();
    } catch (err) {
      setStatus("Could not read current mappings.", true);
      return false;
    }

    if (!Array.isArray(mappings)) {
      setStatus("Current mappings are not in a savable format.", true);
      return false;
    }

    const store = readStore(storageKey);
    const cleanMappings = stripRuntimeFields(cloneJSON(mappings));

    store.presets[presetName] = {
      name: presetName,
      mappings: cleanMappings,
      updatedAt: new Date().toISOString(),
    };
    if (!store.order.includes(presetName)) {
      store.order.push(presetName);
    }

    try {
      writeStore(storageKey, store);
      refresh(presetName);
      if (nameEl) nameEl.value = presetName;
      setStatus(`Saved preset "${presetName}".`);
      setNameEditorOpen(false);
      return true;
    } catch {
      setStatus("Failed to save preset to local storage.", true);
      return false;
    }
  };

  const loadPreset = (name) => {
    const presetName = normalizeName(name);
    if (!presetName) {
      setStatus("Choose a preset to load.", true);
      return;
    }

    const store = readStore(storageKey);
    const entry = store.presets[presetName];
    if (!entry || !Array.isArray(entry.mappings)) {
      setStatus(`Preset "${presetName}" was not found.`, true);
      refresh();
      return;
    }

    try {
      applyMappings(cloneJSON(entry.mappings));
      if (nameEl) nameEl.value = presetName;
      if (selectEl) selectEl.value = presetName;
      setStatus(`Loaded preset "${presetName}".`);
    } catch {
      setStatus(`Failed to load preset "${presetName}".`, true);
    }
  };

  const deletePreset = (name) => {
    const presetName = normalizeName(name);
    if (!presetName) {
      setStatus("Choose a preset to delete.", true);
      return;
    }

    const store = readStore(storageKey);
    if (!(presetName in store.presets)) {
      setStatus(`Preset "${presetName}" was not found.`, true);
      refresh();
      return;
    }

    delete store.presets[presetName];
    store.order = store.order.filter((n) => n !== presetName);

    try {
      writeStore(storageKey, store);
      refresh();
      if (nameEl && nameEl.value === presetName) nameEl.value = "";
      setStatus(`Deleted preset "${presetName}".`);
    } catch {
      setStatus("Failed to delete preset from local storage.", true);
    }
  };

  saveBtn?.addEventListener("click", () => {
    if (nameWrapEl && !isNameEditorOpen()) {
      if (nameEl && !nameEl.value && selectEl?.value) {
        nameEl.value = selectEl.value;
      }
      setNameEditorOpen(true, { focus: true });
      setStatus("Enter a preset name, then press Save again.", false);
      return;
    }

    savePreset(nameEl?.value ?? "");
  });
  loadBtn?.addEventListener("click", () => {
    const selected = selectEl?.value || nameEl?.value || "";
    loadPreset(selected);
  });
  deleteBtn?.addEventListener("click", () => {
    const selected = selectEl?.value || nameEl?.value || "";
    deletePreset(selected);
  });

  selectEl?.addEventListener("change", () => {
    const selected = selectEl.value;
    if (nameEl && selected) nameEl.value = selected;
    if (selected) setNameEditorOpen(false);
    if (selected) loadPreset(selected);
  });

  nameEl?.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setNameEditorOpen(false);
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();
    savePreset(nameEl.value);
  });

  setNameEditorOpen(false);
  refresh();

  return {
    refresh,
    savePreset,
    loadPreset,
    deletePreset,
    listNames,
  };
}
