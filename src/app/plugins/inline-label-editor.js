import { EVENT_ZOOM, EVENT_PAN } from "@visuallyjs/browser-ui";

/**
 * Framework-agnostic inline canvas label editor for VisuallyJS Surface.
 *
 * Usage:
 *   const editor = attachInlineLabelEditor(surface, { labelProperty: "label" });
 *   // Trigger from `cells.events.dblclick` or programmatically:
 *   editor.editVertex(vertex);
 *   // Cleanup:
 *   editor.destroy();
 */

export function attachInlineLabelEditor(surface, options = {}) {
    const labelProperty = options.labelProperty || "label";
    const multilineTypes = new Set(options.multilineTypes || ["textAnnotation"]);
    const onCommit = options.onCommit || null;

    let activeOverlay = null;
    let activeVertex = null;
    let originalValue = "";

    function close(commit) {
        if (!activeOverlay || !activeVertex) return;
        const overlay = activeOverlay;
        const vertex = activeVertex;
        const newValue = overlay.value.trim();

        activeOverlay = null;
        activeVertex = null;

        if (overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
        }

        if (commit && newValue !== originalValue) {
            const patch = { [labelProperty]: newValue || originalValue };
            if (vertex.objectType === "Group") {
                surface.model.updateGroup(vertex, patch);
            } else {
                surface.model.updateNode(vertex, patch);
            }
            if (onCommit) onCommit(vertex, newValue || originalValue);
        }
    }

    function editVertex(vertex) {
        if (!surface || !vertex) return;
        if (activeOverlay) close(true);

        const el = surface.getRenderedElement(vertex);
        if (!el) return;

        const rect = el.getBoundingClientRect();
        const isMultiline = multilineTypes.has(vertex.type);

        const input = document.createElement(isMultiline ? "textarea" : "input");
        if (!isMultiline) input.type = "text";

        originalValue = vertex.data?.[labelProperty] ?? "";
        input.value = originalValue;
        input.className = `vjs-inline-label-editor ${isMultiline ? "vjs-inline-label-editor-multiline" : ""}`;

        const padX = isMultiline ? 12 : 8;
        const width = Math.max(rect.width - padX * 2, 100);
        const height = isMultiline ? Math.max(rect.height - 12, 44) : Math.min(Math.max(rect.height * 0.45, 28), 36);

        Object.assign(input.style, {
            position: "fixed",
            left: `${rect.left + (rect.width - width) / 2}px`,
            top: `${rect.top + (rect.height - height) / 2}px`,
            width: `${width}px`,
            height: `${height}px`,
            zIndex: "9999",
            textAlign: isMultiline ? "left" : "center"
        });

        input.addEventListener("keydown", (e) => {
            e.stopPropagation();
            if (e.key === "Escape") {
                e.preventDefault();
                close(false);
            } else if (e.key === "Enter" && (!isMultiline || !e.shiftKey)) {
                e.preventDefault();
                close(true);
            }
        });

        input.addEventListener("pointerdown", (e) => e.stopPropagation());
        input.addEventListener("mousedown", (e) => e.stopPropagation());
        input.addEventListener("blur", () => close(true));

        document.body.appendChild(input);
        activeOverlay = input;
        activeVertex = vertex;

        input.focus();
        input.select();
    }

    const cancelOnViewportChange = () => close(true);
    if (surface?.bind) {
        surface.bind(EVENT_ZOOM, cancelOnViewportChange);
        surface.bind(EVENT_PAN, cancelOnViewportChange);
    }

    function destroy() {
        close(false);
        if (surface?.unbind) {
            surface.unbind(EVENT_ZOOM, cancelOnViewportChange);
            surface.unbind(EVENT_PAN, cancelOnViewportChange);
        }
    }

    return {
        editVertex,
        close,
        destroy
    };
}
