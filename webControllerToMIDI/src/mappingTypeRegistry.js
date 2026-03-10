import { clamp } from "./coreUtils.js";
import {
  buildIntOptionsHTML,
  buildNoteOptionsGroupedByOctaveHTML,
  buildStepOptionsHTML,
  formatNoteLabel,
} from "./noteMappingUI.js";

function buildButtonNoteEditor(m, idx) {
  const noteNum = clamp(Number(m.note ?? 60), 0, 127);
  return {
    targetHTML: `
      <label data-title="Choose the MIDI note number to send when this mapping is triggered.">
        Note
        <select data-i="${idx}" data-k="note">
          ${buildNoteOptionsGroupedByOctaveHTML(noteNum)}
        </select>
      </label>
      <label data-title="Set the note-on velocity used for this note mapping.">
        Velocity
        <select data-i="${idx}" data-k="velocity">
          ${buildIntOptionsHTML(1, 127, Number(m.velocity ?? 100))}
        </select>
      </label>
    `,
    optionsHTML: `
      <label data-title="Choose whether the note sends momentary press/release messages or toggles on each press.">
        Mode
        <select data-i="${idx}" data-k="mode">
          <option value="momentary" ${m.mode === "momentary" ? "selected" : ""}>Momentary</option>
          <option value="toggle" ${m.mode === "toggle" ? "selected" : ""}>Toggle</option>
        </select>
      </label>
    `,
  };
}

function buildAxisCCEditor(m, idx) {
  return {
    targetHTML: `
      <label data-title="Choose the MIDI CC number to control with this mapping.">
        CC#
        <select data-i="${idx}" data-k="cc">
          ${buildIntOptionsHTML(0, 127, Number(m.cc ?? 1))}
        </select>
      </label>
    `,
    optionsHTML: `
      <label data-title="Set response curve for axis movement to CC conversion.">
        Curve (>=1)
        <select data-i="${idx}" data-k="curve">
          ${buildStepOptionsHTML(1, 5, 0.1, Number(m.curve ?? 1.6), 1)}
        </select>
      </label>
      <label data-title="Choose how the axis values are interpreted before sending CC values.">
        Range
        <select data-i="${idx}" data-k="range">
          <option value="bipolar" ${m.range === "bipolar" ? "selected" : ""}>-1..+1</option>
          <option value="trigger01" ${m.range === "trigger01" ? "selected" : ""}>0..1 (trigger)</option>
          <option value="triggerNeg1" ${m.range === "triggerNeg1" ? "selected" : ""}>-1..1 but rests at -1 (trigger)</option>
        </select>
      </label>
    `,
  };
}

function buildButtonCCEditor(m, idx) {
  return {
    targetHTML: `
      <label data-title="Choose the MIDI CC number to control with this mapping.">
        CC#
        <select data-i="${idx}" data-k="cc">
          ${buildIntOptionsHTML(0, 127, Number(m.cc ?? 1))}
        </select>
      </label>
    `,
    optionsHTML: `
      <label data-title="Set response curve for analog button or trigger movement.">
        Curve (>=1)
        <select data-i="${idx}" data-k="curve">
          ${buildStepOptionsHTML(1, 5, 0.1, Number(m.curve ?? 1.6), 1)}
        </select>
      </label>
      <label data-title="Invert the analog button value before converting to MIDI CC.">
        Invert
        <select data-i="${idx}" data-k="invert">
          <option value="false" ${!m.invert ? "selected" : ""}>No</option>
          <option value="true" ${m.invert ? "selected" : ""}>Yes</option>
        </select>
      </label>
    `,
  };
}

function buildButtonCCDigitalEditor(m, idx) {
  return {
    targetHTML: `
      <label data-title="Choose the MIDI CC number to control with this mapping.">
        CC#
        <select data-i="${idx}" data-k="cc">
          ${buildIntOptionsHTML(0, 127, Number(m.cc ?? 20))}
        </select>
      </label>
    `,
    optionsHTML: `
      <label data-title="Choose whether the button toggles or behaves momentarily.">
        Mode
        <select data-i="${idx}" data-k="mode">
          <option value="toggle" ${m.mode === "toggle" ? "selected" : ""}>Toggle</option>
          <option value="momentary" ${m.mode === "momentary" ? "selected" : ""}>Momentary</option>
        </select>
      </label>
      <label data-title="CC value sent when the button is pressed or toggled on.">
        Pressed/On value
        <select data-i="${idx}" data-k="onValue">
          ${buildIntOptionsHTML(0, 127, Number(m.onValue ?? 127))}
        </select>
      </label>
      <label data-title="CC value sent when the button is released or toggled off.">
        Unpressed/Off value
        <select data-i="${idx}" data-k="offValue">
          ${buildIntOptionsHTML(0, 127, Number(m.offValue ?? 0))}
        </select>
      </label>
    `,
  };
}

