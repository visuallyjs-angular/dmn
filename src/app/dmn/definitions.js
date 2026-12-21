/**
 * Core DMN 1.3 constants, types, hit policies, and connection rules.
 */

// --- DRD Node & Container Types ---
export const DECISION = "decision";
export const INPUT_DATA = "inputData";
export const BKM = "bkm";
export const KNOWLEDGE_SOURCE = "knowledgeSource";
export const DECISION_SERVICE = "decisionService";
export const TEXT_ANNOTATION = "textAnnotation";
export const GROUP = "group";

export const DEFAULT_DMN_NAME = "Decision Requirements Diagram";
export const DEFAULT_DMN_NAMESPACE = "http://visuallyjs.com/schema/dmn/1.3";

/**
 * Single source of truth for default DMN 1.3 element geometry and styling,
 * shared by the shape palette, context pad, and DMN XML importer.
 */
export const DMN_ELEMENT_DEFAULTS = {
    [DECISION]: {
        width: 180,
        height: 80,
        label: "New Decision",
        logicType: "decisionTable",
        fill: "#ffffff",
        outline: "#4f46e5",
        color: "#0f172a"
    },
    [INPUT_DATA]: {
        width: 160,
        height: 54,
        label: "Input Data",
        dataType: "string",
        testValue: "",
        fill: "#ecfdf5",
        outline: "#059669",
        color: "#064e3b"
    },
    [BKM]: {
        width: 170,
        height: 64,
        label: "Business Knowledge",
        expression: "",
        fill: "#f5f3ff",
        outline: "#7c3aed",
        color: "#2e1065"
    },
    [KNOWLEDGE_SOURCE]: {
        width: 160,
        height: 72,
        label: "Knowledge Source",
        authorityType: "Policy",
        fill: "#fffbeb",
        outline: "#d97706",
        color: "#78350f"
    },
    [DECISION_SERVICE]: {
        width: 320,
        height: 260,
        label: "Decision Service",
        dividerRatio: 0.5,
        fill: "rgba(241, 245, 249, 0.55)",
        outline: "#0f766e",
        color: "#0f172a"
    },
    [TEXT_ANNOTATION]: {
        width: 170,
        height: 64,
        label: "Add annotation...",
        fill: "rgba(248, 250, 252, 0.85)",
        outline: "#64748b",
        color: "#334155"
    },
    [GROUP]: {
        width: 260,
        height: 180,
        label: "Group",
        fill: "rgba(248, 250, 252, 0.35)",
        outline: "#64748b",
        color: "#334155"
    }
};

export const DMN_NODE_TYPES = [
    DECISION,
    INPUT_DATA,
    BKM,
    KNOWLEDGE_SOURCE,
    DECISION_SERVICE,
    TEXT_ANNOTATION,
    GROUP
];

// --- Decision Logic Types ---
export const LOGIC_DECISION_TABLE = "decisionTable";
export const LOGIC_LITERAL_EXPRESSION = "literalExpression";
export const LOGIC_NONE = "none";

export const LOGIC_TYPES = [
    { id: LOGIC_DECISION_TABLE, label: "Decision Table" },
    { id: LOGIC_LITERAL_EXPRESSION, label: "Literal Expression" },
    { id: LOGIC_NONE, label: "None (Placeholder)" }
];

// --- DMN Hit Policies ---
export const HIT_POLICIES = [
    { code: "U", name: "UNIQUE", label: "Unique (U)", description: "No overlap is possible; all rules are disjoint. Only a single rule can match." },
    { code: "F", name: "FIRST", label: "First (F)", description: "Multiple rules can match; the first matching rule in row order wins." },
    { code: "P", name: "PRIORITY", label: "Priority (P)", description: "Multiple rules can match; the output with highest priority wins." },
    { code: "A", name: "ANY", label: "Any (A)", description: "Multiple rules may match only if they all produce the same output." },
    { code: "R", name: "RULE ORDER", label: "Rule Order (R)", description: "Returns all matching outputs in rule order." },
    { code: "C", name: "COLLECT", label: "Collect (C)", description: "Returns a list of all matching rule outputs." },
    { code: "C+", name: "COLLECT_SUM", label: "Collect Sum (C+)", aggregation: "SUM", description: "Sums all numeric outputs from matching rules." },
    { code: "C<", name: "COLLECT_MIN", label: "Collect Min (C<)", aggregation: "MIN", description: "Minimum numeric output among matching rules." },
    { code: "C>", name: "COLLECT_MAX", label: "Collect Max (C>)", aggregation: "MAX", description: "Maximum numeric output among matching rules." },
    { code: "C#", name: "COLLECT_COUNT", label: "Collect Count (C#)", aggregation: "COUNT", description: "Count of matching rules." }
];

