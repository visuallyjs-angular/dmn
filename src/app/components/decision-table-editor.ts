import {Component, computed, input, output} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {DMN_DATA_TYPES, HIT_POLICIES, toCamelCase} from '../dmn/definitions.js'
import {DecisionTable, Evaluation, Rule, TableInput, TableOutput, Variable,
  appendInput, displayValue, linkedInput} from '../dmn/table'

@Component({
  standalone: true,
  selector: 'dmn-decision-table',
  imports: [FormsModule],
  templateUrl: './decision-table-editor.html'
})
export class DecisionTableEditor {
  label = input.required<string>()
  table = input.required<DecisionTable>()
  upstream = input<Variable[]>([])
  evaluation = input<Evaluation>()
  changed = output<DecisionTable>()
  back = output<void>()

  policies = HIT_POLICIES
  types = DMN_DATA_TYPES
  display = displayValue
  policy = computed(() => this.policies.find(p => p.name === this.table().hitPolicy) ?? this.policies[0])
  sources = computed(() => new Map(this.upstream().map(v => [v.id, v])))
  available = computed(() => this.upstream().filter(v => !this.table().inputs.some(i => i.sourceNodeId === v.id)))
  matched = computed(() => new Set(this.evaluation()?.matchedRuleIds))

  patch(change: Partial<DecisionTable>) {
    this.changed.emit({...this.table(), ...change})
  }

  changePolicy(hitPolicy: string) {
    this.patch({hitPolicy, aggregation: this.policies.find(p => p.name === hitPolicy)?.aggregation ?? null})
  }

  addInput(source?: Variable) {
    this.changed.emit(appendInput(this.table(), source))
  }

  updateInput(column: TableInput, change: Partial<TableInput>) {
    this.patch({inputs: this.table().inputs.map(i => i === column ? {...i, ...change, isPlaceholder: false} : i)})
  }

  bind(column: TableInput, id: string) {
    const source = this.sources().get(id || column.sourceNodeId || '')
    this.updateInput(column, {...(source && linkedInput(source)), sourceNodeId: id || null})
  }

  addOutput() {
    const {outputs, rules} = this.table()
    const n = outputs.length + 1
    this.patch({
      outputs: [...outputs, {id: 'out_' + crypto.randomUUID(), label: 'Output ' + n, name: 'output' + n, typeRef: 'string'}],
      rules: rules.map(r => ({...r, outputEntries: [...r.outputEntries, '""']}))
    })
  }

  updateOutput(column: TableOutput, change: Partial<TableOutput>) {
    if (change.label !== undefined) change.name = toCamelCase(change.label) || column.name
    this.patch({outputs: this.table().outputs.map(o => o === column ? {...o, ...change} : o)})
  }

  removeColumn(kind: 'inputs' | 'outputs', index: number) {
    const table = this.table()
    if (table[kind].length <= 1) return
    const key = kind === 'inputs' ? 'inputEntries' : 'outputEntries'
    this.patch({
      [kind]: table[kind].filter((_, i) => i !== index),
      rules: table.rules.map(r => ({...r, [key]: r[key].filter((_, i) => i !== index)}))
    })
  }

  addRule() {
    const {inputs, outputs, rules} = this.table()
    this.patch({rules: [...rules, {
      id: 'rule_' + crypto.randomUUID(), annotation: '',
      inputEntries: inputs.map(() => '-'), outputEntries: outputs.map(() => '""')
    }]})
  }

  removeRule(rule: Rule) {
    this.patch({rules: this.table().rules.filter(r => r !== rule)})
  }

  moveRule(index: number, delta: number) {
    const rules = [...this.table().rules]
    const target = index + delta
    if (target < 0 || target >= rules.length) return
    rules.splice(target, 0, rules.splice(index, 1)[0])
    this.patch({rules})
  }

  edit(rule: Rule, key: 'inputEntries' | 'outputEntries' | 'annotation', value: string, index = 0) {
    const next = key === 'annotation' ? value : rule[key].map((v, i) => i === index ? value : v)
    this.patch({rules: this.table().rules.map(r => r === rule ? {...r, [key]: next} : r)})
  }
}
