import { desk, isPinned, pinnedWindows, toggleOthers, windowDesk } from '../core/desk'
import type { TDeskWindow } from '../core/desk'
import { openContextMenu } from '../core/context-menu'
import { ShakeDetector } from '../core/windows/shake'
import { windowActions } from './actions'
import { keyboardGesture } from './keyboard-gesture'
import type { TKeyboardGesture } from './keyboard-gesture'

const PRIMARY_BUTTON = 0
const KEYS_OF_THE_WINDOW: readonly string[] = ['Tab', 'Shift', 'Control', 'Meta', 'Alt']
const GESTURE_HINTS: Readonly<Record<TKeyboardGesture['kind'], string>> = { move: 'Setas movem · Enter confirma · Esc desfaz', resize: 'Setas redimensionam · Enter confirma · Esc desfaz' }
const SCROLL_BY_KEY: Readonly<Record<string, number>> = { ArrowUp: -60, ArrowDown: 60, PageUp: -400, PageDown: 400, Home: -1e6, End: 1e6 }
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

const scrolls = (candidate: HTMLElement): boolean => candidate.scrollHeight > candidate.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(candidate).overflowY)

function scrollerOf(element: HTMLElement): HTMLElement | undefined {
	const body = element.querySelector<HTMLElement>('.window-body')
	return body === null ? undefined : [body, ...body.querySelectorAll<HTMLElement>('*')].find(scrolls)
}

function passKeyToApp(element: HTMLElement, event: KeyboardEvent): void {
	if (event.altKey || KEYS_OF_THE_WINDOW.includes(event.key)) return
	const receiver = element.querySelector<HTMLElement>('[data-window-keys]')
	if (receiver !== null) {
		receiver.focus({ preventScroll: true })
		if (receiver.matches('input, textarea')) return
		const { key, code, shiftKey, ctrlKey, metaKey, repeat } = event
		const passed = new KeyboardEvent('keydown', { key, code, shiftKey, ctrlKey, metaKey, repeat, bubbles: true, cancelable: true })
		if (!receiver.dispatchEvent(passed)) event.preventDefault()
		return
	}
	const distance = SCROLL_BY_KEY[event.key]
	if (distance === undefined || event.ctrlKey || event.metaKey) return
	event.preventDefault()
	scrollerOf(element)?.scrollBy({ top: distance, behavior: 'smooth' })
}

export function connectWindowElement(element: HTMLElement, managed: TDeskWindow): () => void {
	const { id } = managed
	const focusFromTitlebar = (event: PointerEvent) => {
		if (event.button !== PRIMARY_BUTTON || !(event.target instanceof Element)) return
		if (event.target.closest(TITLEBAR_SELECTOR) === null || event.target.closest('button') !== null) return
		element.focus({ preventScroll: true })
		followShake(id)
	}
	const handleKey = (event: KeyboardEvent) => {
		if (event.target === element && !event.defaultPrevented) passKeyToApp(element, event)
	}
	const openTitleMenu = (event: MouseEvent) => {
		if (event.target instanceof Element && event.target.closest(TITLEBAR_SELECTOR) !== null) openContextMenu(event, windowActions(managed))
	}
	const markGesture = () => {
		const gesture = keyboardGesture()
		if (gesture?.id === id) {
			element.dataset.keyboardGesture = gesture.kind
			element.setAttribute('aria-description', GESTURE_HINTS[gesture.kind])
			return
		}
		delete element.dataset.keyboardGesture
		element.removeAttribute('aria-description')
	}
	const markPinned = () => element.toggleAttribute('data-pinned', isPinned(id))
	markPinned()
	const stops = [pinnedWindows.subscribe(markPinned), keyboardGesture.subscribe(markGesture)]
	element.addEventListener('contextmenu', openTitleMenu)
	element.addEventListener('pointerdown', focusFromTitlebar)
	element.addEventListener('keydown', handleKey)
	return () => {
		stops.forEach((stop) => stop())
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
