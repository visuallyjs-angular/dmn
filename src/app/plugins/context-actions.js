import {
    DECISION,
    BKM,
    KNOWLEDGE_SOURCE,
    TEXT_ANNOTATION,
    LOGIC_DECISION_TABLE,
    LOGIC_LITERAL_EXPRESSION,
    LOGIC_NONE,
    DMN_ELEMENT_DEFAULTS,
    resolveDmnEdgeType,
    createDefaultDecisionTable,
    createDefaultLiteralExpression
} from "../dmn/definitions.js";
import { getDmnContextPadActions } from "./context-pad-actions.js";

export function contextActions(surface, selectedVertex, onOpenLogic, onEditLabel) {
    const helpers = {
        openLogicView: (vertex) => onOpenLogic(vertex.id),
        toggleDecisionLogic: (vertex) => {
            const current = vertex.data?.logicType || LOGIC_NONE;
            const next = current === LOGIC_DECISION_TABLE ? LOGIC_LITERAL_EXPRESSION : LOGIC_DECISION_TABLE;
            const patch = { logicType: next };
            if (next === LOGIC_DECISION_TABLE && !vertex.data?.decisionTable) {
                patch.decisionTable = createDefaultDecisionTable(vertex.data?.label);
            }
            if (next === LOGIC_LITERAL_EXPRESSION && !vertex.data?.literalExpression) {
                patch.literalExpression = createDefaultLiteralExpression(vertex.data?.label);
            }
            surface.model.updateNode(vertex, patch);
        },
        appendConnectedNode: (anchorVertex, targetType, direction) => {
            const defaults = DMN_ELEMENT_DEFAULTS[targetType];
            const parentGroup = anchorVertex.group || null;
            const gx = parentGroup?.data?.x ?? 0;
            const gy = parentGroup?.data?.y ?? 0;
            const ax = gx + (anchorVertex.data?.x ?? 0);
            const ay = gy + (anchorVertex.data?.y ?? 0);
            const aw = anchorVertex.data?.width ?? 170;
            const ah = anchorVertex.data?.height ?? 72;

            let nx = ax;
            let ny = ay;
            if (targetType === TEXT_ANNOTATION) {
                nx = ax + aw + 60;
                ny = ay - 20;
            } else if (direction === "incoming") {
                nx = ax + (targetType === BKM ? -aw - 70 : targetType === KNOWLEDGE_SOURCE ? aw + 70 : 0);
                ny = ay + ah + 90;
            } else {
                nx = ax;
                ny = ay - defaults.height - 90;
            }

            const newId = `${targetType}_${Date.now()}`;
            const payload = {
                id: newId,
                type: targetType,
                ...defaults,
                x: Math.round(nx),
                y: Math.round(ny)
            };
            if (targetType === DECISION) {
                payload.decisionTable = createDefaultDecisionTable(payload.label);
            }

            surface.model.transaction(() => {
                const created = surface.model.addNode(payload);
                const sourceNode = direction === "incoming" ? created : anchorVertex;
                const targetNode = direction === "incoming" ? anchorVertex : created;
                const edgeType = resolveDmnEdgeType(sourceNode.type, targetNode.type);
                if (edgeType) {
                    surface.model.addEdge({
                        source: sourceNode,
                        target: targetNode,
                        data: { type: edgeType }
                    });
                }
            });

        },
        editLabel: (vertex) => onEditLabel(vertex),
        deleteVertex: (vertex) => {
            if (vertex.objectType === "Group") {
                surface.model.removeGroup(vertex, false);
            } else {
                surface.model.removeNode(vertex);
            }
        }
    };

    return getDmnContextPadActions(selectedVertex, helpers);
}
