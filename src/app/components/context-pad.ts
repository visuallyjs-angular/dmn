import {Component, computed, effect, inject, input, output, signal} from '@angular/core'
import {EVENT_PAN, EVENT_ZOOM, Vertex} from '@visuallyjs/browser-ui'
import {VisuallyJsService} from '@visuallyjs/browser-ui-angular'
import {contextActions} from '../plugins/context-actions.js'

@Component({selector: 'dmn-icon', templateUrl: './action-icon.html'})
export class ActionIcon {
  name = input.required<string>()
}

@Component({
  selector: 'dmn-context-pad',
  imports: [ActionIcon],
  host: {'(window:resize)': 'position()'},
  template: `
    @if (bounds(); as rect) {
      <div class="vjs-dmn-context-pad" [style.left.px]="rect.left" [style.top.px]="rect.top"
           (pointerdown)="$event.stopPropagation()" (mousedown)="$event.stopPropagation()">
        @for (action of actions(); track action.id) {
          <button class="vjs-dmn-pad-btn" [class.is-primary]="action.primary" [class.is-danger]="action.danger"
                  [title]="action.title" [attr.aria-label]="action.title" (click)="action.onClick()">
            <dmn-icon [name]="action.icon"/>{{action.label}}
          </button>
        }
      </div>
    }`
})
export class ContextPad {
  private surface = inject(VisuallyJsService).surface
  vertex = input.required<Vertex>()
  revision = input.required<unknown>()
  open = output<string>()
  rename = output<Vertex>()
  bounds = signal<{left: number, top: number} | null>(null)
  actions = computed(() => {
    this.revision()
    return contextActions(this.surface(), this.vertex(), (id: string) => this.open.emit(id), (v: Vertex) => this.rename.emit(v))
  })

  constructor() {
    effect(cleanup => {
      const surface = this.surface()
      this.position()
      const move = () => this.position()
      const events = [EVENT_ZOOM, EVENT_PAN] as const
      events.forEach(event => surface.bind(event, move))
      cleanup(() => events.forEach(event => surface.unbind(event, move)))
    })
  }

  position() {
    this.revision()
    const rect = this.surface()?.getRenderedElement(this.vertex())?.getBoundingClientRect()
    this.bounds.set(rect ? {left: rect.left + rect.width / 2, top: Math.max(56, rect.top - 12)} : null)
  }
}
