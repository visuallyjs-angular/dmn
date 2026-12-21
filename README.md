# DMN 1.3 editor for Angular

Run `npm install` and `npm start` in this directory. Use `npm run build` for a production bundle. Run `npm test` with Node 22.13 or newer for the model and evaluator tests.

Open **Loan Approval** from the tab bar. Enable **Simulate** to see the result and highlighted rules. Edit the cells, change the hit policy or add a rule. Undo and Redo use the same VisuallyJS model as the canvas. Return to **DRD Canvas** to change the sample inputs.

The standalone component in `src/app/components/decision-table-editor.ts` accepts the decision label, table, upstream variables and optional evaluation. It emits a replacement table on each edit. The parent applies the replacement with a single model update.

The local evaluator implements a subset of FEEL for the sample. It supports arithmetic, comparisons, conditionals, boolean operators and table tests. It does not run JavaScript from imported files. DMN XML stores the decision logic and layout. Simulation test values reset on import.

See the [implementation guide](ABOUT.md) for the data model and extension points.
