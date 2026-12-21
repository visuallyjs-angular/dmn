import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createDefaultDecisionTable} from '../src/app/dmn/definitions.js'
import {evaluateDmnGraph, evaluateFeelExpression} from '../src/app/dmn/evaluator.js'
import {appendInput, syncRequirement, variable} from '../src/app/dmn/table.ts'

const {VisuallyJsModel} = createRequire(import.meta.url)('@visuallyjs/core')
const sample = () => JSON.parse(readFileSync(new URL('../public/dataset.json', import.meta.url)))
test('the sample reaches the expected approval rule and responds to changes', () => {
  const {nodes, edges} = sample()
  const result = () => evaluateDmnGraph(nodes, edges).decision_approval
  assert.equal(result().value, 'Auto-Approved')
  assert.deepEqual(result().matchedRuleIds, ['r_app_2'])
  nodes.find(n => n.id === 'input_age').testValue = 18
  assert.equal(result().value, 'Declined')
})
test('link, rename and unlink preserve the rule cells', () => {
  const input = {id: 'age', label: 'Age', dataType: 'number'}
  const table = syncRequirement(createDefaultDecisionTable(), variable(input), true)
  assert.equal(table.inputs.length, 1)
  assert.equal(table.inputs[0].sourceNodeId, 'age')
  assert.equal(syncRequirement(table, variable(input), true), table)
  input.label = 'Applicant Age'
  const free = syncRequirement(table, variable(input), false)
  assert.equal(free.inputs[0].sourceNodeId, null)
  assert.equal(free.inputs[0].expression, 'applicantAge')
  assert.deepEqual(free.rules[0].inputEntries, ['-'])
})
test('adding a column and its cells is one reversible model update', () => {
  const model = new VisuallyJsModel()
  model.load({data: sample()})
  const node = model.getNode('decision_approval')
  const before = structuredClone(node.data.decisionTable)
  const after = appendInput(before)
  model.updateNode(node, {decisionTable: after})
  for (const rule of after.rules) assert.equal(rule.inputEntries.length, before.inputs.length + 1)
  model.undo()
  assert.deepEqual(node.data.decisionTable, before)
  model.redo()
  assert.deepEqual(node.data.decisionTable, after)
})
test('FEEL handles arithmetic and conditionals without running JavaScript', () => {
  assert.equal(evaluateFeelExpression('if a = 2 then (a + 3) * 4 else 0', {a: 2}), 20)
  assert.equal(evaluateFeelExpression('Math.sqrt(9)'), 'Math.sqrt(9)')
})