function buildBankProgramEditor(m, idx) {
  return {
    targetHTML: `
      <label data-title="Set the Bank Select MSB (CC0) value sent before program change.">
        Bank MSB (CC0)
        <select data-i="${idx}" data-k="bankMSB">
          ${buildIntOptionsHTML(0, 127, Number(m.bankMSB ?? 0))}
        </select>
      </label>
      <label data-title="Set the Bank Select LSB (CC32) value sent before program change.">
        Bank LSB (CC32)
        <select data-i="${idx}" data-k="bankLSB">
          ${buildIntOptionsHTML(0, 127, Number(m.bankLSB ?? 0))}
        </select>
      </label>
      <label data-title="Set the Program Change number to send.">
        Program (PC)
        <select data-i="${idx}" data-k="program">
          ${buildIntOptionsHTML(0, 127, Number(m.program ?? 0))}
        </select>
      </label>
    `,
    optionsHTML: "",
  };
}

function buildBankProgramRelativeEditor(m, idx) {
  return {
    targetHTML: '<div class="small">Shared state adjust</div>',
    optionsHTML: `
      <label data-title="Group name used to share bank/program state across multiple relative mappings.">
        Group
        <input data-i="${idx}" data-k="group" type="text" value="${m.group ?? "A"}" />
      </label>
      <label data-title="Choose which value this button adjusts in the shared bank/program state.">
        Target
        <select data-i="${idx}" data-k="target">
          <option value="program" ${m.target === "program" ? "selected" : ""}>Program</option>
          <option value="bankMSB" ${m.target === "bankMSB" ? "selected" : ""}>Bank MSB (CC0)</option>
          <option value="bankLSB" ${m.target === "bankLSB" ? "selected" : ""}>Bank LSB (CC32)</option>
        </select>
      </label>
      <label data-title="Amount added or subtracted each time the button is pressed.">
        Delta
        <select data-i="${idx}" data-k="delta">
          ${buildIntOptionsHTML(-127, 127, Number(m.delta ?? 1))}
        </select>
      </label>
      <label data-title="Minimum allowed value for the selected target.">
        Min
        <select data-i="${idx}" data-k="min">
          ${buildIntOptionsHTML(0, 127, Number(m.min ?? 0))}
        </select>
      </label>
      <label data-title="Maximum allowed value for the selected target.">
        Max
        <select data-i="${idx}" data-k="max">
          ${buildIntOptionsHTML(0, 127, Number(m.max ?? 127))}
        </select>
      </label>
      <label data-title="Wrap around when the value moves past Min or Max.">
        Wrap
        <select data-i="${idx}" data-k="wrap">
          <option value="true" ${m.wrap ? "selected" : ""}>Yes</option>
          <option value="false" ${!m.wrap ? "selected" : ""}>No</option>
        </select>
      </label>
      <label data-title="Choose what MIDI messages are sent after adjusting the shared state.">
        Send
        <select data-i="${idx}" data-k="send">
          <option value="bank+pc" ${m.send === "bank+pc" ? "selected" : ""}>Bank + Program</option>
          <option value="pc" ${m.send === "pc" ? "selected" : ""}>Program only</option>
          <option value="none" ${m.send === "none" ? "selected" : ""}>None</option>
        </select>
      </label>
      <label data-title="Reset program number to 0 when bank MSB or LSB changes.">
        Reset program on bank change
        <select data-i="${idx}" data-k="resetProgramOnBankChange">
          <option value="false" ${!m.resetProgramOnBankChange ? "selected" : ""}>No</option>
          <option value="true" ${m.resetProgramOnBankChange ? "selected" : ""}>Yes</option>
        </select>
      </label>
    `,
  };
}

