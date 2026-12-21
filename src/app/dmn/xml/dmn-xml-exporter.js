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
    INFORMATION_REQUIREMENT,
    KNOWLEDGE_REQUIREMENT,
    AUTHORITY_REQUIREMENT,
    ASSOCIATION,
    DEFAULT_DMN_NAME,
    DEFAULT_DMN_NAMESPACE,
    toCamelCase,
    resolveTableInput
} from "../definitions.js";

/**
 * Pure OMG DMN 1.3 XML + DMNDI exporter operating on VisuallyJS model JSON.
 * Designed for future extraction into `@visuallyjs/browser-ui-export` or `@visuallyjs/dmn`.
 */

function escapeXml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function sanitizeId(id, prefix = "id_") {
    const clean = String(id || "").replace(/[^a-zA-Z0-9_.-]/g, "_");
    return /^[a-zA-Z_]/.test(clean) ? clean : `${prefix}${clean}`;
}

function mapHitPolicyToXml(hitPolicy = "UNIQUE") {
    switch (hitPolicy) {
        case "COLLECT_SUM": return { hitPolicy: "COLLECT", aggregation: "SUM" };
        case "COLLECT_MIN": return { hitPolicy: "COLLECT", aggregation: "MIN" };
        case "COLLECT_MAX": return { hitPolicy: "COLLECT", aggregation: "MAX" };
        case "COLLECT_COUNT": return { hitPolicy: "COLLECT", aggregation: "COUNT" };
        default: return { hitPolicy, aggregation: null };
    }
}

