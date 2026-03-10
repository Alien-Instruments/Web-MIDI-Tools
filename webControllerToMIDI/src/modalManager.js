export function createModalManager({ getById }) {
  const modalReturnFocus = new Map();

  function getModalFocusableElements(modal) {
    if (!modal) return [];
    const selectors = [
      "button:not([disabled])",
      "[href]",
      "input:not([disabled]):not([type='hidden'])",
      "select:not([disabled])",
      "textarea:not([disabled])",
      "[tabindex]:not([tabindex='-1'])",
    ];
    return Array.from(modal.querySelectorAll(selectors.join(","))).filter((el) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.hidden) return false;
      if (el.closest("[hidden]")) return false;
      return true;
    });
  }

  function focusIntoModal(modal) {
    if (!(modal instanceof HTMLElement) || modal.hidden) return;
    const focusables = getModalFocusableElements(modal);
    const target = focusables[0] ?? modal.querySelector(".modal__panel");
    if (target instanceof HTMLElement) {
      if (!focusables.length && !target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus();
    }
  }

  function setOpen(modalId, isOpen) {
    const modal = getById(modalId);
    if (!(modal instanceof HTMLElement)) return;

    if (isOpen) {
      if (modal.hidden) {
        const active = document.activeElement;
        if (active instanceof HTMLElement) modalReturnFocus.set(modalId, active);
      }
      modal.hidden = false;
      requestAnimationFrame(() => focusIntoModal(modal));
      return;
    }

    modal.hidden = true;
    const prev = modalReturnFocus.get(modalId);
    if (prev instanceof HTMLElement && prev.isConnected) {
      prev.focus();
    }
  }

  function handleKeydown(e, modalId, onClose) {
    if (!(e instanceof KeyboardEvent)) return;
    const modal = getById(modalId);
    if (!(modal instanceof HTMLElement) || modal.hidden) return;

    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }

    if (e.key !== "Tab") return;

    const focusables = getModalFocusableElements(modal);
    if (focusables.length === 0) {
      e.preventDefault();
      focusIntoModal(modal);
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (e.shiftKey) {
      if (active === first || !modal.contains(active)) {
        e.preventDefault();
        last.focus();
      }
      return;
    }

    if (active === last || !modal.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }

  return { setOpen, handleKeydown };
}