// --- DMN Requirement / Association Edge Types ---
export const INFORMATION_REQUIREMENT = "informationRequirement";
export const KNOWLEDGE_REQUIREMENT = "knowledgeRequirement";
export const AUTHORITY_REQUIREMENT = "authorityRequirement";
export const ASSOCIATION = "association";

export const DMN_EDGE_TYPES = [
    INFORMATION_REQUIREMENT,
    KNOWLEDGE_REQUIREMENT,
    AUTHORITY_REQUIREMENT,
    ASSOCIATION
];

// --- Data Types for Inputs / Outputs ---
export const DMN_DATA_TYPES = [
    "string",
    "number",
    "boolean",
    "date"
];

/**
 * Resolves the legal OMG DMN 1.3 requirement/association edge type
 * between a source DRD element type and a target DRD element type.
 * Returns `null` if the connection is not valid in DMN 1.3.
 *
 * @param {string} sourceType
 * @param {string} targetType
 * @returns {string | null}
 */
export function resolveDmnEdgeType(sourceType, targetType) {
    if (!sourceType || !targetType) return null;

    // Text Annotation can associate with any non-annotation element (in either direction)
    if (sourceType === TEXT_ANNOTATION && targetType !== TEXT_ANNOTATION) {
        return ASSOCIATION;
    }
    if (targetType === TEXT_ANNOTATION && sourceType !== TEXT_ANNOTATION) {
        return ASSOCIATION;
    }

    // Information Requirement: InputData -> Decision, or Decision -> Decision
    if ((sourceType === INPUT_DATA || sourceType === DECISION) && targetType === DECISION) {
        return INFORMATION_REQUIREMENT;
    }

    // Knowledge Requirement: BKM or DecisionService -> Decision or BKM
    if (
        (sourceType === BKM || sourceType === DECISION_SERVICE) &&
        (targetType === DECISION || targetType === BKM)
    ) {
        return KNOWLEDGE_REQUIREMENT;
    }

    // Authority Requirement:
    //   KnowledgeSource -> Decision | BKM | KnowledgeSource | DecisionService
    //   InputData | Decision -> KnowledgeSource
    if (
        sourceType === KNOWLEDGE_SOURCE &&
        (targetType === DECISION || targetType === BKM || targetType === KNOWLEDGE_SOURCE || targetType === DECISION_SERVICE)
    ) {
        return AUTHORITY_REQUIREMENT;
    }
    if (
        (sourceType === INPUT_DATA || sourceType === DECISION) &&
        targetType === KNOWLEDGE_SOURCE
    ) {
        return AUTHORITY_REQUIREMENT;
    }

    return null;
}

/**
 * Default decision table blueprint when creating or switching a Decision to Decision Table logic.
 */
export function createDefaultDecisionTable(label = "Decision") {
    const varName = toCamelCase(label) || "result";
    return {
        hitPolicy: "UNIQUE",
        aggregation: null,
        inputs: [
            {
                id: `in_${Date.now()}_1`,
                isPlaceholder: true,
                label: "Input 1",
                expression: "input1",
                typeRef: "string"
            }
        ],
        outputs: [
            {
                id: `out_${Date.now()}_1`,
                label: label,
                name: varName,
                typeRef: "string"
            }
        ],
        rules: [
            {
                id: `rule_${Date.now()}_1`,
                inputEntries: ["-"],
                outputEntries: ['""'],
                annotation: ""
            }
        ]
    };
}

/**
 * Default literal expression blueprint when switching a Decision to Literal Expression logic.
 */
export function createDefaultLiteralExpression(label = "Decision") {
    return {
        variableName: toCamelCase(label) || "result",
        typeRef: "string",
        text: ""
    };
}

export function toCamelCase(str = "") {
    return str
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
        .replace(/^[A-Z]/, (c) => c.toLowerCase())
        .replace(/[^a-zA-Z0-9_]/g, "");
}

/**
 * Resolves the effective label, FEEL expression (variable name), and data type
 * for a Decision Table input column. When `inp.sourceNodeId` references an
 * upstream DRD node in `nodeById`, that node is the single source of truth.
 */
export function resolveTableInput(inp, nodeById) {
    const src = inp?.sourceNodeId && nodeById ? nodeById.get(inp.sourceNodeId) : null;
    if (!src) {
        return {
            label: inp?.label || "",
            expression: inp?.expression || toCamelCase(inp?.label || ""),
            typeRef: inp?.typeRef || "string",
            linked: false
        };
    }
    const data = src.data || src;
    const label = data.label || inp.label || src.id;
    const expression =
        data.variableName ||
        data.literalExpression?.variableName ||
        data.decisionTable?.outputs?.[0]?.name ||
        toCamelCase(label) ||
        inp.expression ||
        "";
    const typeRef =
        data.dataType ||
        data.literalExpression?.typeRef ||
        data.decisionTable?.outputs?.[0]?.typeRef ||
        inp.typeRef ||
        "string";
    return { label, expression, typeRef, linked: true };
}
