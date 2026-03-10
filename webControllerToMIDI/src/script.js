import { bindAppControlHandlers } from "./appControlBindings.js";
import { $, clamp } from "./coreUtils.js";
import { createMappingEditorUI } from "./mappingEditorUI.js";
import { createGamepadInputManager } from "./gamepadInputManager.js";
import { createMappingRuntimeRunner } from "./mappingRuntimeHandlers.js";
import { createMidiOutputManager } from "./midiOutputManager.js";
import { createModalManager } from "./modalManager.js";
import {
  createDefaultMapping,
  getMappingBriefSummary,
  getMappingLearnField,
  getMappingTypeLabel,
  populateMappingKindSelect,
  resetRuntimeStateForMapping,
} from "./mappingTypeRegistry.js";

function logLine(msg) {
  const el = document.createElement("div");
  el.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  $("log")?.appendChild(el);
  const log = $("log");
  if (log) log.scrollTop = log.scrollHeight;
}

let announceToken = 0;
let pendingMappingEditorAnnouncement = false;
let rawButtonSpeakEnabled = false;
function announceLine(msg, politeness = "polite") {
  const el = $("mappingAnnouncer");
  if (!el || !msg) return;

  announceToken += 1;
  const token = announceToken;
  el.setAttribute("aria-live", politeness);
  el.textContent = "";

  requestAnimationFrame(() => {
    if (announceToken !== token) return;
    el.textContent = String(msg);
  });
}

function updateRawButtonSpeakToggleUI() {
  const btn = $("toggleInputSpeak");
  if (!(btn instanceof HTMLButtonElement)) return;
  btn.setAttribute("aria-pressed", rawButtonSpeakEnabled ? "true" : "false");
  btn.textContent = `Hear Button Presses: ${rawButtonSpeakEnabled ? "On" : "Off"}`;
}
// ---------- MIDI ----------
const midi = createMidiOutputManager({
  outputSelectEl: $("midiOut"),
  statusEl: $("midiStatus"),
  logLine,
});
const { init: initMIDI } = midi;

// ---------- Auto-run ----------
let running = false;

function ensureRunning(reason = "auto") {
  if (running) return;
  running = true;
  logLine(`Started polling (${reason}).`);
  requestAnimationFrame(loop);
}

// ---------- Mapping model ----------
/**
 * Kinds:
 *  - buttonNote
 *  - axisCC
 *  - buttonCC          (analog trigger -> CC)
 *  - buttonCCDigital   (digital button -> CC toggle/momentary with on/off values)
 *  - bankProgram       (button fires bank+program)
 *  - bankProgramRelative (button increments/decrements shared bank/program state)
 *  - transport         (start/stop/continue + optional SPP reset)
 */
/** @type {Array<any>} */
let mappings = [];

// Learn mode state
let learnTarget = null; // { mapIndex, field: 'buttonIndex'|'axisIndex' }
let editingMapIndex = null;
let mappingEditorUI = null;

// Shared state for bank/program across multiple button mappings
// key = group string, value = { bankMSB, bankLSB, program }
const bankProgramState = new Map();

function getBPState(group) {
  const key = String(group || "default");
  if (!bankProgramState.has(key)) {
    bankProgramState.set(key, { bankMSB: 0, bankLSB: 0, program: 0 });
  }
  return bankProgramState.get(key);
}

const runtimeRunner = createMappingRuntimeRunner({
  midi,
  logLine,
  getBPState,
});

function getMappingSourceSummary(m) {
  const field = getMappingLearnField(m);
  const idx = m[field];
  const label = field === "buttonIndex" ? "Button" : "Axis";
  return Number.isFinite(idx) ? `${label} ${idx}` : `${label} —`;
}

function getMappingSpeechSummary(m, index = null) {
  const prefix = Number.isInteger(index) ? `Mapping ${index + 1}. ` : "";
  return `${prefix}${getMappingSourceSummary(m)}. ${getMappingTypeLabel(m)}. ${getMappingBriefSummary(m) || "No details set yet."}`;
}

function applyLoadedMappings(nextMappings) {
  mappings = Array.isArray(nextMappings)
    ? nextMappings
        .filter((m) => m && typeof m === "object" && typeof m.kind === "string")
        .map((m) => resetRuntimeStateForMapping({ ...m }))
    : [];

  learnTarget = null;
  closeMappingEditor();
  renderMappings();
}
const modalManager = createModalManager({ getById: $ });

function setMappingModalOpen(isOpen) {
  pendingMappingEditorAnnouncement = !!isOpen;
  modalManager.setOpen("mappingModal", isOpen);
}

function setPresetManagerModalOpen(isOpen) {
  modalManager.setOpen("presetManagerModal", isOpen);
}

function setAddMappingModalOpen(isOpen) {
  modalManager.setOpen("addMappingModal", isOpen);
}

function closeMappingEditor() {
  if (learnTarget && learnTarget.mapIndex === editingMapIndex) {
    learnTarget = null;
  }
  editingMapIndex = null;
  setMappingModalOpen(false);
  mappingEditorUI?.clearEditor();
}

