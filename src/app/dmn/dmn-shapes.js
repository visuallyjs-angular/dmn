import {
    DECISION,
    INPUT_DATA,
    BKM,
    KNOWLEDGE_SOURCE,
    DECISION_SERVICE,
    TEXT_ANNOTATION,
    GROUP,
    DMN_ELEMENT_DEFAULTS
} from "./definitions.js";
import { DMN_ICONS } from "./dmn-icons.js";

function shapeSpec(type) {
    const { width, height, ...payload } = DMN_ELEMENT_DEFAULTS[type];
    return { initialSize: { width, height }, payload };
}

/**
 * DMN 1.3 ShapeSet for VisuallyJS ShapeLibrary.
 */
/** @type {import("@visuallyjs/browser-ui").ShapeSet} */
export const DMN_SHAPES = {
    id: "dmn",
    name: "DMN 1.3",
    icons: DMN_ICONS,
    shapes: [
        {
            type: DECISION,
            label: "Decision",
            group: "Elements",
            description: "Determines an output value using a Decision Table or Literal Expression",
            ...shapeSpec(DECISION),
            template: `<g class="vjs-dmn-shape-decision">
                <rect x="0" y="0" width="{{width}}" height="{{height}}" rx="6" ry="6" data-vjs-perimeter="true"/>
                <rect x="0" y="0" width="{{width}}" height="5" rx="3" fill="{{outline || '#4f46e5'}}" stroke="none"/>
                <g class="vjs-dmn-logic-badge" data-dmn-open-logic="true" transform="translate(8, 11)">
                    <rect x="-2" y="-2" width="22" height="22" rx="4" fill="#eef2ff" stroke="none"/>
                </g>
                <vjs-include-icon key="logicType" x="0.06" y="0.16" size="0.22"/>
            </g>`
        },
        {
            type: INPUT_DATA,
            label: "Input Data",
            group: "Elements",
            description: "Information used as input by one or more Decisions",
            ...shapeSpec(INPUT_DATA),
            template: `<g class="vjs-dmn-shape-input">
                <rect x="0" y="0" width="{{width}}" height="{{height}}" rx="{{height / 2}}" ry="{{height / 2}}" data-vjs-perimeter="true"/>
            </g>`
        },
        {
            type: BKM,
            label: "Business Knowledge",
            group: "Elements",
            description: "Encapsulated reusable business logic or function (BKM)",
            ...shapeSpec(BKM),
            template: `<g class="vjs-dmn-shape-bkm">
                <polygon points="16,0 {{width}},0 {{width}},{{height - 16}} {{width - 16}},{{height}} 0,{{height}} 0,16" stroke-linejoin="round" data-vjs-perimeter="true"/>
            </g>`
        },
        {
            type: KNOWLEDGE_SOURCE,
            label: "Knowledge Source",
            group: "Elements",
            description: "An authority such as a policy, regulation, or domain expert",
            ...shapeSpec(KNOWLEDGE_SOURCE),
            template: `<g class="vjs-dmn-shape-ks">
                <path d="M 0 0 L {{width}} 0 L {{width}} {{height - 12}} C {{width * 0.72}} {{height - 24}}, {{width * 0.28}} {{height + 4}}, 0 {{height - 10}} Z" stroke-linejoin="round" data-vjs-perimeter="true"/>
            </g>`
        },
        {
            type: DECISION_SERVICE,
            label: "Decision Service",
            group: "Elements",
            objectType: "Group",
            description: "Reusable service exposing Output Decisions (top) and Encapsulated Decisions (bottom)",
            labelPosition: "top",
            ...shapeSpec(DECISION_SERVICE),
            template: `<g class="vjs-dmn-shape-service">
                <rect x="0" y="0" width="{{width}}" height="{{height}}" rx="14" ry="14" data-vjs-perimeter="true"/>
                <line x1="0" y1="{{height * (dividerRatio || 0.5)}}" x2="{{width}}" y2="{{height * (dividerRatio || 0.5)}}" stroke="{{outline || '#0f766e'}}" stroke-width="1.5" stroke-dasharray="6 4"/>
                <text x="12" y="18" font-size="10" font-weight="600" fill="#0f766e" stroke="none">Output Decisions</text>
                <text x="12" y="{{height * (dividerRatio || 0.5) + 16}}" font-size="10" font-weight="600" fill="#64748b" stroke="none">Encapsulated Decisions</text>
                <g data-vjs-group-content="true"></g>
            </g>`
        },
        {
            type: TEXT_ANNOTATION,
            label: "Text Annotation",
            group: "Artifacts",
            description: "Descriptive note attached to DRD elements",
            ...shapeSpec(TEXT_ANNOTATION),
            template: `<g class="vjs-dmn-shape-annotation">
                <rect x="0" y="0" width="{{width}}" height="{{height}}" rx="3" fill="{{fill || 'rgba(248,250,252,0.85)'}}" stroke="none" data-vjs-perimeter="true"/>
                <path d="M 16 1 L 1 1 L 1 {{height - 1}} L 16 {{height - 1}}" fill="none" stroke="{{outline || '#64748b'}}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </g>`
        },
        {
            type: GROUP,
            label: "Group",
            group: "Artifacts",
            description: "Visual dash-dot grouping artifact (DMN 1.3+)",
            labelPosition: "top",
            ...shapeSpec(GROUP),
            template: `<g class="vjs-dmn-shape-group" pointer-events="none">
                <rect x="0" y="0" width="{{width}}" height="{{height}}" rx="12" ry="12" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="10 6 2 6" pointer-events="none" data-vjs-perimeter="true"/>
                <rect x="0" y="0" width="{{width}}" height="{{height}}" rx="12" ry="12" stroke-width="14" stroke="transparent" fill="none" pointer-events="stroke"/>
            </g>`
        }
    ]
};
