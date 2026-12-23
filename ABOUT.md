---
documentationVersion: 1
visuallyjsVersion: 2
ready: true
---

# DMN in Angular

Build Decision Model and Notation (DMN) diagrams with editable decision tables, literal expressions, configurable hit policies, support for a subset of FEEL expressions, interactive decision simulation and DMN XML import/export.

> **For coding agents.** This guide explains how the starter works and where to make changes. If you already have it running, jump to [Architecture](#architecture).

## Architecture

[App](src/app/app.ts) injects `VisuallyJsService` for access to the graph model. `useVisuallyJsUpdate` copies the model export into the `graph` signal. Computed signals derive `inputs`, `decisions` and the active decision from that snapshot. The `view` signal holds a decision id or an empty string for the canvas.

Keep edits in the model so that undo and redo also update the derived views. The standalone table editor emits changes to its parent, which has access to the model.

## Project structure

- [app.html](src/app/app.html) binds the surface, simulation controls and logic editors.
- [decision-table-editor.ts](src/app/components/decision-table-editor.ts) defines `DecisionTableEditor` and its `changed` output.
- [table.ts](src/app/dmn/table.ts) keeps column metadata and rule entries aligned in `appendInput` and `syncRequirement`.
- [evaluator.js](src/app/dmn/evaluator.js) computes results in `evaluateDmnGraph`.

## Initialisation

[main.ts](src/main.ts) calls `bootstrapApplication` with `App` and `appConfig`. The app module registers the DMN icon element at load time. [styles.css](src/styles.css) imports the library styles and [dmn.css](src/dmn.css). The surface fetches `/dataset.json` from the site root.

An effect attaches the [inline label editor](src/app/plugins/inline-label-editor.js) and binds model events. During bulk loading the edge listeners skip column synchronisation. The load-end handler refreshes the snapshot so the initial tables appear intact.

## Data model

The [sample](public/dataset.json) identifies Loan Approval by `decision_approval`. Its variable name is `loanApproval`. The two input columns reference Eligibility Check and Risk Rating through `sourceNodeId`. Their order determines how to read the first rule.

```json
{
  "id": "r_app_1",
  "inputEntries": [
    "false",
    "-"
  ],
  "outputEntries": [
    "\"Declined\""
  ],
  "annotation": "Applicant does not meet base eligibility"
}
```

The first test requires a false eligibility result. The dash accepts any risk rating. With the FIRST hit policy, the earliest matching row supplies the output.

## Rendering

The template iterates over `decisions()` to build the tabs. For Loan Approval it passes the table, upstream variables and evaluation to [the table template](src/app/components/decision-table-editor.html), which highlights matching rule ids. Eligibility Check opens the literal expression form in the parent template.

## User interactions

Open Loan Approval and choose **+ Rule**. `addRule` creates a row with a unique id and a wildcard for each input. `patch` emits the replacement table through `changed`. The parent calls `updateNode` with the decision id. Undo returns the sample to four rows and Redo restores the fifth.

## Custom functionality

Adding an information requirement calls `syncRequirement`. It skips duplicate inputs and either replaces the initial placeholder or appends a column with a wildcard in every rule. Removing the link preserves the column and its tests.

The `results` computation runs the local FEEL subset only while `simulating` is true. The [XML module](src/app/dmn/xml/index.js) handles decision logic and diagram layout. Re-enter simulation test values after import.

## Extending the application

To model younger applicants, change Applicant Age's `testValue` in [dataset.json](public/dataset.json) from 34 to 20. Preserve its id and variable name. Reload and enable Simulate. Eligibility Check should return false and Loan Approval should show Declined. Set the age to 21 on the canvas and verify that the original low-risk outcome returns.

## Related documentation

See [Building a rich content app](https://visuallyjs.com/docs/apps/building-an-app?lib=angular) for surface setup and [Adding interactivity](https://visuallyjs.com/docs/apps/adding-interactivity?lib=angular) for handling model events.
