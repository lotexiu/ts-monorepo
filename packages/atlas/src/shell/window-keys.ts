import { windowDesk, windowSwitcher } from '../core/desk'
import { locked } from '../core/lock'
import type { TArrowKey } from '../core/windows/snap'
import { overviewDialog } from './overview'
import { focusWindow } from './window-element'

const OWN_ARROWS_SELECTOR = 'input, textarea, select, [contenteditable], [role="combobox"], [role="listbox"]'
const ARROWS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']

const isArrow = (key: string): key is TArrowKey => ARROWS.includes(key)

function commitSwitcher(): void {
	const id = windowSwitcher.finish()
	if (id !== undefined) focusWindow(id)
}

function handleWhileSwitching(event: KeyboardEvent): boolean {
	if (event.key === 'Escape') windowSwitcher.cancel()
	else if (event.key === 'Enter') commitSwitcher()
	else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') windowSwitcher.advance(1)
	else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') windowSwitcher.advance(-1)
	else return false
	return true
}

function handleShortcut(event: KeyboardEvent): boolean {
	if (!event.altKey || event.ctrlKey || event.metaKey) return false
	if (event.code === 'KeyW') {
		overviewDialog.toggle()
		return true
	}
	if (overviewDialog.value()) return false
	if (event.code === 'KeyQ') {
		windowSwitcher.advance(event.shiftKey ? -1 : 1)
		return true
	}
	const active = windowDesk.active()
	if (!isArrow(event.key) || active === undefined) return false
	if (event.target instanceof Element && event.target.closest(OWN_ARROWS_SELECTOR) !== null) return false
	windowDesk.placeByArrow(active.id, event.key)
	return true
}

export function installWindowKeys(): () => void {
	const handleKeyDown = (event: KeyboardEvent) => {
		if (locked()) return
		const handled = (windowSwitcher.open() && handleWhileSwitching(event)) || handleShortcut(event)
		if (!handled) return
		event.preventDefault()
		event.stopPropagation()
	}
	const handleKeyUp = (event: KeyboardEvent) => {
		if (event.key === 'Alt' && windowSwitcher.open()) commitSwitcher()
	}
	const cancel = () => windowSwitcher.cancel()
	window.addEventListener('keydown', handleKeyDown, true)
	window.addEventListener('keyup', handleKeyUp, true)
	window.addEventListener('blur', cancel)
	return () => {
		window.removeEventListener('keydown', handleKeyDown, true)
		window.removeEventListener('keyup', handleKeyUp, true)
		window.removeEventListener('blur', cancel)
	}
}
