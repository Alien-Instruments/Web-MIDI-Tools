export function createGamepadInputManager({
  getById,
  getLearnTarget,
  setLearnTarget,
  getMappings,
  renderMappings,
  logLine,
  announceLine,
  onGamepadConnected,
}) {
  function findFirstGamepad() {
    const pads = navigator.getGamepads?.() ?? [];
    return pads.find((p) => p && p.connected) ?? null;
  }

  function updatePadStatus(pad) {
    const el = getById("padStatus");
    if (!el) return;

    if (!pad) {
      el.textContent = "not connected";
      return;
    }
    el.textContent = `${pad.id} (index ${pad.index})`;
  }

  function handleGamepadConnected(e) {
    const gp = e.gamepad;
    updatePadStatus(gp);
    logLine(`Gamepad connected: ${gp.id} (index ${gp.index})`);
    onGamepadConnected?.(gp);
  }

  function handleGamepadDisconnected(e) {
    logLine(`Gamepad disconnected: ${e.gamepad.id} (index ${e.gamepad.index})`);
    updatePadStatus(findFirstGamepad());
  }

  function bindWindowEvents() {
    window.addEventListener("gamepadconnected", handleGamepadConnected);
    window.addEventListener("gamepaddisconnected", handleGamepadDisconnected);
  }

  function applyLearnIfArmed(pad, btnChanges, axisChanges) {
    const learnTarget = getLearnTarget();
    if (!learnTarget) return;

    const { mapIndex, field } = learnTarget;
    const mappings = getMappings();
    const m = mappings[mapIndex];
    if (!m) {
      setLearnTarget(null);
      return;
    }

    if (field === "buttonIndex") {
      const analogMoved = pad.buttons
        .map((b, idx) => ({ idx, v: Number(b?.value ?? 0) }))
        .find((x) => x.v > 0.15);

      if (analogMoved) {
        m.buttonIndex = analogMoved.idx;
        setLearnTarget(null);
        renderMappings();
        logLine(
          `Learn set: mapping #${mapIndex + 1} buttonIndex = ${analogMoved.idx} (analog)`,
        );
        announceLine(
          `Learned source for mapping ${mapIndex + 1}. Trigger or analog button ${analogMoved.idx}.`,
          "assertive",
        );
        return;
      }

      const pressed = btnChanges.find((x) => x.pressedNow);
      if (pressed) {
        m.buttonIndex = pressed.index;
        setLearnTarget(null);
        renderMappings();
        logLine(`Learn set: mapping #${mapIndex + 1} buttonIndex = ${pressed.index}`);
        announceLine(
          `Learned source for mapping ${mapIndex + 1}. Button ${pressed.index}.`,
          "assertive",
        );
      }
      return;
    }

    if (field === "axisIndex") {
      const moved = axisChanges.find((x) => x.magnitude > 0.08);
      if (moved) {
        m.axisIndex = moved.index;
        setLearnTarget(null);
        renderMappings();
        logLine(`Learn set: mapping #${mapIndex + 1} axisIndex = ${moved.index}`);
        announceLine(
          `Learned source for mapping ${mapIndex + 1}. Axis ${moved.index}.`,
          "assertive",
        );
      }
    }
  }

  return {
    bindWindowEvents,
    findFirstGamepad,
    updatePadStatus,
    applyLearnIfArmed,
  };
}
