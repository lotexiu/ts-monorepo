import { desk, isPinned, pinnedWindows, toggleOthers, windowDesk } from '../core/desk'
import type { TDeskWindow } from '../core/desk'
import { openContextMenu } from '../core/context-menu'
import { ShakeDetector } from '../core/windows/shake'
import { windowActions } from './actions'

const PRIMARY_BUTTON = 0
const TITLEBAR_SELECTOR = '[data-window-titlebar]'

function followShake(id: string): void {
	const detector = new ShakeDetector()
	const follow = (event: PointerEvent) => {
		if (detector.move(event.clientX, event.timeStamp)) toggleOthers(id)
	}
	const stop = new AbortController()
	window.addEventListener('pointermove', follow, { signal: stop.signal, passive: true })
	window.addEventListener('pointerup', () => stop.abort(), { signal: stop.signal })
	window.addEventListener('pointercancel', () => stop.abort(), { signal: stop.signal })
}

export function connectWindowElement(element: HTMLElement, managed: TDeskWindow): () => void {
	const { frame, id } = managed
	const focusFromTitlebar = (event: PointerEvent) => {
		if (event.button !== PRIMARY_BUTTON || !(event.target instanceof Element)) return
		if (event.target.closest(TITLEBAR_SELECTOR) === null || event.target.closest('button') !== null) return
		element.focus({ preventScroll: true })
		followShake(id)
	}
	const handleKey = (event: KeyboardEvent) => {
		if (event.target === element && !event.altKey) frame.keydown(event)
	}
	const openTitleMenu = (event: MouseEvent) => {
		if (event.target instanceof Element && event.target.closest(TITLEBAR_SELECTOR) !== null) openContextMenu(event, windowActions(managed))
	}
	const markPinned = () => element.toggleAttribute('data-pinned', isPinned(id))
	markPinned()
	const stopMarking = pinnedWindows.subscribe(markPinned)
	element.addEventListener('contextmenu', openTitleMenu)
	element.addEventListener('pointerdown', focusFromTitlebar)
	element.addEventListener('keydown', handleKey)
	return () => {
		stopMarking()
		element.removeEventListener('contextmenu', openTitleMenu)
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
