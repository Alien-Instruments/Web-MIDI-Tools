import { createMappingPresetManager } from "./mappingPresetManager.js";

export function bindAppControlHandlers({
  getById,
  modalManager,
  populateMappingKindSelect,
  addMappingByKind,
  closeMappingEditor,
  setPresetManagerModalOpen,
  setAddMappingModalOpen,
  getRawButtonSpeakEnabled,
  setRawButtonSpeakEnabled,
  updateRawButtonSpeakToggleUI,
  announceLine,
  clearMappings,
  getMappings,
  applyLoadedMappings,
}) {
  populateMappingKindSelect(getById("newMappingKind"));

  getById("openAddMappingModal")?.addEventListener("click", () => {
    setAddMappingModalOpen(true);
  });

  getById("createMappingFromType")?.addEventListener("click", () => {
    const kind = getById("newMappingKind")?.value;
    if (!kind) return;
    setAddMappingModalOpen(false);
    addMappingByKind(kind);
  });

  getById("cancelAddMapping")?.addEventListener("click", () => setAddMappingModalOpen(false));
  getById("closeAddMappingModal")?.addEventListener("click", () => setAddMappingModalOpen(false));

  getById("mappingModal")?.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.dataset.close === "") closeMappingEditor();
  });
  getById("mappingModal")?.addEventListener("keydown", (e) =>
    modalManager.handleKeydown(e, "mappingModal", closeMappingEditor),
  );

  getById("presetManagerModal")?.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.dataset.close === "") setPresetManagerModalOpen(false);
  });
  getById("presetManagerModal")?.addEventListener("keydown", (e) =>
    modalManager.handleKeydown(e, "presetManagerModal", () =>
      setPresetManagerModalOpen(false),
    ),
  );

  getById("addMappingModal")?.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.dataset.close === "") setAddMappingModalOpen(false);
  });
  getById("addMappingModal")?.addEventListener("keydown", (e) =>
    modalManager.handleKeydown(e, "addMappingModal", () => setAddMappingModalOpen(false)),
  );

  getById("closeMappingEditor")?.addEventListener("click", closeMappingEditor);
  getById("mappingEditorDone")?.addEventListener("click", closeMappingEditor);
  getById("openPresetManager")?.addEventListener("click", () => setPresetManagerModalOpen(true));
  getById("closePresetManager")?.addEventListener("click", () => setPresetManagerModalOpen(false));
  getById("presetManagerDone")?.addEventListener("click", () => setPresetManagerModalOpen(false));

  getById("toggleInputSpeak")?.addEventListener("click", () => {
    setRawButtonSpeakEnabled(!getRawButtonSpeakEnabled());
    updateRawButtonSpeakToggleUI();
    announceLine(
      `Button press announcements ${getRawButtonSpeakEnabled() ? "on" : "off"}.`,
      "assertive",
    );
  });

  getById("clearMaps")?.addEventListener("click", clearMappings);

  createMappingPresetManager({
    selectEl: getById("mappingPresetSelect"),
    nameEl: getById("mappingPresetName"),
    saveBtn: getById("saveMappingPreset"),
    deleteBtn: getById("deleteMappingPreset"),
    statusEl: getById("mappingPresetStatus"),
    getMappings,
    applyMappings: applyLoadedMappings,
  });
}
