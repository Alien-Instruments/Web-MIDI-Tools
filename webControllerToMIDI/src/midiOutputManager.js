import { clamp } from "./coreUtils.js";

export function createMidiOutputManager({
  outputSelectEl,
  statusEl,
  logLine = () => {},
}) {
  /** @type {MIDIAccess | null} */
  let midiAccess = null;
  /** @type {MIDIOutput | null} */
  let midiOut = null;

  function send(bytes) {
    if (!midiOut) return;
    midiOut.send(bytes);
  }

  function noteOn(ch, note, vel) {
    send([0x90 + ch, note & 0x7f, vel & 0x7f]);
  }

  function noteOff(ch, note, vel = 0) {
    send([0x80 + ch, note & 0x7f, vel & 0x7f]);
  }

  function cc(ch, num, val) {
    send([0xb0 + ch, num & 0x7f, val & 0x7f]);
  }

  function programChange(ch, program) {
    send([0xc0 + ch, program & 0x7f]);
  }

  function bankProgramChange(ch, bankMSB, bankLSB, program) {
    cc(ch, 0, bankMSB & 0x7f);
    cc(ch, 32, bankLSB & 0x7f);
    programChange(ch, program);
  }

  function transportSend(type) {
    if (type === "start") send([0xfa]);
    else if (type === "stop") send([0xfc]);
    else if (type === "continue") send([0xfb]);
  }

  function songPositionPointer(pos14 = 0) {
    const v = clamp(pos14 | 0, 0, 16383);
    const lsb = v & 0x7f;
    const msb = (v >> 7) & 0x7f;
    send([0xf2, lsb, msb]);
  }

  function populateOutputs() {
    if (!(outputSelectEl instanceof HTMLSelectElement)) return;

    outputSelectEl.innerHTML = "";
    const outputs = midiAccess ? Array.from(midiAccess.outputs.values()) : [];

    if (outputs.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "(no MIDI outputs found)";
      outputSelectEl.appendChild(opt);
      midiOut = null;
      return;
    }

    for (const out of outputs) {
      const opt = document.createElement("option");
      opt.value = out.id;
      opt.textContent = out.name ?? out.id;
      outputSelectEl.appendChild(opt);
    }

    outputSelectEl.value = outputs[0].id;
    midiOut = outputs[0];
  }

  function handleOutputSelectChange() {
    if (!midiAccess || !(outputSelectEl instanceof HTMLSelectElement)) return;

    const id = outputSelectEl.value;
    midiOut =
      Array.from(midiAccess.outputs.values()).find((out) => out.id === id) ?? null;

    logLine(
      midiOut
        ? `Selected MIDI output: ${midiOut.name ?? midiOut.id}`
        : "No MIDI output selected.",
    );
  }

  async function init() {
    if (!("requestMIDIAccess" in navigator)) {
      if (statusEl) {
        statusEl.textContent = "WebMIDI not supported";
        statusEl.classList.add("danger");
      }
      logLine("WebMIDI not supported in this browser.");
      return;
    }

    try {
      midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      if (statusEl) {
        statusEl.textContent = "enabled";
        statusEl.classList.remove("danger");
      }
      logLine("MIDI enabled.");

      populateOutputs();
      midiAccess.onstatechange = () => populateOutputs();
    } catch {
      if (statusEl) {
        statusEl.textContent = "permission denied";
        statusEl.classList.add("danger");
      }
      logLine("MIDI access failed (permission denied or unavailable).");
    }
  }

  if (outputSelectEl instanceof HTMLSelectElement) {
    outputSelectEl.addEventListener("change", handleOutputSelectChange);
  }

  return {
    init,
    send,
    noteOn,
    noteOff,
    cc,
    programChange,
    bankProgramChange,
    transportSend,
    songPositionPointer,
  };
}
