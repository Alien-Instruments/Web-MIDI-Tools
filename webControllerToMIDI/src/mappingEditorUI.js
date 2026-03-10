import { clamp } from "./coreUtils.js";
import {
  MAP_SELECT_NUMERIC_KEYS,
  buildMappingEditorSections,
  getMappingBriefSummary,
  getMappingLearnField,
  getMappingTypeLabel,
} from "./mappingTypeRegistry.js";

export function createMappingEditorUI({
  getById,
  getMappings,
  getEditingMapIndex,
  setEditingMapIndex,
  getLearnTarget,
  setLearnTarget,
  getPendingEditorAnnouncement,
  setPendingEditorAnnouncement,
  isMappingModalOpen,
  setMappingModalOpen,
  onDeleteMapping,
  getMappingSourceSummary,
  getMappingSpeechSummary,
  logLine,
  announceLine,
}) {
  function clearEditor() {
    const editor = getById("mappingEditor");
    if (editor) editor.innerHTML = "";
  }

  function renderMappingEditor() {
    const editor = getById("mappingEditor");
    const title = getById("mappingModalTitle");
    const subtitle = getById("mappingModalSubtitle");
    const mappings = getMappings();
    const idx = getEditingMapIndex();

    if (!editor) return;

    if (!Number.isInteger(idx) || idx < 0 || idx >= mappings.length) {
      editor.innerHTML = "";
      if (title) title.textContent = "Mapping";
      if (subtitle) subtitle.textContent = "";
      return;
    }

    const m = mappings[idx];
    if (title) title.textContent = `Edit Mapping #${idx + 1}`;
    if (subtitle) {
      subtitle.textContent = `${getMappingTypeLabel(m)} • ${getMappingSourceSummary(m)}`;
    }

    const { targetHTML = "", optionsHTML = "" } = buildMappingEditorSections(
      m,
      idx,
    );

    const learnField = getMappingLearnField(m);
    const sourceIdx = m[learnField];
    const sourceLabel = learnField === "buttonIndex" ? "Button" : "Axis";
    const learnTarget = getLearnTarget();
    const learnArmed =
      learnTarget &&
      learnTarget.mapIndex === idx &&
      learnTarget.field === learnField;

    editor.innerHTML = `
      <div class="mapping-editor-meta">
        <div><strong>Source:</strong> ${sourceLabel} ${Number.isFinite(sourceIdx) ? sourceIdx : "—"}</div>
        <div class="small">${learnArmed ? "Learn armed: press/move a control…" : "Use Learn to capture the source control."}</div>
      </div>
      <div class="mapping-editor-toolbar">
        <button type="button" id="mappingEditorLearnBtn" data-title="Arm learn mode, then press or move the controller input you want to use as the source.">Learn Source</button>
        <button type="button" id="mappingEditorDeleteBtn" data-title="Delete this mapping from the current list.">Delete Mapping</button>
      </div>
      <div class="mapping-editor-section">
        <h3>Target</h3>
        <div class="mapping-editor-fields">${targetHTML || `<div class="small">No target settings.</div>`}</div>
      </div>
      <div class="mapping-editor-section">
        <h3>Options</h3>
        <div class="mapping-editor-fields">${optionsHTML || `<div class="small">No extra options.</div>`}</div>
      </div>
    `;

    getById("mappingEditorLearnBtn")?.addEventListener("click", () => {
      setLearnTarget({ mapIndex: idx, field: learnField });
      renderMappingEditor();
      logLine(
        `Learn armed for mapping #${idx + 1} (${learnField}). Press/move a control…`,
      );
      announceLine(
        `Learn armed for mapping ${idx + 1}. ${learnField === "buttonIndex" ? "Press a button or trigger." : "Move an axis."}`,
        "assertive",
      );
    });

    getById("mappingEditorDeleteBtn")?.addEventListener("click", () => {
      onDeleteMapping(idx);
    });

    if (getPendingEditorAnnouncement() && isMappingModalOpen()) {
      setPendingEditorAnnouncement(false);
      announceLine(getMappingSpeechSummary(m, idx), "assertive");
    }
  }

  function renderMappings() {
    const tbody = getById("mapRows");
    const mappings = getMappings();
    if (!tbody) return;
    tbody.innerHTML = "";

    if (mappings.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 4;
      td.textContent = "No mappings yet. Add one to open the setup modal.";
      td.className = "small";
      tr.appendChild(td);
      tbody.appendChild(tr);
      renderMappingEditor();
      return;
    }

    mappings.forEach((m, i) => {
      const tr = document.createElement("tr");

      const tdSource = document.createElement("td");
      tdSource.textContent = getMappingSourceSummary(m);
      tr.appendChild(tdSource);

      const tdType = document.createElement("td");
      tdType.textContent = getMappingTypeLabel(m);
      tr.appendChild(tdType);

      const tdDetails = document.createElement("td");
      tdDetails.textContent = getMappingBriefSummary(m);
      tr.appendChild(tdDetails);

      const tdActions = document.createElement("td");
      const openBtn = document.createElement("button");
      openBtn.textContent = "Edit";
      openBtn.dataset.title =
        "Open this mapping in the editor modal to change its settings.";
      openBtn.addEventListener("click", () => {
        setEditingMapIndex(i);
        setMappingModalOpen(true);
        renderMappingEditor();
      });

      const delBtn = document.createElement("button");
      delBtn.textContent = "Delete";
      delBtn.dataset.title = "Delete this mapping from the current list.";
      delBtn.addEventListener("click", () => onDeleteMapping(i));

      tdActions.appendChild(openBtn);
      tdActions.appendChild(delBtn);
      tr.appendChild(tdActions);

      tbody.appendChild(tr);
    });

    renderMappingEditor();
  }

  function bindEditorEvents() {
    const editor = getById("mappingEditor");
    if (!editor) return;

    editor.addEventListener("input", (e) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement)) return;
      const i = Number(t.dataset.i);
      const k = t.dataset.k;
      const mappings = getMappings();
      if (!Number.isFinite(i) || !k || !mappings[i]) return;

      if (t.type === "text") {
        mappings[i][k] = t.value;
        return;
      }

      const v = Number(t.value);
      if (!Number.isFinite(v)) return;
      mappings[i][k] = v;
    });

    editor.addEventListener("change", (e) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement) || t.type !== "text") return;
      if (!t.dataset.k) return;
      renderMappings();
    });

    editor.addEventListener("change", (e) => {
      const t = e.target;
      if (!(t instanceof HTMLSelectElement)) return;
      const i = Number(t.dataset.i);
      const k = t.dataset.k;
      const mappings = getMappings();
      if (!Number.isFinite(i) || !k || !mappings[i]) return;

      if (k === "note" && mappings[i]?.kind === "buttonNote") {
        mappings[i][k] = clamp(Number(t.value), 0, 127);
        return;
      }

      let v = t.value;
      if (v === "true") v = true;
      if (v === "false") v = false;
      if (MAP_SELECT_NUMERIC_KEYS.has(k)) {
        const n = Number(v);
        if (!Number.isFinite(n)) return;
        v = n;
      }
      mappings[i][k] = v;
      renderMappings();
    });
  }

  bindEditorEvents();

  return {
    clearEditor,
    renderMappingEditor,
    renderMappings,
  };
}
