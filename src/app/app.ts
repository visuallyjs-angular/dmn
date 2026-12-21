import {Component, computed, effect, inject, signal} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {AngularSurfaceOptions, useVisuallyJsUpdate, VisuallyJsModule, VisuallyJsService} from '@visuallyjs/browser-ui-angular'
import {
  CONNECTOR_TYPE_ORTHOGONAL, Edge, EVENT_DATA_LOAD_START, EVENT_DATA_LOAD_END,
  EVENT_EDGE_ADDED, EVENT_EDGE_REMOVED, EVENT_NODE_REMOVED, EVENT_GROUP_REMOVED,
  ModelOptions, Vertex
} from '@visuallyjs/browser-ui'
import {
  DEFAULT_DMN_NAME, DMN_DATA_TYPES, DMN_SHAPES, createDefaultDecisionTable,
  createDefaultLiteralExpression, evaluateDmnGraph, getDMNRequirementTypes,
  registerDMNIconTag, resolveDmnEdgeType
} from './dmn/index.js'
import {exportDmnXml, parseDmnXml} from './dmn/xml/index.js'
import {DecisionTable, Evaluation, displayValue, syncRequirement, variable} from './dmn/table'
import {attachInlineLabelEditor} from './plugins/inline-label-editor.js'
import {DecisionTableEditor} from './components/decision-table-editor'
import {DmnInspector} from './components/inspector'
import {ContextPad} from './components/context-pad'

registerDMNIconTag()

interface ElementData {
  id: string
  type: string
  label: string
  logicType?: string
  decisionTable?: DecisionTable
  literalExpression?: ReturnType<typeof createDefaultLiteralExpression>
  dataType?: string
  testValue?: unknown
}
interface Graph {
  nodes: ElementData[]
  edges: {source: string, target: string}[]
}

@Component({
  selector: 'app-root',
  imports: [FormsModule, VisuallyJsModule, DecisionTableEditor, DmnInspector, ContextPad],
  templateUrl: './app.html'
})
export class App {
  private vjs = inject(VisuallyJsService)
  model = this.vjs.model
  private editor?: ReturnType<typeof attachInlineLabelEditor>
  name = DEFAULT_DMN_NAME
  types = DMN_DATA_TYPES
  display = displayValue
  message = signal('')
  selected = signal<Vertex | null>(null)
  view = signal('')
  simulating = signal(false)
  graph = signal<Graph>({nodes: [], edges: []})
  decisions = computed(() => this.graph().nodes.filter(n => n.type === 'decision'))
  inputs = computed(() => this.graph().nodes.filter(n => n.type === 'inputData'))
  active = computed(() => this.decisions().find(d => d.id === this.view()))
  table = computed(() => this.active()?.decisionTable ?? createDefaultDecisionTable(this.active()?.label))
  expression = computed(() => this.active()?.literalExpression ?? createDefaultLiteralExpression(this.active()?.label))
  results = computed<Record<string, Evaluation>>(() => {
    const {nodes, edges} = this.graph()
    return this.simulating() ? evaluateDmnGraph(nodes, edges) as Record<string, Evaluation> : {}
  })
  upstream = computed(() => {
    const ids = new Set(this.graph().edges.filter(e => e.target === this.view()).map(e => e.source))
    return [...this.inputs(), ...this.decisions()].filter(n => ids.has(n.id)).map(n => variable(n, this.results()[n.id]?.value))
  })

  imageOptions = {dimensions: [{width: 3000}, {width: 1200}, {width: 800}]}
  generate = (el: Element) => el.getAttribute('data-vjs-type') === 'decision'
    ? {decisionTable: createDefaultDecisionTable('New Decision')} : {}

  options: AngularSurfaceOptions = {
    zoomToFit: true,
    grid: {size: {width: 10, height: 10}},
    edges: {
      allowUnattached: false, showLabels: true,
      connector: {type: CONNECTOR_TYPE_ORTHOGONAL, options: {cornerRadius: 6, stub: 20}},
      propertyMappings: getDMNRequirementTypes()
    },
    profile: {
      type: 'diagram', snapLines: true, keyboardEvents: true, lasso: true,
      mediator: {
        canRotate: () => false,
        canDrop: (candidate: Vertex, target: Vertex, canvas: boolean) =>
          canvas || (target?.type === 'decisionService' && candidate.type === 'decision')
      },
      cells: {
        events: {
          tap: ({obj, e}: {obj: Vertex, e: MouseEvent}) => {
            if (obj.type === 'decision' && e.target instanceof Element && e.target.closest('[data-dmn-open-logic]')) {
              this.open(obj.id)
            } else this.selected.set(obj)
          },
          dblclick: ({obj}: {obj: Vertex}) => this.rename(obj)
        }
      }
    },
    events: {canvasClick: () => this.selected.set(null)},
    vertices: {dragOptions: {autoPan: true}, shapes: {sets: DMN_SHAPES, font: {size: 12}}}
  }
  modelOptions: ModelOptions = {
    modelLeftAttribute: 'x', modelTopAttribute: 'y',
    beforeConnect: (source, target) => {
      if (!source || !target || source.id === target.id) return false
      const type = resolveDmnEdgeType(source.type, target.type)
      return type ? {type} : false
    }
  }

