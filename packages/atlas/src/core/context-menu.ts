import { Menu, PositionUtils, signal } from '@lotexiu/typescript'
import type { TPoint, TSize } from '@lotexiu/typescript'
import { FloatingUtils, PointerUtils } from '@lotexiu/dom'
import { deskArea } from './viewport'

const EDGE_GAP = 8
const SUBMENU_GAP = 2

export type TContextAction = {
	readonly label: string
	readonly run?: () => void
	readonly disabled?: boolean
	readonly checked?: boolean
	readonly separated?: boolean
	readonly items?: readonly TContextAction[]
}

export type TContextItem = Omit<TContextAction, 'items'> & { readonly value: string; readonly items?: readonly TContextItem[] }

export type TContextMenu = Menu<TContextItem, string>

export type TContextMenuState = { readonly x: number; readonly y: number; readonly actions: readonly TContextAction[] }

export const contextMenu = signal<TContextMenuState | undefined>(undefined)

export function openContextMenu(event: { clientX: number; clientY: number; preventDefault: () => void; stopPropagation: () => void }, actions: readonly TContextAction[]): void {
	event.preventDefault()
	event.stopPropagation()
	contextMenu.set({ x: event.clientX, y: event.clientY, actions })
}

export function closeContextMenu(): void {
	contextMenu.set(undefined)
}

const toItems = (actions: readonly TContextAction[], path = ''): readonly TContextItem[] =>
	actions.map((action, index) => {
		const value = `${path}${index}`
		return { ...action, value, items: action.items === undefined ? undefined : toItems(action.items, `${value}.`) }
	})

export function createContextMenu(state: TContextMenuState): TContextMenu {
	return new Menu<TContextItem, string>({
		items: toItems(state.actions),
		children: (item) => item.items,
		checked: (item) => item.checked,
		onAction: (_value, item) => item.run?.(),
	})
}

export function followContextMenu(control: TContextMenu, state: TContextMenuState): () => void {
	const openElements = () => control.openMenuIds().map((id) => document.getElementById(id))
	const stopOutside = PointerUtils.onOutside(openElements, control.interactOutside)
	const stopClosing = control.value.subscribe((open) => {
		if (!open && contextMenu() === state) closeContextMenu()
	})
	return () => {
		stopOutside()
		stopClosing()
		control.dispose()
	}
}

function contextMenuPosition(pointer: TPoint, size: TSize): TPoint {
	const area = deskArea()
	return {
		x: Math.max(area.x + EDGE_GAP, Math.min(pointer.x, area.x + area.width - size.width - EDGE_GAP)),
		y: Math.max(area.y + EDGE_GAP, Math.min(pointer.y, area.y + area.height - size.height - EDGE_GAP)),
	}
}

export function menuPosition(control: TContextMenu, state: TContextMenuState, element: HTMLElement): TPoint {
	const size = { width: element.offsetWidth, height: element.offsetHeight }
	const anchor = document.getElementById(control.parent?.itemId(control.parentKey) ?? '')
	if (anchor === null) return contextMenuPosition(state, size)
	return PositionUtils.compute(FloatingUtils.rectOf(anchor), size, FloatingUtils.viewport(), { placement: 'right-start', offset: SUBMENU_GAP, padding: EDGE_GAP })
}
