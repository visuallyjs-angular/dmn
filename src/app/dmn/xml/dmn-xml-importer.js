import {
    DECISION,
    INPUT_DATA,
    BKM,
    KNOWLEDGE_SOURCE,
    DECISION_SERVICE,
    TEXT_ANNOTATION,
    GROUP,
    LOGIC_DECISION_TABLE,
    LOGIC_LITERAL_EXPRESSION,
    LOGIC_NONE,
    INFORMATION_REQUIREMENT,
    KNOWLEDGE_REQUIREMENT,
    AUTHORITY_REQUIREMENT,
    ASSOCIATION,
    DEFAULT_DMN_NAME,
    DMN_ELEMENT_DEFAULTS,
    toCamelCase
} from "../definitions.js";

/**
 * Pure OMG DMN 1.3 XML + DMNDI importer producing VisuallyJS model JSON.
 * Supports files exported by this app as well as standard DMN 1.3 files from `dmn-js` / Camunda.
 */

function byLocalName(parent, localName) {
    return Array.from(parent.getElementsByTagName("*")).filter((el) => el.localName === localName);
}

function directChildrenByLocalName(parent, localName) {
    return Array.from(parent.children || []).filter((el) => el.localName === localName);
}

function textOfChild(parent, localName) {
    const child = directChildrenByLocalName(parent, localName)[0];
    return child ? (child.textContent || "").trim() : "";
}

