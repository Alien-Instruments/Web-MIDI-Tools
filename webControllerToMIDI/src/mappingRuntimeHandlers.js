import { axisToCC, buttonValueToCC, clamp } from "./coreUtils.js";

function handleButtonNote({ m, pad, ch, midi, logLine }) {
  if (!Number.isFinite(m.buttonIndex)) return;

  const idx = m.buttonIndex;
  const isPressed = !!pad.buttons[idx]?.pressed;
  const wasPressed = !!m._wasPressed;

  const note = clamp(Number(m.note ?? 60), 0, 127);
  const vel = clamp(Number(m.velocity ?? 100), 1, 127);

  if (m.mode === "momentary") {
    if (!wasPressed && isPressed) {
      midi.noteOn(ch, note, vel);
      logLine(`Button ${idx} → NoteOn ${note} vel ${vel} ch ${ch + 1}`);
    }
    if (wasPressed && !isPressed) {
      midi.noteOff(ch, note, 0);
      logLine(`Button ${idx} → NoteOff ${note} ch ${ch + 1}`);
    }
  } else if (!wasPressed && isPressed) {
    m._toggledOn = !m._toggledOn;
    if (m._toggledOn) {
      midi.noteOn(ch, note, vel);
      logLine(`Button ${idx} → Toggle ON NoteOn ${note} ch ${ch + 1}`);
    } else {
      midi.noteOff(ch, note, 0);
      logLine(`Button ${idx} → Toggle OFF NoteOff ${note} ch ${ch + 1}`);
    }
  }

  m._wasPressed = isPressed;
}

function handleBankProgram({ m, pad, ch, midi, logLine }) {
  if (!Number.isFinite(m.buttonIndex)) return;

  const idx = m.buttonIndex;
  const isPressed = !!pad.buttons[idx]?.pressed;
  const wasPressed = !!m._wasPressed;

  if (!wasPressed && isPressed) {
    const msb = clamp(Number(m.bankMSB ?? 0), 0, 127);
    const lsb = clamp(Number(m.bankLSB ?? 0), 0, 127);
    const pgm = clamp(Number(m.program ?? 0), 0, 127);
    midi.bankProgramChange(ch, msb, lsb, pgm);
    logLine(`Button ${idx} → Bank ${msb}/${lsb} + PC ${pgm} ch ${ch + 1}`);
  }

  m._wasPressed = isPressed;
}

function handleBankProgramRelative({ m, pad, ch, midi, logLine, getBPState }) {
  if (!Number.isFinite(m.buttonIndex)) return;

  const idx = m.buttonIndex;
  const isPressed = !!pad.buttons[idx]?.pressed;
  const wasPressed = !!m._wasPressed;

  if (!wasPressed && isPressed) {
    const st = getBPState(m.group);
    const target =
      m.target === "bankMSB" || m.target === "bankLSB" ? m.target : "program";

    const delta = Number(m.delta ?? 1) | 0;
    const minV = clamp(Number(m.min ?? 0), 0, 127);
    const maxV = clamp(Number(m.max ?? 127), 0, 127);
    const wrap = !!m.wrap;

    const cur = clamp(Number(st[target] ?? 0), minV, maxV);
    let next = cur + delta;

    if (wrap) {
      const span = maxV - minV + 1;
      next = ((((next - minV) % span) + span) % span) + minV;
    } else {
      next = clamp(next, minV, maxV);
    }

    st[target] = next;

    if ((target === "bankMSB" || target === "bankLSB") && m.resetProgramOnBankChange) {
      st.program = 0;
    }

    const sendMode = m.send ?? "bank+pc";
    if (sendMode === "pc") {
      midi.programChange(ch, st.program);
    } else if (sendMode === "bank+pc") {
      midi.bankProgramChange(ch, st.bankMSB, st.bankLSB, st.program);
    }

    logLine(
      `Button ${idx} → ${String(m.group || "default")}:${target} ${cur}→${next} (bank ${st.bankMSB}/${st.bankLSB}, pc ${st.program})`,
    );
  }

  m._wasPressed = isPressed;
}