  constructor() {
    useVisuallyJsUpdate(model => this.graph.set(model.exportData()))
    effect(cleanup => {
      const surface = this.vjs.surface()
      if (!surface) return
      const model = surface.model
      const editor = this.editor = attachInlineLabelEditor(surface)
      let loading = false
      const sync = (edge: Edge, added: boolean) => {
        if (loading || edge.data['type'] !== 'informationRequirement' || !edge.target || !edge.source) return
        const data = edge.target.data
        if (data['logicType'] !== 'decisionTable' || !data['decisionTable']) return
        const table = syncRequirement(data['decisionTable'], variable(edge.source), added)
        if (table !== data['decisionTable']) model.updateNode(edge.target.id, {decisionTable: table})
      }
      const removed = (id: string) => {
        if (this.selected()?.id === id) this.selected.set(null)
        if (this.view() === id) this.view.set('')
      }
      const start = () => { loading = true }
      const end = () => { loading = false; this.graph.set(model.exportData()) }
      const add = ({edge}: {edge: Edge}) => sync(edge, true)
      const remove = ({edge}: {edge: Edge}) => sync(edge, false)
      const nodeRemoved = ({node}: {node: Vertex}) => removed(node.id)
      const groupRemoved = ({group}: {group: Vertex}) => removed(group.id)
      model.bind(EVENT_DATA_LOAD_START, start)
      model.bind(EVENT_DATA_LOAD_END, end)
      model.bind(EVENT_EDGE_ADDED, add)
      model.bind(EVENT_EDGE_REMOVED, remove)
      model.bind(EVENT_NODE_REMOVED, nodeRemoved)
      model.bind(EVENT_GROUP_REMOVED, groupRemoved)
      cleanup(() => {
        editor.destroy()
        model.unbind(EVENT_DATA_LOAD_START, start)
        model.unbind(EVENT_DATA_LOAD_END, end)
        model.unbind(EVENT_EDGE_ADDED, add)
        model.unbind(EVENT_EDGE_REMOVED, remove)
        model.unbind(EVENT_NODE_REMOVED, nodeRemoved)
        model.unbind(EVENT_GROUP_REMOVED, groupRemoved)
      })
    })
  }

  rename(vertex: Vertex) { this.editor?.editVertex(vertex) }

  open(id: string) {
    this.selected.set(null)
    const logic = this.decisions().find(d => d.id === id)?.logicType
    this.view.set(logic === 'decisionTable' || logic === 'literalExpression' ? id : '')
  }

  changeExpression(patch: Partial<ReturnType<typeof createDefaultLiteralExpression>>) {
    this.model().updateNode(this.view(), {literalExpression: {...this.expression(), ...patch}})
  }

  async load(input: HTMLInputElement) {
    const file = input.files?.[0]
    if (!file) return
    input.value = ''
    try {
      const data = parseDmnXml(await file.text())
      this.open('')
      this.model().clear()
      this.model().load({data})
      this.name = data.name || file.name.replace(/\.(dmn|xml)$/i, '')
      requestAnimationFrame(() => this.vjs.surface().zoomToFit())
      this.notify('Imported ' + file.name)
    } catch (error) {
      this.notify('Import failed: ' + String(error))
    }
  }

  download() {
    const name = this.name.trim() || DEFAULT_DMN_NAME
    const xml = exportDmnXml(this.model().exportData(), {name})
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([xml], {type: 'application/xml;charset=utf-8'}))
    link.download = name.replace(/[^\w-]+/g, '_') + '.dmn'
    link.click()
    URL.revokeObjectURL(link.href)
    this.notify('Exported ' + link.download)
  }

  notify(text: string) {
    this.message.set(text)
    setTimeout(() => { if (this.message() === text) this.message.set('') }, 2800)
  }
}