function buildTransportEditor(m, idx) {
  return {
    targetHTML: '<div class="small">System Real-Time</div>',
    optionsHTML: `
      <label data-title="Choose the transport action sent to the MIDI output.">
        Action
        <select data-i="${idx}" data-k="action">
          <option value="start" ${m.action === "start" ? "selected" : ""}>Start</option>
          <option value="stop" ${m.action === "stop" ? "selected" : ""}>Stop</option>
          <option value="continue" ${m.action === "continue" ? "selected" : ""}>Continue</option>
        </select>
      </label>
      <label data-title="If enabled, sends Song Position Pointer 0 before Start.">
        Reset SPP to 0 (before Start)
        <select data-i="${idx}" data-k="resetSPP">
          <option value="false" ${!m.resetSPP ? "selected" : ""}>No</option>
          <option value="true" ${m.resetSPP ? "selected" : ""}>Yes</option>
        </select>
      </label>
    `,
  };
}

export const MAP_SELECT_NUMERIC_KEYS = new Set([
  "velocity",
  "bankMSB",
  "bankLSB",
  "program",
  "cc",
  "curve",
  "onValue",
  "offValue",
  "delta",
  "min",
  "max",
]);

const MAPPING_TYPE_DEFS = [
  {
    kind: "buttonNote",
    typeLabel: "Button -> Note",
    pickerLabel: "Button -> Note",
    sourceField: "buttonIndex",
    createDefault() {
      return {
        kind: "buttonNote",
        buttonIndex: null,
        note: 60,
        velocity: 100,
        mode: "momentary",
        _toggledOn: false,
        _wasPressed: false,
      };
    },
    summarize(m) {
      return `${formatNoteLabel(m.note ?? 60)} vel ${clamp(Number(m.velocity ?? 100), 1, 127)} (${m.mode ?? "momentary"})`;
    },
    resetRuntime(m) {
      m._toggledOn = false;
      m._wasPressed = false;
    },
    buildEditorSections: buildButtonNoteEditor,
  },
  {
    kind: "buttonCCDigital",
    typeLabel: "Button -> CC (Toggle/Momentary)",
    pickerLabel: "Button -> CC (Toggle/Momentary)",
    sourceField: "buttonIndex",
    createDefault() {
      return {
        kind: "buttonCCDigital",
        buttonIndex: null,
        cc: 20,
        mode: "toggle",
        onValue: 127,
        offValue: 0,
        _toggledOn: false,
        _wasPressed: false,
      };
    },
    summarize(m) {
      return `CC ${clamp(Number(m.cc ?? 1), 0, 127)} • ${m.mode ?? "toggle"} • on ${m.onValue ?? 127} / off ${m.offValue ?? 0}`;
    },
    resetRuntime(m) {
      m._wasPressed = false;
      m._toggledOn = false;
    },
    buildEditorSections: buildButtonCCDigitalEditor,
  },
  {
    kind: "bankProgram",
    typeLabel: "Button -> Bank+Program Change",
    pickerLabel: "Button -> Bank+Program Change",
    sourceField: "buttonIndex",
    createDefault() {
      return {
        kind: "bankProgram",
        buttonIndex: null,
        bankMSB: 0,
        bankLSB: 0,
        program: 0,
        _wasPressed: false,
      };
    },
    summarize(m) {
      return `Bank ${m.bankMSB ?? 0}/${m.bankLSB ?? 0} • PC ${m.program ?? 0}`;
    },
    resetRuntime(m) {
      m._wasPressed = false;
    },
    buildEditorSections: buildBankProgramEditor,
  },
  {
    kind: "bankProgramRelative",
    typeLabel: "Button -> Bank/Program (+/-)",
    pickerLabel: "Button -> Bank/Program (+/-)",
    sourceField: "buttonIndex",
    createDefault() {
      return {
        kind: "bankProgramRelative",
        buttonIndex: null,
        group: "A",
        target: "program",
        delta: 1,
        min: 0,
        max: 127,
        wrap: true,
        send: "bank+pc",
        resetProgramOnBankChange: false,
        _wasPressed: false,
      };
    },
    summarize(m) {
      const delta = Number(m.delta ?? 1);
      return `${String(m.group ?? "A")}: ${m.target ?? "program"} ${delta >= 0 ? "+" : ""}${delta} • ${m.send ?? "bank+pc"}`;
    },
    resetRuntime(m) {
      m._wasPressed = false;
    },
    buildEditorSections: buildBankProgramRelativeEditor,
  },
  {
    kind: "transport",
    typeLabel: "Button -> Transport",
    pickerLabel: "Button -> Transport",
    sourceField: "buttonIndex",
    createDefault() {
      return {
        kind: "transport",
        buttonIndex: null,
        action: "start",
        resetSPP: false,
        _wasPressed: false,
      };
    },
    summarize(m) {
      return `${m.action ?? "start"}${m.resetSPP ? " • SPP=0" : ""}`;
    },
    resetRuntime(m) {
      m._wasPressed = false;
    },
    buildEditorSections: buildTransportEditor,
  },
  {
    kind: "buttonCC",
    typeLabel: "Trigger/Button -> CC (analog)",
    pickerLabel: "Trigger -> CC",
    sourceField: "buttonIndex",
    createDefault() {
      return {
        kind: "buttonCC",
        buttonIndex: null,
        cc: 1,
        curve: 1.6,
        invert: false,
        _lastCC: -1,
      };
    },
    summarize(m) {
      return `CC ${clamp(Number(m.cc ?? 1), 0, 127)} • curve ${Number(m.curve ?? 1.6)}${m.invert ? " • invert" : ""}`;
    },
    resetRuntime(m) {
      m._lastCC = -1;
    },
    buildEditorSections: buildButtonCCEditor,
  },
  {
    kind: "axisCC",
    typeLabel: "Axis -> CC",
    pickerLabel: "Axis -> CC",
    sourceField: "axisIndex",
    createDefault() {
      return {
        kind: "axisCC",
        axisIndex: null,
        cc: 1,
        curve: 1.6,
        range: "bipolar",
        _lastCC: -1,
      };
    },
    summarize(m) {
      return `CC ${clamp(Number(m.cc ?? 1), 0, 127)} • ${m.range ?? "bipolar"} • curve ${Number(m.curve ?? 1.6)}`;
    },
    resetRuntime(m) {
      m._lastCC = -1;
    },
    buildEditorSections: buildAxisCCEditor,
  },
];

