import {
    ELEMENT_PATH,
    ELEMENT_RECT,
    IconElement
} from "@visuallyjs/browser-ui";
import {
    LOGIC_DECISION_TABLE,
    LOGIC_LITERAL_EXPRESSION,
    DECISION,
    INPUT_DATA,
    BKM,
    KNOWLEDGE_SOURCE,
    DECISION_SERVICE,
    TEXT_ANNOTATION,
    GROUP
} from "./definitions.js";

export const TAG_DMN_ICON = "vjs-dmn-icon";

const defaultStroke = () => ({
    stroke: "currentColor",
    fill: "none",
    "stroke-width": 2,
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
});

export const decisionTableIcon = {
    id: LOGIC_DECISION_TABLE,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_RECT, atts: { x: 2, y: 3, width: 20, height: 18, rx: 2 } },
        { tag: ELEMENT_RECT, atts: { x: 2, y: 3, width: 20, height: 5, rx: 1, fill: "currentColor", stroke: "none" } },
        { tag: ELEMENT_PATH, atts: { d: "M 9 8 L 9 21 M 2 14 L 22 14" } }
    ]
};

export const literalExpressionIcon = {
    id: LOGIC_LITERAL_EXPRESSION,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_RECT, atts: { x: 2, y: 3, width: 20, height: 18, rx: 2 } },
        { tag: ELEMENT_PATH, atts: { d: "M 6 9 L 11 9 M 6 13 L 18 13 M 6 17 L 14 17" } }
    ]
};

export const decisionIcon = {
    id: DECISION,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_RECT, atts: { x: 2, y: 5, width: 20, height: 14, rx: 2 } }
    ]
};

export const inputDataIcon = {
    id: INPUT_DATA,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_RECT, atts: { x: 2, y: 6, width: 20, height: 12, rx: 6 } }
    ]
};

export const bkmIcon = {
    id: BKM,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_PATH, atts: { d: "M 7 5 L 22 5 L 22 14 L 17 19 L 2 19 L 2 10 Z" } }
    ]
};

export const knowledgeSourceIcon = {
    id: KNOWLEDGE_SOURCE,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_PATH, atts: { d: "M 3 4 L 21 4 L 21 17 C 16 14, 12 22, 3 19 Z" } }
    ]
};

export const textAnnotationIcon = {
    id: TEXT_ANNOTATION,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_PATH, atts: { d: "M 10 4 L 4 4 L 4 20 L 10 20" } },
        { tag: ELEMENT_PATH, atts: { d: "M 9 9 L 20 9 M 9 13 L 18 13 M 9 17 L 15 17", "stroke-width": 1.6 } }
    ]
};

export const decisionServiceIcon = {
    id: DECISION_SERVICE,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_RECT, atts: { x: 2, y: 3, width: 20, height: 18, rx: 4 } },
        { tag: ELEMENT_PATH, atts: { d: "M 2 12 L 22 12", "stroke-dasharray": "3 2" } }
    ]
};

export const groupIcon = {
    id: GROUP,
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    atts: defaultStroke(),
    shapes: [
        { tag: ELEMENT_RECT, atts: { x: 2, y: 4, width: 20, height: 16, rx: 4, "stroke-dasharray": "5 3 1 3" } }
    ]
};

export const DMN_ICONS = [
    decisionTableIcon,
    literalExpressionIcon,
    decisionIcon,
    inputDataIcon,
    bkmIcon,
    knowledgeSourceIcon,
    decisionServiceIcon,
    textAnnotationIcon,
    groupIcon
];

class DmnIconElement extends IconElement {
    findIcon(id) {
        return DMN_ICONS.find((icon) => icon.id === id);
    }
}

export function registerDMNIconTag() {
    if (typeof customElements !== "undefined" && !customElements.get(TAG_DMN_ICON)) {
        customElements.define(TAG_DMN_ICON, DmnIconElement);
    }
}
