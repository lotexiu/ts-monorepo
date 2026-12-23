import { signal, WindowManager } from '@lotexiu/typescript'
import type { TAppDefinition, TAppWindowData } from './types'
import { deskArea } from './viewport'

export const desk = new WindowManager<TAppWindowData>({ bounds: deskArea })

const CASCADE_ORIGIN = { x: 120, y: 24 }
const CASCADE_STEP = 32
const CASCADE_SLOTS = 6

export const WORKSPACES: readonly string[] = ['1', '2', '3']

export const currentWorkspace = signal<string | undefined>(WORKSPACES[0])

export const windowWorkspaces = signal<ReadonlyMap<string, string>>(new Map())

export const workspaceOf = (id: string) => windowWorkspaces().get(id) ?? WORKSPACES[0]

export const windowsHere = () => desk.windows().filter((managed) => workspaceOf(managed.id) === currentWorkspace())

function focusTopHere(): void {
	const visible = windowsHere().filter((managed) => managed.frame.state() !== 'minimized')
	const top = visible.sort((left, right) => desk.layerOf(right.id) - desk.layerOf(left.id))[0]
	if (top !== undefined) desk.focus(top.id)
}

export function moveToWorkspace(id: string, workspace: string): void {
	windowWorkspaces.set(new Map(windowWorkspaces()).set(id, workspace))
	focusTopHere()
}

desk.windows.subscribe(() => {
	const known = windowWorkspaces()
	windowWorkspaces.set(new Map(desk.windows().map((managed) => [managed.id, known.get(managed.id) ?? currentWorkspace() ?? WORKSPACES[0]])))
})

currentWorkspace.subscribe(focusTopHere)

export function openApp(app: TAppDefinition): void {
	if (desk.get(app.id) !== undefined) {
		currentWorkspace.set(workspaceOf(app.id))
		desk.focus(app.id)
		return
	}
	const slot = desk.windows().length % CASCADE_SLOTS
	const area = deskArea()
	const rect = { x: area.x + CASCADE_ORIGIN.x + slot * CASCADE_STEP, y: area.y + CASCADE_ORIGIN.y + slot * CASCADE_STEP, ...app.size }
	desk.open(app.id, { rect, minimum: { width: 280, height: 160 }, data: { app } })
}