const MAPPING_TYPE_DEF_BY_KIND = new Map(MAPPING_TYPE_DEFS.map((d) => [d.kind, d]));

export function getMappingTypeDefs() {
  return MAPPING_TYPE_DEFS.slice();
}

export function getMappingTypeDef(kind) {
  return MAPPING_TYPE_DEF_BY_KIND.get(kind) ?? null;
}

export function createDefaultMapping(kind) {
  const def = getMappingTypeDef(kind);
  return def ? def.createDefault() : null;
}

export function getMappingLearnField(m) {
  return getMappingTypeDef(m?.kind)?.sourceField ?? "axisIndex";
}

export function isButtonMappingKind(kind) {
  return getMappingTypeDef(kind)?.sourceField === "buttonIndex";
}

export function getMappingTypeLabel(m) {
  return getMappingTypeDef(m?.kind)?.typeLabel ?? "Unknown Mapping Type";
}

export function getMappingBriefSummary(m) {
  const def = getMappingTypeDef(m?.kind);
  return def?.summarize ? def.summarize(m) : "";
}

export function resetRuntimeStateForMapping(m) {
  if (!m || typeof m !== "object") return m;

  delete m._lastCC;
  delete m._wasPressed;
  delete m._toggledOn;

  const def = getMappingTypeDef(m.kind);
  def?.resetRuntime?.(m);
  return m;
}

export function buildMappingEditorSections(m, idx) {
  const def = getMappingTypeDef(m?.kind);
  if (!def?.buildEditorSections) {
    return { targetHTML: "", optionsHTML: "" };
  }
  return def.buildEditorSections(m, idx);
}

export function populateMappingKindSelect(selectEl) {
  if (!(selectEl instanceof HTMLSelectElement)) return;
  selectEl.innerHTML = "";

  for (const def of MAPPING_TYPE_DEFS) {
    const opt = document.createElement("option");
    opt.value = def.kind;
    opt.textContent = def.pickerLabel;
    selectEl.appendChild(opt);
  }
}
