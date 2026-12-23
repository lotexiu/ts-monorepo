import { signal } from '@lotexiu/typescript'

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
