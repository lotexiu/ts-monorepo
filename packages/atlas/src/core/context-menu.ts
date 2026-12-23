import { signal } from '@lotexiu/typescript'
import type { TPoint, TSize } from '@lotexiu/typescript'
import { deskArea } from './viewport'

const EDGE_GAP = 8

export type TContextAction = { readonly label: string; readonly run: () => void; readonly disabled?: boolean }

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

export function contextMenuPosition(pointer: TPoint, size: TSize): TPoint {
	const area = deskArea()
	return {
		x: Math.max(area.x + EDGE_GAP, Math.min(pointer.x, area.x + area.width - size.width - EDGE_GAP)),
		y: Math.max(area.y + EDGE_GAP, Math.min(pointer.y, area.y + area.height - size.height - EDGE_GAP)),
	}
}
