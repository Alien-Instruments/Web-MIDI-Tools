import { clamp } from "./coreUtils.js";

const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

// MIDI note number -> "C4", "F#3", etc. Uses MIDI 60 = C4.
export function midiNoteToName(n) {
  const nn = clamp(Number(n) || 0, 0, 127) | 0;
  const name = NOTE_NAMES[nn % 12];
  const octave = Math.floor(nn / 12) - 1;
  return `${name}${octave}`;
}

export function formatNoteLabel(n) {
  const nn = clamp(Number(n) || 0, 0, 127) | 0;
  return `${nn} (${midiNoteToName(nn)})`;
}

export function buildNoteOptionsGroupedByOctaveHTML(selectedNote = 60) {
  const sel = clamp(Number(selectedNote ?? 60), 0, 127) | 0;

  const octMap = new Map();
  for (let n = 0; n <= 127; n++) {
    const oct = Math.floor(n / 12) - 1;
    if (!octMap.has(oct)) octMap.set(oct, []);
    octMap.get(oct).push(n);
  }

  const octaves = Array.from(octMap.keys()).sort((a, b) => a - b);

  let html = "";
  for (const oct of octaves) {
    html += `<optgroup label="Octave ${oct}">`;
    for (const n of octMap.get(oct)) {
      html += `<option value="${n}" ${n === sel ? "selected" : ""}>${formatNoteLabel(n)}</option>`;
    }
    html += "</optgroup>";
  }

  return html;
}

export function buildIntOptionsHTML(min, max, selectedValue = min, step = 1) {
  const sel = Number(selectedValue);
  let html = "";
  let hasSelected = false;

  for (let v = min; v <= max; v += step) {
    if (v === sel) hasSelected = true;
    html += `<option value="${v}" ${v === sel ? "selected" : ""}>${v}</option>`;
  }

  if (Number.isFinite(sel) && !hasSelected) {
    html = `<option value="${sel}" selected>${sel}</option>${html}`;
  }

  return html;
}

export function buildStepOptionsHTML(
  min,
  max,
  step,
  selectedValue = min,
  precision = 1,
) {
  const sel = Number(selectedValue);
  let html = "";
  let hasSelected = false;
  const eps = 1e-9;

  for (let v = min; v <= max + eps; v += step) {
    const value = Number(v.toFixed(precision));
    const isSel = Number.isFinite(sel) && Math.abs(value - sel) < eps;
    if (isSel) hasSelected = true;
    html += `<option value="${value}" ${isSel ? "selected" : ""}>${value.toFixed(precision)}</option>`;
  }

  if (Number.isFinite(sel) && !hasSelected) {
    html = `<option value="${sel}" selected>${sel}</option>${html}`;
  }

  return html;
}
