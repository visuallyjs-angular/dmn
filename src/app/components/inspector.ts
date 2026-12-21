import {Component, input, output} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {InspectorComponent, VisuallyJsModule} from '@visuallyjs/browser-ui-angular'
import {Edge, Node, Group} from '@visuallyjs/browser-ui'
import {LOGIC_TYPES, DMN_DATA_TYPES, createDefaultDecisionTable, createDefaultLiteralExpression} from '../dmn/definitions.js'
import {Evaluation, displayValue} from '../dmn/table'

export function logicPatch(data: Record<string, unknown>, logicType: string) {
  const label = String(data['label'] || 'Decision')
  if (logicType === 'decisionTable' && !data[logicType]) return {logicType, decisionTable: createDefaultDecisionTable(label)}
  if (logicType === 'literalExpression' && !data[logicType]) return {logicType, literalExpression: createDefaultLiteralExpression(label)}
  return {logicType}
}

@Component({
  selector: 'dmn-inspector',
  imports: [FormsModule, VisuallyJsModule],
  templateUrl: './inspector.html'
})
export class DmnInspector extends InspectorComponent<Node | Group | Edge> {
  openLogic = output<string>()
  results = input<Record<string, Evaluation>>({})
  logicTypes = LOGIC_TYPES
  types = DMN_DATA_TYPES
  display = displayValue

  setLogic(type: string) {
    this.model().updateNode(this.currentObj.id, logicPatch(this.currentObj.data, type))
  }

  setType(dataType: string) {
    const value = this.currentObj.data['testValue']
    const testValue = dataType === 'boolean' ? String(value) === 'true'
      : dataType === 'number' ? Number(value) || 0 : String(value ?? '')
    this.model().updateNode(this.currentObj.id, {dataType, testValue})
  }
}