export function exportDmnXml(graphJson, options = {}) {
    const nodes = graphJson?.nodes || [];
    const groups = graphJson?.groups || [];
    const edges = graphJson?.edges || [];
    const definitionsId = sanitizeId(options.id || `Definitions_${Date.now()}`);
    const definitionsName = options.name || DEFAULT_DMN_NAME;
    const definitionsNamespace = options.namespace || DEFAULT_DMN_NAMESPACE;

    const nodeById = new Map([...nodes, ...groups].map((n) => [n.id, n]));
    const groupById = new Map(groups.map((g) => [g.id, g]));
    const absPos = (item) => {
        const parent = item?.group ? groupById.get(item.group) : null;
        return {
            x: (parent?.x ?? 0) + (item?.x ?? 0),
            y: (parent?.y ?? 0) + (item?.y ?? 0)
        };
    };
    const xmlIdFor = (id) => sanitizeId(id, "El_");

    // Assign stable IDs to requirement elements so DMNDI edges can reference them
    const edgeMeta = edges.map((edge, idx) => {
        const type = edge.data?.type || edge.type || INFORMATION_REQUIREMENT;
        const reqId = sanitizeId(edge.data?.id || `${type}_${idx + 1}`, "Req_");
        return { edge, type, reqId };
    });

    const lines = [];
    lines.push(`<?xml version="1.0" encoding="UTF-8"?>`);
    lines.push(
        `<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/" ` +
        `xmlns:dmndi="https://www.omg.org/spec/DMN/20191111/DMNDI/" ` +
        `xmlns:dc="http://www.omg.org/spec/DMN/20180521/DC/" ` +
        `xmlns:di="http://www.omg.org/spec/DMN/20180521/DI/" ` +
        `id="${escapeXml(definitionsId)}" ` +
        `name="${escapeXml(definitionsName)}" ` +
        `namespace="${escapeXml(definitionsNamespace)}">`
    );

    // 1. Decisions
    for (const node of nodes.filter((n) => n.type === DECISION)) {
        const id = xmlIdFor(node.id);
        lines.push(`  <decision id="${escapeXml(id)}" name="${escapeXml(node.label || "Decision")}">`);

        const varName = node.variableName || toCamelCase(node.label || id);
        const varType = node.literalExpression?.typeRef || node.decisionTable?.outputs?.[0]?.typeRef || "string";
        lines.push(`    <variable id="${escapeXml(id)}_var" name="${escapeXml(varName)}" typeRef="${escapeXml(varType)}" />`);

        // Incoming requirements for this decision
        for (const { edge, type, reqId } of edgeMeta) {
            if (edge.target !== node.id) continue;
            const srcNode = nodeById.get(edge.source);
            if (!srcNode) continue;
            const srcHref = `#${xmlIdFor(srcNode.id)}`;

            if (type === INFORMATION_REQUIREMENT) {
                lines.push(`    <informationRequirement id="${escapeXml(reqId)}">`);
                if (srcNode.type === INPUT_DATA) {
                    lines.push(`      <requiredInput href="${escapeXml(srcHref)}" />`);
                } else {
                    lines.push(`      <requiredDecision href="${escapeXml(srcHref)}" />`);
                }
                lines.push(`    </informationRequirement>`);
            } else if (type === KNOWLEDGE_REQUIREMENT) {
                lines.push(`    <knowledgeRequirement id="${escapeXml(reqId)}">`);
                lines.push(`      <requiredKnowledge href="${escapeXml(srcHref)}" />`);
                lines.push(`    </knowledgeRequirement>`);
            } else if (type === AUTHORITY_REQUIREMENT) {
                lines.push(`    <authorityRequirement id="${escapeXml(reqId)}">`);
                lines.push(`      <requiredAuthority href="${escapeXml(srcHref)}" />`);
                lines.push(`    </authorityRequirement>`);
            }
        }

        // Decision Logic: Decision Table or Literal Expression
        if (node.logicType === LOGIC_DECISION_TABLE && node.decisionTable) {
            const dt = node.decisionTable;
            const { hitPolicy, aggregation } = mapHitPolicyToXml(dt.hitPolicy);
            const aggAttr = aggregation ? ` aggregation="${escapeXml(aggregation)}"` : "";
            lines.push(`    <decisionTable id="${escapeXml(id)}_table" hitPolicy="${escapeXml(hitPolicy)}"${aggAttr}>`);

            for (const inp of dt.inputs || []) {
                const inpId = sanitizeId(inp.id, "Input_");
                const resolved = resolveTableInput(inp, nodeById);
                lines.push(`      <input id="${escapeXml(inpId)}" label="${escapeXml(resolved.label)}">`);
                lines.push(`        <inputExpression id="${escapeXml(inpId)}_expr" typeRef="${escapeXml(resolved.typeRef)}">`);
                lines.push(`          <text>${escapeXml(resolved.expression)}</text>`);
                lines.push(`        </inputExpression>`);
                lines.push(`      </input>`);
            }

            for (const out of dt.outputs || []) {
                const outId = sanitizeId(out.id, "Output_");
                lines.push(
                    `      <output id="${escapeXml(outId)}" ` +
                    `label="${escapeXml(out.label || "")}" ` +
                    `name="${escapeXml(out.name || toCamelCase(out.label || "output"))}" ` +
                    `typeRef="${escapeXml(out.typeRef || "string")}" />`
                );
            }

            for (const rule of dt.rules || []) {
                const ruleId = sanitizeId(rule.id, "Rule_");
                lines.push(`      <rule id="${escapeXml(ruleId)}">`);
                if (rule.annotation) {
                    lines.push(`        <description>${escapeXml(rule.annotation)}</description>`);
                }
                (dt.inputs || []).forEach((_, idx) => {
                    const entryText = rule.inputEntries?.[idx] ?? "-";
                    lines.push(`        <inputEntry id="${escapeXml(ruleId)}_in_${idx + 1}">`);
                    lines.push(`          <text>${escapeXml(entryText)}</text>`);
                    lines.push(`        </inputEntry>`);
                });
                (dt.outputs || []).forEach((_, idx) => {
                    const entryText = rule.outputEntries?.[idx] ?? "";
                    lines.push(`        <outputEntry id="${escapeXml(ruleId)}_out_${idx + 1}">`);
                    lines.push(`          <text>${escapeXml(entryText)}</text>`);
                    lines.push(`        </outputEntry>`);
                });
                lines.push(`      </rule>`);
            }

            lines.push(`    </decisionTable>`);
        } else if (node.logicType === LOGIC_LITERAL_EXPRESSION && node.literalExpression) {
            const le = node.literalExpression;
            lines.push(`    <literalExpression id="${escapeXml(id)}_expr" typeRef="${escapeXml(le.typeRef || "string")}">`);
            lines.push(`      <text>${escapeXml(le.text || "")}</text>`);
            lines.push(`    </literalExpression>`);
        }

        lines.push(`  </decision>`);
    }

    // 2. Input Data
    for (const node of nodes.filter((n) => n.type === INPUT_DATA)) {
        const id = xmlIdFor(node.id);
        const varName = node.variableName || toCamelCase(node.label || id);
        lines.push(`  <inputData id="${escapeXml(id)}" name="${escapeXml(node.label || "Input Data")}">`);
        lines.push(`    <variable id="${escapeXml(id)}_var" name="${escapeXml(varName)}" typeRef="${escapeXml(node.dataType || "string")}" />`);
        lines.push(`  </inputData>`);
    }

    // 3. Business Knowledge Models
    for (const node of nodes.filter((n) => n.type === BKM)) {
        const id = xmlIdFor(node.id);
        lines.push(`  <businessKnowledgeModel id="${escapeXml(id)}" name="${escapeXml(node.label || "Business Knowledge")}">`);
        for (const { edge, type, reqId } of edgeMeta) {
            if (edge.target !== node.id) continue;
            const srcNode = nodeById.get(edge.source);
            if (!srcNode) continue;
            const srcHref = `#${xmlIdFor(srcNode.id)}`;
            if (type === KNOWLEDGE_REQUIREMENT) {
                lines.push(`    <knowledgeRequirement id="${escapeXml(reqId)}">`);
                lines.push(`      <requiredKnowledge href="${escapeXml(srcHref)}" />`);
                lines.push(`    </knowledgeRequirement>`);
            } else if (type === AUTHORITY_REQUIREMENT) {
                lines.push(`    <authorityRequirement id="${escapeXml(reqId)}">`);
                lines.push(`      <requiredAuthority href="${escapeXml(srcHref)}" />`);
                lines.push(`    </authorityRequirement>`);
            }
        }
        if (node.expression) {
            lines.push(`    <encapsulatedLogic id="${escapeXml(id)}_logic">`);
            lines.push(`      <literalExpression id="${escapeXml(id)}_expr">`);
            lines.push(`        <text>${escapeXml(node.expression)}</text>`);
            lines.push(`      </literalExpression>`);
            lines.push(`    </encapsulatedLogic>`);
        }
        lines.push(`  </businessKnowledgeModel>`);
    }

    // 4. Knowledge Sources
    for (const node of nodes.filter((n) => n.type === KNOWLEDGE_SOURCE)) {
        const id = xmlIdFor(node.id);
        lines.push(`  <knowledgeSource id="${escapeXml(id)}" name="${escapeXml(node.label || "Knowledge Source")}">`);
        if (node.authorityType) {
            lines.push(`    <type>${escapeXml(node.authorityType)}</type>`);
        }
        for (const { edge, type, reqId } of edgeMeta) {
            if (edge.target !== node.id || type !== AUTHORITY_REQUIREMENT) continue;
            const srcNode = nodeById.get(edge.source);
            if (!srcNode) continue;
            const srcHref = `#${xmlIdFor(srcNode.id)}`;
            lines.push(`    <authorityRequirement id="${escapeXml(reqId)}">`);
            if (srcNode.type === INPUT_DATA) {
                lines.push(`      <requiredInput href="${escapeXml(srcHref)}" />`);
            } else if (srcNode.type === DECISION) {
                lines.push(`      <requiredDecision href="${escapeXml(srcHref)}" />`);
            } else {
                lines.push(`      <requiredAuthority href="${escapeXml(srcHref)}" />`);
            }
            lines.push(`    </authorityRequirement>`);
        }
        lines.push(`  </knowledgeSource>`);
    }

    // 5. Decision Services (DMN 1.3)
    for (const grp of groups.filter((g) => g.type === DECISION_SERVICE)) {
        const id = xmlIdFor(grp.id);
        const dividerY = (grp.height ?? 260) * (grp.dividerRatio ?? 0.5);
        const memberDecisions = nodes.filter((n) => n.group === grp.id && n.type === DECISION);
        const outputDecisions = memberDecisions.filter((n) => (n.y ?? 0) + (n.height ?? 80) / 2 <= dividerY);
        const encapsulatedDecisions = memberDecisions.filter((n) => (n.y ?? 0) + (n.height ?? 80) / 2 > dividerY);

        lines.push(`  <decisionService id="${escapeXml(id)}" name="${escapeXml(grp.label || "Decision Service")}">`);
        for (const dec of outputDecisions) {
            lines.push(`    <outputDecision href="#${escapeXml(xmlIdFor(dec.id))}" />`);
        }
        for (const dec of encapsulatedDecisions) {
            lines.push(`    <encapsulatedDecision href="#${escapeXml(xmlIdFor(dec.id))}" />`);
        }
        lines.push(`  </decisionService>`);
    }

    // 6. Groups (DMN 1.3 Artifacts — non-structural nodes)
    for (const node of nodes.filter((n) => n.type === GROUP)) {
        const id = xmlIdFor(node.id);
        lines.push(`  <group id="${escapeXml(id)}" name="${escapeXml(node.label || "Group")}" />`);
    }

    // 7. Text Annotations & Associations
    for (const node of nodes.filter((n) => n.type === TEXT_ANNOTATION)) {
        const id = xmlIdFor(node.id);
        lines.push(`  <textAnnotation id="${escapeXml(id)}">`);
        lines.push(`    <text>${escapeXml(node.label || "")}</text>`);
        lines.push(`  </textAnnotation>`);
    }

    for (const { edge, type, reqId } of edgeMeta) {
        if (type !== ASSOCIATION) continue;
        lines.push(`  <association id="${escapeXml(reqId)}">`);
        lines.push(`    <sourceRef href="#${escapeXml(xmlIdFor(edge.source))}" />`);
        lines.push(`    <targetRef href="#${escapeXml(xmlIdFor(edge.target))}" />`);
        lines.push(`  </association>`);
    }

    // 8. DMNDI Diagram Interchange (layout coordinates)
    lines.push(`  <dmndi:DMNDI>`);
    lines.push(`    <dmndi:DMNDiagram id="${escapeXml(definitionsId)}_diagram">`);

    for (const grp of groups) {
        const id = xmlIdFor(grp.id);
        const x = Math.round(grp.x ?? 0);
        const y = Math.round(grp.y ?? 0);
        const w = Math.round(grp.width ?? 280);
        const h = Math.round(grp.height ?? 200);
        lines.push(`      <dmndi:DMNShape id="DMNShape_${escapeXml(id)}" dmnElementRef="${escapeXml(id)}">`);
        lines.push(`        <dc:Bounds x="${x}" y="${y}" width="${w}" height="${h}" />`);
        if (grp.type === DECISION_SERVICE) {
            const divY = Math.round(y + h * (grp.dividerRatio ?? 0.5));
            lines.push(`        <dmndi:DMNDecisionServiceDividerLine>`);
            lines.push(`          <di:waypoint x="${x}" y="${divY}" />`);
            lines.push(`          <di:waypoint x="${x + w}" y="${divY}" />`);
            lines.push(`        </dmndi:DMNDecisionServiceDividerLine>`);
        }
        lines.push(`      </dmndi:DMNShape>`);
    }

    for (const node of nodes) {
        const id = xmlIdFor(node.id);
        const pos = absPos(node);
        const x = Math.round(pos.x);
        const y = Math.round(pos.y);
        const w = Math.round(node.width ?? 160);
        const h = Math.round(node.height ?? 72);
        lines.push(`      <dmndi:DMNShape id="DMNShape_${escapeXml(id)}" dmnElementRef="${escapeXml(id)}">`);
        lines.push(`        <dc:Bounds x="${x}" y="${y}" width="${w}" height="${h}" />`);
        lines.push(`      </dmndi:DMNShape>`);
    }

    for (const { edge, reqId } of edgeMeta) {
        const src = nodeById.get(edge.source);
        const tgt = nodeById.get(edge.target);
        if (!src || !tgt) continue;
        const srcPos = absPos(src);
        const tgtPos = absPos(tgt);
        const sx = Math.round(srcPos.x + (src.width ?? 160) / 2);
        const sy = Math.round(srcPos.y + (src.height ?? 72) / 2);
        const tx = Math.round(tgtPos.x + (tgt.width ?? 160) / 2);
        const ty = Math.round(tgtPos.y + (tgt.height ?? 72) / 2);
        lines.push(`      <dmndi:DMNEdge id="DMNEdge_${escapeXml(reqId)}" dmnElementRef="${escapeXml(reqId)}">`);
        lines.push(`        <di:waypoint x="${sx}" y="${sy}" />`);
        lines.push(`        <di:waypoint x="${tx}" y="${ty}" />`);
        lines.push(`      </dmndi:DMNEdge>`);
    }

    lines.push(`    </dmndi:DMNDiagram>`);
    lines.push(`  </dmndi:DMNDI>`);
    lines.push(`</definitions>`);

    return lines.join("\n");
}
