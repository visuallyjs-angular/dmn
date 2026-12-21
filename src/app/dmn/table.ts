import {resolveTableInput} from './definitions.js'

export interface Column {
  id: string
  label: string
  typeRef: string
}
export interface TableInput extends Column {
  expression: string
  sourceNodeId?: string | null
  isPlaceholder?: boolean
}
export interface TableOutput extends Column { name: string }
export interface Rule {
  id: string
  inputEntries: string[]
  outputEntries: string[]
  annotation: string
}
export interface DecisionTable {
  hitPolicy: string
  aggregation?: string | null
  inputs: TableInput[]
  outputs: TableOutput[]
  rules: Rule[]
}
export interface Evaluation {
  value: unknown
  matchedRuleIds: string[]
  warning?: string
}
export interface Variable {
  id: string
  label: string
  expression: string
  typeRef: string
  value?: unknown
}

export function variable(node: {id: string}, value?: unknown): Variable {
  const {label, expression, typeRef} = resolveTableInput({sourceNodeId: node.id}, new Map([[node.id, node]]))
  return {id: node.id, label, expression, typeRef, value}
}

export function linkedInput(source: Variable) {
  return {sourceNodeId: source.id, label: source.label, expression: source.expression, typeRef: source.typeRef}
}

// Update the column and every corresponding rule in one model change.
export function appendInput(table: DecisionTable, source?: Variable, replacePlaceholder = false): DecisionTable {
  const {inputs, rules} = table
  const first = inputs[0]
  const replace = replacePlaceholder && inputs.length === 1 && !first.sourceNodeId &&
    (first.isPlaceholder || (first.label === 'Input 1' && first.expression === 'input1'))
  const column = {
    id: 'in_' + crypto.randomUUID(),
    ...(source ? linkedInput(source) : {label: 'Expression ' + (inputs.length + 1), expression: '', typeRef: 'string'})
  }
  return {
    ...table,
    inputs: replace ? [column] : [...inputs, column],
    rules: replace ? rules : rules.map(rule => ({...rule, inputEntries: [...rule.inputEntries, '-']}))
  }
}

export function syncRequirement(table: DecisionTable, source: Variable, added: boolean) {
  const linked = table.inputs.some(i => i.sourceNodeId === source.id)
  if (added) {
    if (linked || table.inputs.some(i => i.expression === source.expression)) return table
    return appendInput(table, source, true)
  }
  if (!linked) return table
  return {...table, inputs: table.inputs.map(i => i.sourceNodeId === source.id
    ? {...i, ...linkedInput(source), sourceNodeId: null} : i)}
}

export function displayValue(value: unknown) {
  if (value === undefined) return 'No rule matched'
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}