function handleTransport({ m, pad, midi, logLine }) {
  if (!Number.isFinite(m.buttonIndex)) return;

  const idx = m.buttonIndex;
  const isPressed = !!pad.buttons[idx]?.pressed;
  const wasPressed = !!m._wasPressed;

  if (!wasPressed && isPressed) {
    if (m.action === "start" && m.resetSPP) midi.songPositionPointer(0);
    midi.transportSend(m.action);
    logLine(`Button ${idx} → Transport ${m.action}${m.resetSPP ? " (SPP=0)" : ""}`);
  }

  m._wasPressed = isPressed;
}

function handleAxisCC({ m, pad, ch, deadzone, smooth, smoothedAxes, midi }) {
  if (!Number.isFinite(m.axisIndex)) return;

  const idx = m.axisIndex;
  const raw = pad.axes[idx] ?? 0;

  const prev = smoothedAxes[idx] ?? 0;
  const s = prev * smooth + raw * (1 - smooth);
  smoothedAxes[idx] = s;

  let norm = s;
  if (m.range === "trigger01") {
    norm = clamp(s, 0, 1) * 2 - 1;
  } else if (m.range === "triggerNeg1") {
    norm = clamp(s, -1, 1);
  }

  const value = axisToCC(norm, deadzone, Math.max(1, Number(m.curve) || 1));
  const lastSent = m._lastCC ?? -1;
  if (value !== lastSent) {
    midi.cc(ch, clamp(Number(m.cc ?? 1), 0, 127), value);
    m._lastCC = value;
  }
}

function handleButtonCC({ m, pad, ch, midi }) {
  if (!Number.isFinite(m.buttonIndex)) return;

  const idx = m.buttonIndex;
  const b = pad.buttons[idx];
  const raw01 = clamp(Number(b?.value ?? 0), 0, 1);
  const value = buttonValueToCC(raw01, m.curve ?? 1.6, !!m.invert);

  const lastSent = m._lastCC ?? -1;
  if (value !== lastSent) {
    midi.cc(ch, clamp(Number(m.cc ?? 1), 0, 127), value);
    m._lastCC = value;
  }
}

function handleButtonCCDigital({ m, pad, ch, midi, logLine }) {
  if (!Number.isFinite(m.buttonIndex)) return;

  const idx = m.buttonIndex;
  const isPressed = !!pad.buttons[idx]?.pressed;
  const wasPressed = !!m._wasPressed;

  const onVal = clamp(Number(m.onValue ?? 127), 0, 127);
  const offVal = clamp(Number(m.offValue ?? 0), 0, 127);
  const ccNum = clamp(Number(m.cc ?? 1), 0, 127);

  if (m.mode === "momentary") {
    if (!wasPressed && isPressed) {
      midi.cc(ch, ccNum, onVal);
      logLine(`Button ${idx} → CC ${ccNum} = ${onVal} (press) ch ${ch + 1}`);
    }
    if (wasPressed && !isPressed) {
      midi.cc(ch, ccNum, offVal);
      logLine(`Button ${idx} → CC ${ccNum} = ${offVal} (release) ch ${ch + 1}`);
    }
  } else if (!wasPressed && isPressed) {
    m._toggledOn = !m._toggledOn;
    const v = m._toggledOn ? onVal : offVal;
    midi.cc(ch, ccNum, v);
    logLine(`Button ${idx} → CC ${ccNum} = ${v} (${m._toggledOn ? "ON" : "OFF"}) ch ${ch + 1}`);
  }

  m._wasPressed = isPressed;
}

const HANDLERS = {
  buttonNote: handleButtonNote,
  bankProgram: handleBankProgram,
  bankProgramRelative: handleBankProgramRelative,
  transport: handleTransport,
  axisCC: handleAxisCC,
  buttonCC: handleButtonCC,
  buttonCCDigital: handleButtonCCDigital,
};

export function createMappingRuntimeRunner({ midi, logLine, getBPState }) {
  function applyMappingsFrame({ mappings, pad, ch, deadzone, smooth, smoothedAxes }) {
    for (const m of mappings) {
      const handler = HANDLERS[m?.kind];
      if (!handler) continue;

      handler({
        m,
        pad,
        ch,
        deadzone,
        smooth,
        smoothedAxes,
        midi,
        logLine,
        getBPState,
      });
    }
  }

  return { applyMappingsFrame };
}
