import { desk, windowDesk } from '../core/desk'
import type { TDeskWindow } from '../core/desk'

const PRIMARY_BUTTON = 0
const TITLEBAR_SELECTOR = '[data-window-titlebar]'

export function connectWindowElement(element: HTMLElement, { frame }: TDeskWindow): () => void {
	const focusFromTitlebar = (event: PointerEvent) => {
		if (event.button !== PRIMARY_BUTTON || !(event.target instanceof Element)) return
		if (event.target.closest(TITLEBAR_SELECTOR) !== null && event.target.closest('button') === null) element.focus({ preventScroll: true })
	}
	const handleKey = (event: KeyboardEvent) => {
		if (event.target === element && !event.altKey) frame.keydown(event)
	}
	element.addEventListener('pointerdown', focusFromTitlebar)
	element.addEventListener('keydown', handleKey)
	return () => {
		element.removeEventListener('pointerdown', focusFromTitlebar)
		element.removeEventListener('keydown', handleKey)
	}
}

export function focusWindow(id: string): void {
	const managed = desk.get(id)
	if (managed === undefined) return
	windowDesk.focus(id)
	requestAnimationFrame(() => {
		const element = document.getElementById(managed.frame.id)
		if (element !== null && !element.contains(document.activeElement)) element.focus({ preventScroll: true })
	})
}
