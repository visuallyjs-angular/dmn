import {
    DECISION,
    INPUT_DATA,
    BKM,
    KNOWLEDGE_SOURCE,
    DECISION_SERVICE,
    TEXT_ANNOTATION,
    LOGIC_DECISION_TABLE,
    LOGIC_LITERAL_EXPRESSION
} from "../dmn/definitions.js";

/**
 * Declarative per-vertex action definitions prototyping custom actions for `DiagramToolsPlugin`.
 */
export function getDmnContextPadActions(vertex, helpers) {
    if (!vertex) return [];
    const { type, data } = vertex;
    const actions = [];

    if (type === DECISION) {
        if (data?.logicType === LOGIC_DECISION_TABLE) {
            actions.push({
                id: "open-table",
                label: "Edit Table",
                title: "Open Decision Table editor",
                primary: true,
                icon: "table",
                onClick: () => helpers.openLogicView(vertex)
            });
        } else if (data?.logicType === LOGIC_LITERAL_EXPRESSION) {
            actions.push({
                id: "open-expression",
                label: "Edit Expression",
                title: "Open Literal Expression editor",
                primary: true,
                icon: "code",
                onClick: () => helpers.openLogicView(vertex)
            });
        }

        actions.push({
            id: "toggle-logic",
            title: data?.logicType === LOGIC_DECISION_TABLE
                ? "Switch to Literal Expression"
                : "Switch to Decision Table",
            icon: "swap",
            onClick: () => helpers.toggleDecisionLogic(vertex)
        });

        actions.push({
            id: "append-input",
            title: "Add required Input Data",
            icon: "add-input",
            onClick: () => helpers.appendConnectedNode(vertex, INPUT_DATA, "incoming")
        });

        actions.push({
            id: "append-decision",
            title: "Add downstream Decision",
            icon: "add-decision",
            onClick: () => helpers.appendConnectedNode(vertex, DECISION, "outgoing")
        });

        actions.push({
            id: "append-bkm",
            title: "Add Business Knowledge Model",
            icon: "add-bkm",
            onClick: () => helpers.appendConnectedNode(vertex, BKM, "incoming")
        });

        actions.push({
            id: "append-ks",
            title: "Add Knowledge Source",
            icon: "add-ks",
            onClick: () => helpers.appendConnectedNode(vertex, KNOWLEDGE_SOURCE, "incoming")
        });
    } else if (type === INPUT_DATA) {
        actions.push({
            id: "append-decision",
            label: "+ Decision",
            title: "Connect to new Decision",
            primary: true,
            icon: "add-decision",
            onClick: () => helpers.appendConnectedNode(vertex, DECISION, "outgoing")
        });
    } else if (type === BKM || type === DECISION_SERVICE) {
        actions.push({
            id: "append-decision",
            label: "+ Decision",
            title: "Connect to new Decision",
            primary: true,
            icon: "add-decision",
            onClick: () => helpers.appendConnectedNode(vertex, DECISION, "outgoing")
        });
    } else if (type === KNOWLEDGE_SOURCE) {
        actions.push({
            id: "append-decision",
            label: "+ Decision",
            title: "Govern a new Decision",
            primary: true,
            icon: "add-decision",
            onClick: () => helpers.appendConnectedNode(vertex, DECISION, "outgoing")
        });
    }

    if (type !== TEXT_ANNOTATION) {
        actions.push({
            id: "append-annotation",
            title: "Add Text Annotation",
            icon: "annotation",
            onClick: () => helpers.appendConnectedNode(vertex, TEXT_ANNOTATION, "outgoing")
        });
    }

    actions.push({
        id: "rename",
        title: "Rename inline (double-click)",
        icon: "edit",
        onClick: () => helpers.editLabel(vertex)
    });

    actions.push({
        id: "delete",
        title: "Delete element",
        danger: true,
        icon: "trash",
        onClick: () => helpers.deleteVertex(vertex)
    });

    return actions;
}
