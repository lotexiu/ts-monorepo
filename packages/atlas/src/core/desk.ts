import { signal, WindowManager } from '@lotexiu/typescript'
import type { TManagedWindow, TOpenWindowOptions } from '@lotexiu/typescript'
import type { TAppDefinition, TAppWindowData } from './types'
import { deskArea } from './viewport'
import { WindowDesk } from './windows/window-desk'
import { WindowSwitcher } from './windows/window-switcher'

const CASCADE_ORIGIN = { x: 120, y: 24 }
const CASCADE_STEP = 32
const CASCADE_SLOTS = 6
const MINIMUM_SIZE = { width: 280, height: 160 }
const INSTANCE_SEPARATOR = '#'
const PINNED_LAYER = 50_000

export const WORKSPACES: readonly string[] = ['1', '2', '3']

export const desk = new WindowManager<TAppWindowData>({ bounds: deskArea })

export const windowDesk = new WindowDesk(desk, WORKSPACES)

export const windowSwitcher = new WindowSwitcher(windowDesk)

export const pinnedWindows = signal<ReadonlySet<string>>(new Set())

export const isPinned = (id: string): boolean => pinnedWindows().has(id)

export const stackingOf = (id: string): number => desk.layerOf(id) + (isPinned(id) ? PINNED_LAYER : 0)

export function togglePinned(id: string): void {
	const pinned = new Set(pinnedWindows())
	if (!pinned.delete(id)) pinned.add(id)
	pinnedWindows.set(pinned)
}

desk.windows.subscribe(() => {
	const kept = [...pinnedWindows()].filter((id) => desk.get(id) !== undefined)
	if (kept.length !== pinnedWindows().size) pinnedWindows.set(new Set(kept))
})

let setAside: readonly string[] = []

export function toggleOthers(id: string): void {
	const others = windowDesk.visibleHere().filter((managed) => managed.id !== id)
	if (others.length > 0) {
		setAside = others.map((managed) => managed.id)
		windowDesk.minimizeOthers(id)
		return
	}
	setAside.map((name) => desk.get(name)).filter((managed) => managed?.frame.state() === 'minimized').forEach((managed) => managed?.frame.restore())
	setAside = []
}

export type TDeskWindow = TManagedWindow<TAppWindowData>

const instanceIdOf = (appId: string, instance: number) => (instance === 1 ? appId : `${appId}${INSTANCE_SEPARATOR}${instance}`)

export function parseInstanceId(id: string): { readonly appId: string; readonly instance: number } {
	const [appId, instance] = id.split(INSTANCE_SEPARATOR)
	return { appId, instance: instance === undefined ? 1 : Number(instance) }
}

export function describeWindow(app: TAppDefinition, instance: number): Omit<TOpenWindowOptions<TAppWindowData>, 'rect'> {
	return { minimum: MINIMUM_SIZE, snap: true, data: { app: instance === 1 ? app : { ...app, title: `${app.title} (${instance})` } } }
}

function openInstance(app: TAppDefinition, instance: number): void {
	const slot = desk.windows().length % CASCADE_SLOTS
	const area = deskArea()
	const rect = { x: area.x + CASCADE_ORIGIN.x + slot * CASCADE_STEP, y: area.y + CASCADE_ORIGIN.y + slot * CASCADE_STEP, ...app.size }
	windowDesk.open(instanceIdOf(app.id, instance), { ...describeWindow(app, instance), rect })
}

export function openApp(app: TAppDefinition): void {
	const latest = desk.windows().filter((managed) => managed.data.app.id === app.id).at(-1)
	if (latest === undefined) openInstance(app, 1)
	else windowDesk.focus(latest.id)
}

export function openAnotherWindow(app: TAppDefinition): void {
	let instance = 1
	while (desk.get(instanceIdOf(app.id, instance)) !== undefined) instance += 1
	openInstance(app, instance)
}