function stripHref(href = "") {
    return href.replace(/^#/, "");
}

function mapXmlHitPolicy(hitPolicy = "UNIQUE", aggregation = "") {
    if (hitPolicy === "COLLECT" && aggregation) {
        if (aggregation === "SUM") return "COLLECT_SUM";
        if (aggregation === "MIN") return "COLLECT_MIN";
        if (aggregation === "MAX") return "COLLECT_MAX";
        if (aggregation === "COUNT") return "COLLECT_COUNT";
    }
    return hitPolicy || "UNIQUE";
}

export function parseDmnXml(xmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, "application/xml");
    const parseError = doc.querySelector("parsererror");
    if (parseError) {
        throw new Error("Invalid DMN XML document");
    }

    const definitionsEl = doc.documentElement;
    const name = definitionsEl?.getAttribute("name") || DEFAULT_DMN_NAME;
    const definitionsId = definitionsEl?.getAttribute("id") || undefined;

    // 1. Read DMNDI Bounds (and Decision Service divider lines) by element id
    const boundsByRef = new Map();
    const dividerYByRef = new Map();
    for (const shapeEl of byLocalName(doc, "DMNShape")) {
        const ref = shapeEl.getAttribute("dmnElementRef");
        const boundsEl = directChildrenByLocalName(shapeEl, "Bounds")[0];
        if (ref && boundsEl) {
            boundsByRef.set(ref, {
                x: Number(boundsEl.getAttribute("x")) || 0,
                y: Number(boundsEl.getAttribute("y")) || 0,
                width: Number(boundsEl.getAttribute("width")) || 160,
                height: Number(boundsEl.getAttribute("height")) || 72
            });
            const dividerEl = directChildrenByLocalName(shapeEl, "DMNDecisionServiceDividerLine")[0];
            const wpEl = dividerEl ? directChildrenByLocalName(dividerEl, "waypoint")[0] : null;
            if (wpEl) {
                dividerYByRef.set(ref, Number(wpEl.getAttribute("y")));
            }
        }
    }

    const nodes = [];
    const groups = [];
    const edges = [];
    let fallbackIndex = 0;

    const getBounds = (id, defaultW, defaultH) => {
        if (boundsByRef.has(id)) return boundsByRef.get(id);
        const col = fallbackIndex % 3;
        const row = Math.floor(fallbackIndex / 3);
        fallbackIndex++;
        return {
            x: 80 + col * 240,
            y: 80 + row * 140,
            width: defaultW,
            height: defaultH
        };
    };

    // 2. Parse Decisions
    for (const el of byLocalName(doc, "decision")) {
        const id = el.getAttribute("id") || `decision_${nodes.length + 1}`;
        const label = el.getAttribute("name") || "Decision";
        const bounds = getBounds(id, 180, 80);
        const varEl = directChildrenByLocalName(el, "variable")[0];

        let logicType = LOGIC_NONE;
        let decisionTable = null;
        let literalExpression = null;

        const dtEl = directChildrenByLocalName(el, "decisionTable")[0];
        const leEl = directChildrenByLocalName(el, "literalExpression")[0];

        if (dtEl) {
            logicType = LOGIC_DECISION_TABLE;
            const inputs = directChildrenByLocalName(dtEl, "input").map((inpEl, idx) => {
                const exprEl = directChildrenByLocalName(inpEl, "inputExpression")[0];
                const expression = exprEl ? textOfChild(exprEl, "text") : "";
                return {
                    id: inpEl.getAttribute("id") || `${id}_in_${idx + 1}`,
                    label: inpEl.getAttribute("label") || expression || `Input ${idx + 1}`,
                    expression: expression || toCamelCase(inpEl.getAttribute("label") || `input${idx + 1}`),
                    typeRef: exprEl?.getAttribute("typeRef") || "string"
                };
            });

            const outputs = directChildrenByLocalName(dtEl, "output").map((outEl, idx) => ({
                id: outEl.getAttribute("id") || `${id}_out_${idx + 1}`,
                label: outEl.getAttribute("label") || outEl.getAttribute("name") || `Output ${idx + 1}`,
                name: outEl.getAttribute("name") || toCamelCase(outEl.getAttribute("label") || `output${idx + 1}`),
                typeRef: outEl.getAttribute("typeRef") || "string"
            }));

            const rules = directChildrenByLocalName(dtEl, "rule").map((ruleEl, idx) => ({
                id: ruleEl.getAttribute("id") || `${id}_rule_${idx + 1}`,
                inputEntries: directChildrenByLocalName(ruleEl, "inputEntry").map((ie) => textOfChild(ie, "text") || "-"),
                outputEntries: directChildrenByLocalName(ruleEl, "outputEntry").map((oe) => textOfChild(oe, "text") || ""),
                annotation: textOfChild(ruleEl, "description")
            }));

            decisionTable = {
                hitPolicy: mapXmlHitPolicy(dtEl.getAttribute("hitPolicy"), dtEl.getAttribute("aggregation")),
                inputs,
                outputs,
                rules
            };
        } else if (leEl) {
            logicType = LOGIC_LITERAL_EXPRESSION;
            literalExpression = {
                variableName: varEl?.getAttribute("name") || toCamelCase(label),
                typeRef: leEl.getAttribute("typeRef") || varEl?.getAttribute("typeRef") || "string",
                text: textOfChild(leEl, "text")
            };
        }

        const decDefaults = DMN_ELEMENT_DEFAULTS[DECISION];
        nodes.push({
            id,
            type: DECISION,
            label,
            variableName: varEl?.getAttribute("name") || toCamelCase(label),
            logicType,
            decisionTable,
            literalExpression,
            fill: decDefaults.fill,
            outline: decDefaults.outline,
            color: decDefaults.color,
            ...bounds
        });

        // Requirements pointing into this Decision
        for (const reqEl of directChildrenByLocalName(el, "informationRequirement")) {
            const refEl = directChildrenByLocalName(reqEl, "requiredInput")[0] ||
                directChildrenByLocalName(reqEl, "requiredDecision")[0];
            if (refEl) {
                edges.push({
                    source: stripHref(refEl.getAttribute("href")),
                    target: id,
                    data: { id: reqEl.getAttribute("id"), type: INFORMATION_REQUIREMENT }
                });
            }
        }
        for (const reqEl of directChildrenByLocalName(el, "knowledgeRequirement")) {
            const refEl = directChildrenByLocalName(reqEl, "requiredKnowledge")[0];
            if (refEl) {
                edges.push({
                    source: stripHref(refEl.getAttribute("href")),
                    target: id,
                    data: { id: reqEl.getAttribute("id"), type: KNOWLEDGE_REQUIREMENT }
                });
            }
        }
        for (const reqEl of directChildrenByLocalName(el, "authorityRequirement")) {
            const refEl = directChildrenByLocalName(reqEl, "requiredAuthority")[0];
            if (refEl) {
                edges.push({
                    source: stripHref(refEl.getAttribute("href")),
                    target: id,
                    data: { id: reqEl.getAttribute("id"), type: AUTHORITY_REQUIREMENT }
                });
            }
        }
    }

    // 3. Parse Input Data
    for (const el of byLocalName(doc, "inputData")) {
        const id = el.getAttribute("id") || `input_${nodes.length + 1}`;
        const label = el.getAttribute("name") || "Input Data";
        const varEl = directChildrenByLocalName(el, "variable")[0];
        const inpDefaults = DMN_ELEMENT_DEFAULTS[INPUT_DATA];
        nodes.push({
            id,
            type: INPUT_DATA,
            label,
            variableName: varEl?.getAttribute("name") || toCamelCase(label),
            dataType: varEl?.getAttribute("typeRef") || "string",
            testValue: "",
            fill: inpDefaults.fill,
            outline: inpDefaults.outline,
            color: inpDefaults.color,
            ...getBounds(id, inpDefaults.width, inpDefaults.height)
        });
    }

    // 4. Parse Business Knowledge Models
    for (const el of byLocalName(doc, "businessKnowledgeModel")) {
        const id = el.getAttribute("id") || `bkm_${nodes.length + 1}`;
        const label = el.getAttribute("name") || "Business Knowledge";
        const logicEl = directChildrenByLocalName(el, "encapsulatedLogic")[0];
        const leEl = logicEl ? directChildrenByLocalName(logicEl, "literalExpression")[0] : null;
        const bkmDefaults = DMN_ELEMENT_DEFAULTS[BKM];
        nodes.push({
            id,
            type: BKM,
            label,
            expression: leEl ? textOfChild(leEl, "text") : "",
            fill: bkmDefaults.fill,
            outline: bkmDefaults.outline,
            color: bkmDefaults.color,
            ...getBounds(id, bkmDefaults.width, bkmDefaults.height)
        });

        for (const reqEl of directChildrenByLocalName(el, "knowledgeRequirement")) {
            const refEl = directChildrenByLocalName(reqEl, "requiredKnowledge")[0];
            if (refEl) {
                edges.push({
                    source: stripHref(refEl.getAttribute("href")),
                    target: id,
                    data: { id: reqEl.getAttribute("id"), type: KNOWLEDGE_REQUIREMENT }
                });
            }
        }
        for (const reqEl of directChildrenByLocalName(el, "authorityRequirement")) {
            const refEl = directChildrenByLocalName(reqEl, "requiredAuthority")[0];
            if (refEl) {
                edges.push({
                    source: stripHref(refEl.getAttribute("href")),
                    target: id,
                    data: { id: reqEl.getAttribute("id"), type: AUTHORITY_REQUIREMENT }
                });
            }
        }
    }

    // 5. Parse Knowledge Sources
    for (const el of byLocalName(doc, "knowledgeSource")) {
        const id = el.getAttribute("id") || `ks_${nodes.length + 1}`;
        const label = el.getAttribute("name") || "Knowledge Source";
        const ksDefaults = DMN_ELEMENT_DEFAULTS[KNOWLEDGE_SOURCE];
        nodes.push({
            id,
            type: KNOWLEDGE_SOURCE,
            label,
            authorityType: textOfChild(el, "type") || ksDefaults.authorityType,
            fill: ksDefaults.fill,
            outline: ksDefaults.outline,
            color: ksDefaults.color,
            ...getBounds(id, ksDefaults.width, ksDefaults.height)
        });

        for (const reqEl of directChildrenByLocalName(el, "authorityRequirement")) {
            const refEl = directChildrenByLocalName(reqEl, "requiredInput")[0] ||
                directChildrenByLocalName(reqEl, "requiredDecision")[0] ||
                directChildrenByLocalName(reqEl, "requiredAuthority")[0];
            if (refEl) {
                edges.push({
                    source: stripHref(refEl.getAttribute("href")),
                    target: id,
                    data: { id: reqEl.getAttribute("id"), type: AUTHORITY_REQUIREMENT }
                });
            }
        }
    }

    // 6. Parse Decision Services & Groups (DMN 1.3)
    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    for (const el of byLocalName(doc, "decisionService")) {
        const id = el.getAttribute("id") || `ds_${groups.length + 1}`;
        const label = el.getAttribute("name") || "Decision Service";
        const dsDefaults = DMN_ELEMENT_DEFAULTS[DECISION_SERVICE];
        const bounds = getBounds(id, dsDefaults.width, dsDefaults.height);
        const absDivY = dividerYByRef.get(id);
        const dividerRatio = absDivY != null && bounds.height > 0
            ? Math.min(0.85, Math.max(0.15, (absDivY - bounds.y) / bounds.height))
            : dsDefaults.dividerRatio;

        groups.push({
            id,
            type: DECISION_SERVICE,
            label,
            dividerRatio,
            fill: dsDefaults.fill,
            outline: dsDefaults.outline,
            color: dsDefaults.color,
            ...bounds
        });

        const memberRefs = [
            ...directChildrenByLocalName(el, "outputDecision"),
            ...directChildrenByLocalName(el, "encapsulatedDecision")
        ];
        for (const refEl of memberRefs) {
            const decId = stripHref(refEl.getAttribute("href"));
            const dec = nodeById.get(decId);
            if (dec) {
                dec.group = id;
                dec.x = Math.max(12, (dec.x ?? 0) - bounds.x);
                dec.y = Math.max(24, (dec.y ?? 0) - bounds.y);
            }
        }
    }

    for (const el of byLocalName(doc, "group")) {
        const id = el.getAttribute("id") || `group_${nodes.length + 1}`;
        const label = el.getAttribute("name") || "Group";
        const grpDefaults = DMN_ELEMENT_DEFAULTS[GROUP];
        nodes.push({
            id,
            type: GROUP,
            label,
            fill: grpDefaults.fill,
            outline: grpDefaults.outline,
            color: grpDefaults.color,
            ...getBounds(id, grpDefaults.width, grpDefaults.height)
        });
    }

    // 7. Parse Text Annotations & Associations
    for (const el of byLocalName(doc, "textAnnotation")) {
        const id = el.getAttribute("id") || `ann_${nodes.length + 1}`;
        const annDefaults = DMN_ELEMENT_DEFAULTS[TEXT_ANNOTATION];
        nodes.push({
            id,
            type: TEXT_ANNOTATION,
            label: textOfChild(el, "text") || "Annotation",
            fill: annDefaults.fill,
            outline: annDefaults.outline,
            color: annDefaults.color,
            ...getBounds(id, annDefaults.width, annDefaults.height)
        });
    }

    for (const assocEl of byLocalName(doc, "association")) {
        const srcEl = directChildrenByLocalName(assocEl, "sourceRef")[0];
        const tgtEl = directChildrenByLocalName(assocEl, "targetRef")[0];
        if (srcEl && tgtEl) {
            edges.push({
                source: stripHref(srcEl.getAttribute("href")),
                target: stripHref(tgtEl.getAttribute("href")),
                data: { id: assocEl.getAttribute("id"), type: ASSOCIATION }
            });
        }
    }

    // 8. Reconstruct sourceNodeId bindings on Decision Table inputs from incoming Information Requirements
    const incomingByTarget = new Map();
    for (const edge of edges) {
        if (edge.data?.type !== INFORMATION_REQUIREMENT) continue;
        const src = nodeById.get(edge.source);
        if (!src) continue;
        if (!incomingByTarget.has(edge.target)) incomingByTarget.set(edge.target, []);
        incomingByTarget.get(edge.target).push(src);
    }
    for (const node of nodes) {
        if (node.type !== DECISION || !node.decisionTable?.inputs) continue;
        const incomingSources = incomingByTarget.get(node.id) || [];
        const usedIds = new Set();
        for (const inp of node.decisionTable.inputs) {
            const match = incomingSources.find((src) => {
                if (usedIds.has(src.id)) return false;
                const srcVar =
                    src.variableName ||
                    src.literalExpression?.variableName ||
                    src.decisionTable?.outputs?.[0]?.name ||
                    toCamelCase(src.label);
                return (
                    (inp.expression && srcVar && inp.expression === srcVar) ||
                    (inp.label && src.label && inp.label === src.label)
                );
            });
            if (match) {
                inp.sourceNodeId = match.id;
                usedIds.add(match.id);
            }
        }
    }

    return { id: definitionsId, name, nodes, groups, edges };
}
