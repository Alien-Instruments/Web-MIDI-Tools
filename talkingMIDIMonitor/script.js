(() => {
  // UI
  const btnEnable = document.getElementById("btnEnable");
  const inputSelect = document.getElementById("inputSelect");
  const liveMode = document.getElementById("liveMode");
  const intervalSel = document.getElementById("interval");
  const ariaLive = document.getElementById("ariaLive");
  const logEl = document.getElementById("log");
  const btnClear = document.getElementById("btnClear");
  const ccNameMode = document.getElementById("ccNameMode");
  const btnPause = document.getElementById("btnPause");
  const btnMute = document.getElementById("btnMute");
  const btnLearnCC = document.getElementById("btnLearnCC");
  const ariaStatus = document.getElementById("ariaStatus");
  const statusText = document.getElementById("statusText");

  // toggles
  const T = {
    noteOn: document.getElementById("tNoteOn"),
    noteOff: document.getElementById("tNoteOff"),
    cc: document.getElementById("tCC"),
    pc: document.getElementById("tPC"),
    polyAT: document.getElementById("tPolyAT"),
    chAT: document.getElementById("tChAT"),
    pitch: document.getElementById("tPitch"),
    transport: document.getElementById("tTransport"),
    clock: document.getElementById("tClock"),
    active: document.getElementById("tActive"),
    sysex: document.getElementById("tSysEx"),
    otherSystem: document.getElementById("tOtherSystem"),
    unknown: document.getElementById("tUnknown"),
  };

  // verbosity / formatting
  const verbosity = document.getElementById("verbosity");
  const speakChannel = document.getElementById("speakChannel");
  const ccNaming = document.getElementById("ccNaming");
  const speakNoteName = document.getElementById("speakNoteName");
  const speakVelocity = document.getElementById("speakVelocity");
  const speakRawHex = document.getElementById("speakRawHex");
  const maxQueue = document.getElementById("maxQueue");

  // flood control
  const dropSameWithin = document.getElementById("dropSameWithin");
  const minGapPerCC = document.getElementById("minGapPerCC");
  const collapseCC = document.getElementById("collapseCC");
  const collapsePitch = document.getElementById("collapsePitch");

  let midiAccess = null;
  let currentInput = null;
  const MAX_LOG_ENTRIES = 300;
  let isPaused = false; // pauses speaking (and optionally queuing)
  let isMuted = false; // mutes announcements (still logs)
  let learnCCActive = false; // learn-next-CC mode

  // Announcer queue
  let queue = [];
  let timer = null;

  // Flood tracking
  const lastSame = new Map(); // key: speech string => time
  const lastCC = new Map(); // key: ch-cc => {val, t}
  const lastPitch = new Map(); // key: ch => {val, t}

  // Common MIDI CC names (GM/MIDI 1.0 conventions).
  const CC_NAMES = new Map([
    [0, "Bank Select (MSB)"],
    [1, "Modulation Wheel"],
    [2, "Breath Controller"],
    [4, "Foot Controller"],
    [5, "Portamento Time"],
    [6, "Data Entry (MSB)"],
    [7, "Channel Volume"],
    [8, "Balance"],
    [10, "Pan"],
    [11, "Expression"],
    [12, "Effect Control 1"],
    [13, "Effect Control 2"],
    [16, "General Purpose 1"],
    [17, "General Purpose 2"],
    [18, "General Purpose 3"],
    [19, "General Purpose 4"],

    [32, "Bank Select (LSB)"],
    [38, "Data Entry (LSB)"],

    [64, "Sustain Pedal (Damper)"],
    [65, "Portamento On/Off"],
    [66, "Sostenuto"],
    [67, "Soft Pedal"],
    [68, "Legato Footswitch"],
    [69, "Hold 2"],

    [70, "Sound Controller 1 (Sound Variation)"],
    [71, "Sound Controller 2 (Resonance)"],
    [72, "Sound Controller 3 (Release Time)"],
    [73, "Sound Controller 4 (Attack Time)"],
    [74, "Sound Controller 5 (Brightness)"],
    [75, "Sound Controller 6"],
    [76, "Sound Controller 7"],
    [77, "Sound Controller 8"],
    [78, "Sound Controller 9"],
    [79, "Sound Controller 10"],

    [80, "General Purpose 5"],
    [81, "General Purpose 6"],
    [82, "General Purpose 7"],
    [83, "General Purpose 8"],

    [84, "Portamento Control"],

    [91, "Reverb Send Level"],
    [92, "Tremolo Depth"],
    [93, "Chorus Send Level"],
    [94, "Detune (Celeste)"],
    [95, "Phaser Depth"],

    [96, "Data Increment"],
    [97, "Data Decrement"],
    [98, "NRPN (LSB)"],
    [99, "NRPN (MSB)"],
    [100, "RPN (LSB)"],
    [101, "RPN (MSB)"],

    [120, "All Sound Off"],
    [121, "Reset All Controllers"],
    [122, "Local Control On/Off"],
    [123, "All Notes Off"],
    [124, "Omni Mode Off"],
    [125, "Omni Mode On"],
    [126, "Mono Mode On"],
    [127, "Poly Mode On"],
  ]);

  function getCCName(ccNumber) {
    return CC_NAMES.get(ccNumber) || `Controller ${ccNumber}`;
  }

  function announceStatus(text) {
    // Visible status line for everyone
    if (statusText) statusText.textContent = text;

    // SR status live region: force change
    if (ariaStatus) {
      ariaStatus.textContent = "";
      setTimeout(() => {
        ariaStatus.textContent = text;
      }, 10);
    }
  }

  function startAnnouncer() {
    stopAnnouncer();
    const ms = parseInt(intervalSel.value, 10);
    timer = setInterval(() => {
      if (isPaused) return;
      if (!queue.length) return;

      const msg = queue.shift();

      ariaLive.textContent = "";
      setTimeout(() => {
        ariaLive.textContent = msg;
      }, 10);
    }, ms);
  }

  function stopAnnouncer() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  intervalSel.addEventListener("change", startAnnouncer);
  liveMode.addEventListener("change", () =>
    ariaLive.setAttribute("aria-live", liveMode.value),
  );

  btnClear.addEventListener("click", () => {
    logEl.textContent = "";
    queue = [];
    lastSame.clear();
    lastCC.clear();
    lastPitch.clear();
    announceStatus("Cleared log and queue.");
  });

  btnPause?.addEventListener("click", () => {
    isPaused = !isPaused;
    btnPause.setAttribute("aria-pressed", String(isPaused));
    btnPause.textContent = isPaused ? "Resume" : "Pause";
    announceStatus(
      isPaused ? "Paused announcements." : "Resumed announcements.",
    );
  });

  btnMute?.addEventListener("click", () => {
    isMuted = !isMuted;
    btnMute.setAttribute("aria-pressed", String(isMuted));
    btnMute.textContent = isMuted
      ? "Unmute announcements"
      : "Mute announcements";
    announceStatus(isMuted ? "Announcements muted." : "Announcements unmuted.");
  });

  btnLearnCC?.addEventListener("click", () => {
    learnCCActive = !learnCCActive;
    btnLearnCC.setAttribute("aria-pressed", String(learnCCActive));
    btnLearnCC.textContent = learnCCActive
      ? "Cancel learn CC"
      : "Learn next CC";
    if (learnCCActive) {
      announceStatus("Learn mode. Move a control to identify its CC.");
    } else {
      announceStatus("Learn mode cancelled.");
    }
  });

  intervalSel.addEventListener("change", () => {
    startAnnouncer();
    announceStatus(
      `Announce interval set to ${intervalSel.value} milliseconds.`,
    );
  });

  liveMode.addEventListener("change", () => {
    ariaLive.setAttribute("aria-live", liveMode.value);
    announceStatus(`Live mode set to ${liveMode.value}.`);
  });

  inputSelect.addEventListener("change", () => {
    const id = inputSelect.value;
    const inp = Array.from(midiAccess.inputs.values()).find((i) => i.id === id);
    attachToInput(inp || null);
    announceStatus(`Input set to ${inp?.name || "selected device"}.`);
  });

  function logLine(text) {
    const li = document.createElement("li");
    li.textContent = text;
    logEl.appendChild(li);

    // Keep scroll pinned to bottom (optional; remove if you prefer)
    logEl.scrollTop = logEl.scrollHeight;

    while (logEl.childElementCount > MAX_LOG_ENTRIES) {
      logEl.removeChild(logEl.firstElementChild);
    }
  }

  async function requestMidiAccessPreferSysex() {
    try {
      const access = await navigator.requestMIDIAccess({ sysex: true });
      return { access, sysexEnabled: true };
    } catch (firstErr) {
      console.warn(
        "MIDI access with SysEx failed. Retrying without SysEx.",
        firstErr,
      );
      const access = await navigator.requestMIDIAccess({ sysex: false });
      return { access, sysexEnabled: false };
    }
  }

  function noteNumberToName(n) {
    const names = [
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
    const name = names[n % 12];
    const octave = Math.floor(n / 12) - 1; // 60=C4
    return `${name}${octave}`;
  }

  function hexBytes(data) {
    return Array.from(data)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(" ");
  }

  function prefixChannel(ch) {
    if (speakChannel.value === "off") return "";
    if (verbosity.value === "short") return `Ch ${ch} `;
    if (verbosity.value === "normal") return `Channel ${ch} `;
    return `MIDI channel ${ch} `;
  }

  function ccLabel() {
    const mode = ccNaming.value;
    if (mode === "cc") return verbosity.value === "verbose" ? "CC" : "CC";
    if (mode === "control")
      return verbosity.value === "short" ? "Ctrl" : "Control Change";
    return verbosity.value === "short" ? "CC control" : "CC, Control Change";
  }

  function describe(data) {
    const status = data[0];
    const type = status & 0xf0;
    const ch = (status & 0x0f) + 1;

    // System common / realtime
    if (status >= 0xf0) {
      if (status === 0xf8) return { kind: "clock", text: "Clock tick" };
      if (status === 0xfe) return { kind: "active", text: "Active sensing" };
      if (status === 0xfa) return { kind: "transport", text: "Start" };
      if (status === 0xfb) return { kind: "transport", text: "Continue" };
      if (status === 0xfc) return { kind: "transport", text: "Stop" };
      if (status === 0xf0)
        return { kind: "sysex", text: "System exclusive message" };

      // Other system messages
      const label =
        verbosity.value === "short"
          ? `System 0x${status.toString(16)}`
          : `System message 0x${status.toString(16)}`;
      return { kind: "otherSystem", text: label };
    }

    // Channel voice messages
    switch (type) {
      case 0x80: {
        // Note Off
        const noteNum = data[1] ?? 0;
        const vel = data[2] ?? 0;
        const note = speakNoteName.checked
          ? noteNumberToName(noteNum)
          : String(noteNum);
        let t;
        if (verbosity.value === "short") t = `${prefixChannel(ch)}Off ${note}`;
        else if (verbosity.value === "normal")
          t = `${prefixChannel(ch)}Note off ${note}`;
        else
          t = `${prefixChannel(ch)}Note off ${note}${speakVelocity.checked ? `, velocity ${vel}` : ""}`;
        // For off, velocity is usually less useful; still optional:
        if (verbosity.value !== "verbose" && speakVelocity.checked)
          t += ` v${vel}`;
        return { kind: "noteOff", text: t };
      }
      case 0x90: {
        // Note On (vel 0 = off)
        const noteNum = data[1] ?? 0;
        const vel = data[2] ?? 0;
        const note = speakNoteName.checked
          ? noteNumberToName(noteNum)
          : String(noteNum);
        if (vel === 0) {
          const t =
            verbosity.value === "short"
              ? `${prefixChannel(ch)}Off ${note}`
              : `${prefixChannel(ch)}Note off ${note}`;
          return { kind: "noteOff", text: t };
        }
        let t;
        if (verbosity.value === "short")
          t = `${prefixChannel(ch)}On ${note}${speakVelocity.checked ? ` v${vel}` : ""}`;
        else if (verbosity.value === "normal")
          t = `${prefixChannel(ch)}Note on ${note}${speakVelocity.checked ? ` velocity ${vel}` : ""}`;
        else
          t = `${prefixChannel(ch)}Note on ${note}${speakVelocity.checked ? `, velocity ${vel}` : ""}`;
        return { kind: "noteOn", text: t };
      }
      case 0xa0: {
        // Poly AT
        const noteNum = data[1] ?? 0;
        const val = data[2] ?? 0;
        const note = speakNoteName.checked
          ? noteNumberToName(noteNum)
          : String(noteNum);
        const t =
          verbosity.value === "short"
            ? `${prefixChannel(ch)}PolyAT ${note} ${val}`
            : `${prefixChannel(ch)}Poly aftertouch ${note} value ${val}`;
        return { kind: "polyAT", text: t };
      }
      case 0xb0: {
        // CC
        const cc = data[1] ?? 0;
        const val = data[2] ?? 0;

        const nameMode = ccNameMode.value; // off | num+name | name-only
        const ccName = getCCName(cc);

        // Build the "controller label" part based on name mode
        let controllerPart = "";
        if (nameMode === "off") {
          controllerPart = `${ccLabel()} ${cc}`;
        } else if (nameMode === "num+name") {
          controllerPart = `${ccLabel()} ${cc} (${ccName})`;
        } else {
          // name-only
          // No CC number in speech, just the name
          // Still keep ccLabel so user hears it's a controller event, unless verbosity is short
          if (verbosity.value === "short") controllerPart = `${ccName}`;
          else controllerPart = `${ccLabel()} ${ccName}`;
        }

        let base;
        if (verbosity.value === "short")
          base = `${prefixChannel(ch)}${controllerPart} ${val}`;
        else if (verbosity.value === "normal")
          base = `${prefixChannel(ch)}${controllerPart} value ${val}`;
        else base = `${prefixChannel(ch)}${controllerPart}, value ${val}`;

        return { kind: "cc", text: base, ch, cc, val };
      }
      case 0xc0: {
        // Program Change
        const p = data[1] ?? 0;
        const t =
          verbosity.value === "short"
            ? `${prefixChannel(ch)}PC ${p}`
            : `${prefixChannel(ch)}Program change ${p}`;
        return { kind: "pc", text: t };
      }
      case 0xd0: {
        // Channel Pressure
        const val = data[1] ?? 0;
        const t =
          verbosity.value === "short"
            ? `${prefixChannel(ch)}ChPress ${val}`
            : `${prefixChannel(ch)}Channel pressure ${val}`;
        return { kind: "chAT", text: t };
      }
      case 0xe0: {
        // Pitch bend (14-bit)
        const lsb = data[1] ?? 0;
        const msb = data[2] ?? 0;
        const v14 = (msb << 7) | lsb;
        const centered = v14 - 8192;
        const t =
          verbosity.value === "short"
            ? `${prefixChannel(ch)}PB ${centered}`
            : `${prefixChannel(ch)}Pitch bend ${centered}`;
        return { kind: "pitch", text: t, ch, val: centered };
      }
      default: {
        const t =
          verbosity.value === "short"
            ? `${prefixChannel(ch)}Unknown 0x${status.toString(16)}`
            : `${prefixChannel(ch)}Unknown message 0x${status.toString(16)}`;
        return { kind: "unknown", text: t };
      }
    }
  }

  function kindEnabled(kind) {
    switch (kind) {
      case "noteOn":
        return T.noteOn.checked;
      case "noteOff":
        return T.noteOff.checked;
      case "cc":
        return T.cc.checked;
      case "pc":
        return T.pc.checked;
      case "polyAT":
        return T.polyAT.checked;
      case "chAT":
        return T.chAT.checked;
      case "pitch":
        return T.pitch.checked;
      case "transport":
        return T.transport.checked;
      case "clock":
        return T.clock.checked;
      case "active":
        return T.active.checked;
      case "sysex":
        return T.sysex.checked;
      case "otherSystem":
        return T.otherSystem.checked;
      case "unknown":
        return T.unknown.checked;
      default:
        return true;
    }
  }

  function shouldDrop(desc) {
    const now = performance.now();

    // Drop identical speech repeats in a short window (helps with clock/active sensing spam)
    const dropWindow = parseInt(dropSameWithin.value, 10);
    if (dropWindow > 0) {
      const prev = lastSame.get(desc.text);
      if (prev && now - prev < dropWindow) return true;
      lastSame.set(desc.text, now);
    }

    // CC collapse: min gap per CC + ignore identical repeats quickly
    if (desc.kind === "cc" && collapseCC.checked) {
      const gap = parseInt(minGapPerCC.value, 10);
      const key = `${desc.ch}-${desc.cc}`;
      const prev = lastCC.get(key);
      if (prev) {
        if (prev.val === desc.val && now - prev.t < Math.max(50, dropWindow))
          return true;
        if (gap > 0 && now - prev.t < gap) return true;
      }
      lastCC.set(key, { val: desc.val, t: now });
    }

    // Pitch bend collapse (per channel)
    if (desc.kind === "pitch" && collapsePitch.checked) {
      const gap = parseInt(minGapPerCC.value, 10);
      const key = `${desc.ch}`;
      const prev = lastPitch.get(key);
      if (prev) {
        if (prev.val === desc.val && now - prev.t < Math.max(50, dropWindow))
          return true;
        if (gap > 0 && now - prev.t < gap) return true;
      }
      lastPitch.set(key, { val: desc.val, t: now });
    }

    return false;
  }

  function enqueue(desc, raw) {
    // Learn-next-CC: intercept the next CC message and announce it clearly
    if (learnCCActive && desc.kind === "cc") {
      learnCCActive = false;
      btnLearnCC?.setAttribute("aria-pressed", "false");
      if (btnLearnCC) btnLearnCC.textContent = "Learn next CC";

      const ccName = getCCName(desc.cc);
      const learnText =
        `Learned ${ccLabel()} ${desc.cc}: ${ccName}. Value ${desc.val}. ${prefixChannel(desc.ch).trim() || ""}`.trim();

      // Always speak learn result, even if muted (it’s intentional)
      queue.push(learnText);
      logLine(`${learnText}  [${hexBytes(raw)}]`);
      announceStatus(`Learned CC ${desc.cc}: ${ccName}.`);
      return;
    }

    if (!kindEnabled(desc.kind)) return;
    if (shouldDrop(desc)) return;

    const max = parseInt(maxQueue.value, 10);
    if (queue.length >= max) queue = queue.slice(-Math.floor(max * 0.6));

    const spoken = speakRawHex.checked
      ? `${desc.text}. Hex ${hexBytes(raw)}`
      : desc.text;

    // Always log, even when muted/paused
    const logText = `${spoken}  [${hexBytes(raw)}]`;
    logLine(logText);

    // If muted, do not enqueue speech (but keep log)
    if (isMuted) return;

    // If paused, you can choose: either still queue for later, or drop.
    // Current behavior: still queue while paused.
    queue.push(spoken);
  }

  function attachToInput(input) {
    if (currentInput) currentInput.onmidimessage = null;
    currentInput = input;
    if (!currentInput) return;

    currentInput.onmidimessage = (e) => {
      const d = e.data;
      const desc = describe(d);
      enqueue(desc, d);
    };
  }

  function refreshInputs() {
    inputSelect.innerHTML = "";
    const inputs = Array.from(midiAccess.inputs.values());

    if (!inputs.length) {
      const opt = document.createElement("option");
      opt.textContent = "No MIDI inputs found";
      opt.value = "";
      inputSelect.appendChild(opt);
      inputSelect.disabled = true;
      attachToInput(null);
      return;
    }

    inputs.forEach((inp, idx) => {
      const opt = document.createElement("option");
      opt.value = inp.id;
      opt.textContent = inp.name || `Input ${idx + 1}`;
      inputSelect.appendChild(opt);
    });

    inputSelect.disabled = false;
    inputSelect.value = inputs[0].id;
    attachToInput(inputs[0]);
  }

  inputSelect.addEventListener("change", () => {
    const id = inputSelect.value;
    const inp = Array.from(midiAccess.inputs.values()).find((i) => i.id === id);
    attachToInput(inp || null);
  });

  document.addEventListener("keydown", (e) => {
    // Don’t steal keys while typing/selecting
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea") return;

    if (e.key === "p" || e.key === "P") btnPause?.click();
    if (e.key === "m" || e.key === "M") btnMute?.click();
    if (e.key === "l" || e.key === "L") btnLearnCC?.click();
    if (e.key === "c" || e.key === "C") btnClear?.click();
  });

  btnEnable.addEventListener("click", async () => {
    if (!navigator.requestMIDIAccess) {
      alert("Web MIDI is not supported in this browser.");
      return;
    }
    try {
      const { access, sysexEnabled } = await requestMidiAccessPreferSysex();
      midiAccess = access;
      midiAccess.onstatechange = refreshInputs;
      refreshInputs();
      announceStatus("MIDI enabled. Listening for incoming messages.");

      ariaLive.setAttribute("aria-live", liveMode.value);
      startAnnouncer();

      btnEnable.disabled = true;
      btnEnable.textContent = "MIDI enabled";
      enqueue(
        { kind: "otherSystem", text: "MIDI enabled. Listening." },
        new Uint8Array([0x00]),
      );
      if (!sysexEnabled) {
        announceStatus(
          "SysEx permission unavailable. Running in standard MIDI mode.",
        );
        enqueue(
          {
            kind: "otherSystem",
            text: "SysEx permission unavailable. Running in standard MIDI mode.",
          },
          new Uint8Array([0x00]),
        );
      }
    } catch (err) {
      console.error(err);
      alert("Failed to enable MIDI (permission denied or unavailable).");
    }
  });
})();
