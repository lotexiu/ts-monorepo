import { computed, signal } from '@lotexiu/typescript'
import type { Signal, TManagedWindow, TOpenWindowOptions, TWindowPlacement, WindowManager } from '@lotexiu/typescript'
import { cascadeRects, tileRects } from './arrange'
import { moveWithin } from './reorder'
import type { TDeskSnapshot, TWindowSnapshot } from './types'

export class WindowDesk<Data> {
	readonly manager: WindowManager<Data>
	readonly workspaces: readonly string[]
	readonly workspace: Signal<string | undefined>
	readonly assignments = signal<ReadonlyMap<string, string>>(new Map())
	readonly here = computed(() => this.windowsIn(this.workspace() ?? this.workspaces[0]))
	readonly taskOrder = signal<readonly string[]>([])
	readonly tasksHere = computed(() => {
		const order = this.taskOrder()
		return [...this.here()].sort((left, right) => order.indexOf(left.id) - order.indexOf(right.id))
	})
	readonly visibleHere = computed(() => this.here().filter((managed) => managed.frame.state() !== 'minimized'))
	readonly active = computed(() => this.visibleHere().at(-1))
	readonly recent = computed(() => {
		const visible = this.visibleHere()
		const minimized = this.here().filter((managed) => managed.frame.state() === 'minimized')
		return [...[...visible].reverse(), ...[...minimized].reverse()]
	})
	readonly previewRect = computed(() => this.manager.windows().map((managed) => managed.frame.dropRect()).find((rect) => rect !== undefined))
	readonly snapshot = computed<TDeskSnapshot>(() => ({
		workspace: this.workspace() ?? this.workspaces[0],
		windows: this.manager.windows().map((managed) => this.#snapshotOf(managed)),
		taskOrder: this.taskOrder(),
	}))

	constructor(manager: WindowManager<Data>, workspaces: readonly string[]) {
		this.manager = manager
		this.workspaces = workspaces
		this.workspace = signal<string | undefined>(workspaces[0])
		manager.windows.subscribe(() => this.#syncWithOpenWindows())
		this.workspace.subscribe(() => this.#focusTopHere())
	}

	readonly workspaceOf = (id: string): string => this.assignments().get(id) ?? this.workspaces[0]

	readonly windowsIn = (workspace: string): readonly TManagedWindow<Data>[] => this.manager.windows().filter((managed) => this.workspaceOf(managed.id) === workspace)

	readonly placementOf = (id: string): TWindowPlacement | undefined => this.manager.windows().find((managed) => managed.id === id)?.frame.placement()

	open(id: string, options: TOpenWindowOptions<Data>, workspace = this.workspace() ?? this.workspaces[0]): TManagedWindow<Data> {
		if (this.manager.get(id) === undefined) this.assignments.set(new Map(this.assignments()).set(id, workspace))
		return this.manager.open(id, options)
	}

	focus(id: string): boolean {
		const focused = this.manager.focus(id)
		if (focused) this.workspace.set(this.workspaceOf(id))
		return focused
	}

	toggle(id: string): boolean {
		if (this.active()?.id === id) return this.manager.get(id)!.frame.minimize()
		return this.focus(id)
	}

	moveToWorkspace(id: string, workspace: string): void {
		this.assignments.set(new Map(this.assignments()).set(id, workspace))
		this.#focusTopHere()
	}

	moveTask(id: string, index: number): void {
		const here = this.tasksHere().map((managed) => managed.id)
		if (!here.includes(id)) return
		const moved = [...moveWithin(here, id, index)]
		this.taskOrder.set(this.taskOrder().map((candidate) => (here.includes(candidate) ? moved.shift()! : candidate)))
	}

	arrange(layout: 'tile' | 'cascade'): void {
		const area = this.manager.bounds()
		if (area === undefined) return
		const windows = layout === 'tile' ? this.tasksHere().filter((managed) => managed.frame.state() !== 'minimized') : this.visibleHere()
		const rects = layout === 'tile' ? tileRects(windows.length, area) : cascadeRects(windows.length, area)
		windows.forEach((managed, index) => {
			managed.frame.place('maximized')
			managed.frame.restore()
			managed.frame.set(rects[index])
		})
	}

	toggleDesktop(): void {
		const visible = this.visibleHere()
		if (visible.length > 0) visible.forEach((managed) => managed.frame.minimize())
		else this.here().forEach((managed) => managed.frame.restore())
	}

	minimizeOthers(id: string): void {
		this.visibleHere().filter((managed) => managed.id !== id).forEach((managed) => managed.frame.minimize())
	}

	closeOthers(id: string): void {
		this.here().filter((managed) => managed.id !== id).forEach((managed) => this.manager.close(managed.id))
	}

	reopen(snapshot: TDeskSnapshot, describe: (id: string) => Omit<TOpenWindowOptions<Data>, 'rect'> | undefined): void {
		for (const { id, rect, state, workspace, zone } of snapshot.windows) {
			const options = describe(id)
			if (options === undefined) continue
			const { frame } = this.open(id, { ...options, rect }, this.workspaces.includes(workspace) ? workspace : this.workspaces[0])
			if (zone !== undefined) frame.place(zone)
			if (state === 'maximized') frame.maximize()
			if (state === 'minimized') frame.minimize()
		}
		if (snapshot.taskOrder !== undefined) this.taskOrder.set(this.#onlyOpen([...snapshot.taskOrder, ...this.taskOrder()]))
		if (this.workspaces.includes(snapshot.workspace)) this.workspace.set(snapshot.workspace)
	}

	#snapshotOf(managed: TManagedWindow<Data>): TWindowSnapshot {
		const { id, frame } = managed
		return { id, rect: frame.value(), state: frame.state(), workspace: this.workspaceOf(id), zone: frame.zone() }
	}

	#focusTopHere(): void {
		const top = this.active()
		if (top !== undefined) this.manager.focus(top.id)
	}

	#onlyOpen(ids: readonly string[]): readonly string[] {
		return [...new Set(ids)].filter((id) => this.manager.get(id) !== undefined)
	}

	#syncWithOpenWindows(): void {
		const ids = this.manager.windows().map((managed) => managed.id)
		const known = this.assignments()
		const order = this.#onlyOpen([...this.taskOrder(), ...ids])
		if (order.join() !== this.taskOrder().join()) this.taskOrder.set(order)
		this.assignments.set(new Map(ids.map((id) => [id, known.get(id) ?? this.workspace() ?? this.workspaces[0]])))
	}
}