function deleteMappingAt(index) {
  if (!Number.isInteger(index) || index < 0 || index >= mappings.length) return;

  mappings.splice(index, 1);

  if (editingMapIndex === index) {
    editingMapIndex = null;
    setMappingModalOpen(false);
  } else if (Number.isInteger(editingMapIndex) && editingMapIndex > index) {
    editingMapIndex -= 1;
  }

  if (learnTarget && learnTarget.mapIndex === index) {
    learnTarget = null;
  } else if (learnTarget && learnTarget.mapIndex > index) {
    learnTarget = { ...learnTarget, mapIndex: learnTarget.mapIndex - 1 };
  }

  renderMappings();
}

function renderMappingEditor() {
  mappingEditorUI?.renderMappingEditor();
}

function renderMappings() {
  mappingEditorUI?.renderMappings();
}

mappingEditorUI = createMappingEditorUI({
  getById: $,
  getMappings: () => mappings,
  getEditingMapIndex: () => editingMapIndex,
  setEditingMapIndex: (value) => {
    editingMapIndex = value;
  },
  getLearnTarget: () => learnTarget,
  setLearnTarget: (value) => {
    learnTarget = value;
  },
  getPendingEditorAnnouncement: () => pendingMappingEditorAnnouncement,
  setPendingEditorAnnouncement: (value) => {
    pendingMappingEditorAnnouncement = !!value;
  },
  isMappingModalOpen: () => !($("mappingModal")?.hidden ?? true),
  setMappingModalOpen,
  onDeleteMapping: deleteMappingAt,
  getMappingSourceSummary,
  getMappingSpeechSummary,
  logLine,
  announceLine,
});

const gamepadInput = createGamepadInputManager({
  getById: $,
  getLearnTarget: () => learnTarget,
  setLearnTarget: (value) => {
    learnTarget = value;
  },
  getMappings: () => mappings,
  renderMappings,
  logLine,
  announceLine,
  onGamepadConnected: () => ensureRunning("gamepad connected"),
});
const {
  bindWindowEvents: bindGamepadWindowEvents,
  findFirstGamepad,
  updatePadStatus,
  applyLearnIfArmed,
} = gamepadInput;
bindGamepadWindowEvents();

// ---------- Add mapping helpers ----------
function addMappingAndEdit(mapping) {
  mappings.push(mapping);
  editingMapIndex = mappings.length - 1;
  setMappingModalOpen(true);
  renderMappings();
}

function addMappingByKind(kind) {
  const mapping = createDefaultMapping(kind);
  if (!mapping) return;
  addMappingAndEdit(mapping);
}

bindAppControlHandlers({
  getById: $,
  modalManager,
  populateMappingKindSelect,
  addMappingByKind,
  closeMappingEditor,
  setPresetManagerModalOpen,
  setAddMappingModalOpen,
  getRawButtonSpeakEnabled: () => rawButtonSpeakEnabled,
  setRawButtonSpeakEnabled: (value) => {
    rawButtonSpeakEnabled = !!value;
  },
  updateRawButtonSpeakToggleUI,
  announceLine,
  clearMappings: () => {
    mappings = [];
    learnTarget = null;
    closeMappingEditor();
    renderMappings();
  },
  getMappings: () => mappings,
  applyLoadedMappings,
});

// ---------- Gamepad loop ----------
let lastButtons = [];
let lastAxes = [];
let smoothedAxes = [];

function loop() {
  if (!running) return;

  const pad = findFirstGamepad();
  updatePadStatus(pad);

  if (!pad) {
    requestAnimationFrame(loop);
    return;
  }

  const deadzone = clamp(Number($("deadzone")?.value) || 0, 0, 0.9);
  const smooth = clamp(Number($("smooth")?.value) || 0, 0, 0.99);
  const ch = clamp((Number($("midiCh")?.value) || 1) - 1, 0, 15);

  // Button changes (pressed state)
  const btnChanges = [];
  pad.buttons.forEach((b, idx) => {
    const was = !!lastButtons[idx];
    const is = !!b.pressed;
    if (was !== is) {
      btnChanges.push({ index: idx, was, is, pressedNow: !was && is });
    }
    lastButtons[idx] = is;
  });

  if (rawButtonSpeakEnabled && !learnTarget) {
    const pressedNow = btnChanges.filter((x) => x.pressedNow).map((x) => x.index);
    if (pressedNow.length === 1) {
      announceLine(`Button ${pressedNow[0]} pressed.`, "assertive");
    } else if (pressedNow.length > 1) {
      announceLine(`Buttons ${pressedNow.join(", ")} pressed.`, "assertive");
    }
  }

  // Axis changes
  const axisChanges = [];
  pad.axes.forEach((a, idx) => {
    const prev = lastAxes[idx] ?? 0;
    const mag = Math.abs(a - prev);
    if (mag > 0.05) axisChanges.push({ index: idx, magnitude: mag });
    lastAxes[idx] = a;
  });

  applyLearnIfArmed(pad, btnChanges, axisChanges);

  runtimeRunner.applyMappingsFrame({
    mappings,
    pad,
    ch,
    deadzone,
    smooth,
    smoothedAxes,
  });

  requestAnimationFrame(loop);
}

// ---------- Auto-start ----------
function autoStart() {
  initMIDI(); // will prompt user on first run if required
  ensureRunning("page load");
}

// start as soon as DOM is ready
window.addEventListener("DOMContentLoaded", autoStart);

// Initial render + status
renderMappings();
updateRawButtonSpeakToggleUI();
updatePadStatus(findFirstGamepad());
logLine("Tip: Use Learn on a row, then press/move a control.");
logLine(
  "Tip: For Program/Bank ± use multiple 'Bank/Program (±)' rows with same Group.",
);
