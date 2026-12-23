import { computed, signal } from '@lotexiu/typescript'
import type { Signal, TManagedWindow, TOpenWindowOptions, TPoint, TRect, WindowManager } from '@lotexiu/typescript'
import { cascadeRects, tileRects } from './arrange'
import { placementAt, placementRect, placementStep } from './snap'
import type { TArrowKey, TPlacement } from './snap'
import type { TDeskSnapshot, TSnappedWindow, TWindowSnapshot } from './types'

const without = <Value>(entries: ReadonlyMap<string, Value>, id: string) => new Map([...entries].filter(([key]) => key !== id))

export class WindowDesk<Data> {
	readonly manager: WindowManager<Data>
	readonly workspaces: readonly string[]
	readonly workspace: Signal<string | undefined>
	readonly assignments = signal<ReadonlyMap<string, string>>(new Map())
	readonly snapped = signal<ReadonlyMap<string, TSnappedWindow>>(new Map())
	readonly dropTarget = signal<TPlacement | undefined>(undefined)
	readonly here = computed(() => this.windowsIn(this.workspace() ?? this.workspaces[0]))
	readonly visibleHere = computed(() => this.here().filter((managed) => managed.frame.state() !== 'minimized'))
	readonly active = computed(() => this.visibleHere().at(-1))
	readonly recent = computed(() => {
		const visible = this.visibleHere()
		const minimized = this.here().filter((managed) => managed.frame.state() === 'minimized')
		return [...[...visible].reverse(), ...[...minimized].reverse()]
	})
	readonly previewRect = computed(() => {
		const target = this.dropTarget()
		const area = this.manager.bounds()
		return target === undefined || area === undefined ? undefined : placementRect(target, area)
	})
	readonly snapshot = computed<TDeskSnapshot>(() => ({
		workspace: this.workspace() ?? this.workspaces[0],
		windows: this.manager.windows().map((managed) => this.#snapshotOf(managed)),
	}))

	constructor(manager: WindowManager<Data>, workspaces: readonly string[]) {
		this.manager = manager
		this.workspaces = workspaces
		this.workspace = signal<string | undefined>(workspaces[0])
		manager.windows.subscribe(() => this.#syncWithOpenWindows())
		manager.bounds.subscribe(() => this.#refitSnapped())
		this.workspace.subscribe(() => this.#focusTopHere())
	}

	readonly workspaceOf = (id: string): string => this.assignments().get(id) ?? this.workspaces[0]

	readonly windowsIn = (workspace: string): readonly TManagedWindow<Data>[] => this.manager.windows().filter((managed) => this.workspaceOf(managed.id) === workspace)

	readonly placementOf = (id: string): TPlacement | undefined => {
		if (this.manager.get(id)?.frame.state() === 'maximized') return 'maximize'
		return this.snapped().get(id)?.zone
	}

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

	homeRectOf(id: string): TRect | undefined {
		return this.snapped().get(id)?.previous ?? this.manager.get(id)?.frame.value()
	}

	place(id: string, placement: TPlacement, previous = this.homeRectOf(id)): boolean {
		const managed = this.manager.get(id)
		const area = this.manager.bounds()
		if (managed === undefined || area === undefined || previous === undefined) return false
		this.#bringToNormal(managed)
		if (placement === 'maximize') {
			this.forgetSnap(id)
			managed.frame.set(previous)
			return managed.frame.maximize()
		}
		this.snapped.set(new Map(this.snapped()).set(id, { zone: placement, previous }))
		managed.frame.set(placementRect(placement, area))
		return true
	}

	restorePlace(id: string): boolean {
		const managed = this.manager.get(id)
		if (managed === undefined) return false
		if (managed.frame.state() === 'maximized') return managed.frame.restore()
		const previous = this.snapped().get(id)?.previous
		if (previous === undefined) return false
		this.forgetSnap(id)
		managed.frame.set(previous)
		return true
	}

	placeByArrow(id: string, arrow: TArrowKey): boolean {
		const step = placementStep(this.placementOf(id), arrow)
		if (step === undefined) return false
		if (step === 'restore') return this.restorePlace(id)
		if (step === 'minimize') return this.manager.get(id)?.frame.minimize() ?? false
		return this.place(id, step)
	}

	pullOut(id: string, grabbedAt: TPoint, pointer: TPoint): boolean {
		const managed = this.manager.get(id)
		const home = this.homeRectOf(id)
		if (managed === undefined || home === undefined || this.placementOf(id) === undefined) return false
		const drawn = managed.frame.frame()
		const share = (grabbedAt.x - drawn.x) / drawn.width
		this.#bringToNormal(managed)
		this.forgetSnap(id)
		managed.frame.set({ ...home, x: pointer.x - share * home.width, y: pointer.y - (grabbedAt.y - drawn.y) })
		return managed.frame.startGesture('move', pointer)
	}

	followDrag(pointer: TPoint): void {
		const area = this.manager.bounds()
		this.dropTarget.set(area === undefined ? undefined : placementAt(pointer, area))
	}

	forgetSnap(id: string): void {
		if (this.snapped().has(id)) this.snapped.set(without(this.snapped(), id))
	}

	arrange(layout: 'tile' | 'cascade'): void {
		const area = this.manager.bounds()
		if (area === undefined) return
		const windows = layout === 'tile' ? [...this.visibleHere()].sort((left, right) => left.id.localeCompare(right.id)) : this.visibleHere()
		const homes = windows.map((managed) => this.homeRectOf(managed.id)!)
		const rects = layout === 'tile' ? tileRects(windows.length, area) : cascadeRects(homes, area)
		windows.forEach((managed, index) => {
			this.#bringToNormal(managed)
			this.forgetSnap(managed.id)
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
			if (zone !== undefined) this.place(id, zone)
			if (state === 'maximized') frame.maximize()
			if (state === 'minimized') frame.minimize()
		}
		if (this.workspaces.includes(snapshot.workspace)) this.workspace.set(snapshot.workspace)
	}

	#snapshotOf(managed: TManagedWindow<Data>): TWindowSnapshot {
		const { id, frame } = managed
		const snap = this.snapped().get(id)
		return { id, rect: snap?.previous ?? frame.value(), state: frame.state(), workspace: this.workspaceOf(id), zone: snap?.zone }
	}

	#bringToNormal(managed: TManagedWindow<Data>): void {
		if (managed.frame.state() === 'minimized') managed.frame.restore()
		if (managed.frame.state() === 'maximized') managed.frame.restore()
	}

	#focusTopHere(): void {
		const top = this.active()
		if (top !== undefined) this.manager.focus(top.id)
	}

	#syncWithOpenWindows(): void {
		const ids = this.manager.windows().map((managed) => managed.id)
		const known = this.assignments()
		this.assignments.set(new Map(ids.map((id) => [id, known.get(id) ?? this.workspace() ?? this.workspaces[0]])))
		const snapped = this.snapped()
		if ([...snapped.keys()].some((id) => !ids.includes(id))) this.snapped.set(new Map([...snapped].filter(([id]) => ids.includes(id))))
	}

	#refitSnapped(): void {
		const area = this.manager.bounds()
		if (area === undefined || area.width <= 0 || area.height <= 0) return
		for (const [id, { zone }] of this.snapped()) this.manager.get(id)?.frame.set(placementRect(zone, area))
	}
}
