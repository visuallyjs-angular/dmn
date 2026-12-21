import {
    DotOverlay,
    OpenArrowOverlay,
    PlainArrowOverlay
} from "@visuallyjs/browser-ui";
import {
    INFORMATION_REQUIREMENT,
    KNOWLEDGE_REQUIREMENT,
    AUTHORITY_REQUIREMENT,
    ASSOCIATION
} from "./definitions.js";

/**
 * Returns VisuallyJS `EdgePropertyMappings` for all 4 OMG DMN 1.3 edge types:
 *  - Information Requirement: solid line + filled PlainArrowOverlay
 *  - Knowledge Requirement:   dashed line + OpenArrowOverlay (open V-chevron)
 *  - Authority Requirement:   dashed line + filled DotOverlay at target
 *  - Association:             dotted line, no marker
 */
export function getDMNRequirementTypes(arrowWidth = 12, arrowLength = 10, dotRadius = 5) {
    return [
        {
            property: "type",
            mappings: {
                [INFORMATION_REQUIREMENT]: {
                    stroke: "#334155",
                    strokeWidth: 1.75,
                    targetMarker: {
                        type: PlainArrowOverlay.type,
                        options: {
                            location: 1,
                            width: arrowWidth,
                            length: arrowLength
                        }
                    }
                },
                [KNOWLEDGE_REQUIREMENT]: {
                    stroke: "#6d28d9",
                    strokeWidth: 1.75,
                    dashArray: "6 4",
                    targetMarker: {
                        type: OpenArrowOverlay.type,
                        options: {
                            location: 1,
                            width: arrowWidth,
                            length: arrowLength
                        }
                    }
                },
                [AUTHORITY_REQUIREMENT]: {
                    stroke: "#b45309",
                    strokeWidth: 1.75,
                    dashArray: "6 4",
                    targetMarker: {
                        type: DotOverlay.type,
                        options: {
                            location: 1,
                            radius: dotRadius,
                            hollow: false
                        }
                    }
                },
                [ASSOCIATION]: {
                    stroke: "#64748b",
                    strokeWidth: 1.5,
                    dashArray: "2 4"
                }
            }
        }
    ];
}
