import { windowDesk, windowSwitcher } from '../core/desk'
import { locked } from '../system/phase'
import { handleGestureKey } from './keyboard-gesture'
import { overviewDialog } from './overview'
import { focusWindow } from './window-element'

const TEXT_SELECTOR = 'input, textarea, [contenteditable]'
const OWN_VERTICAL_ARROWS_SELECTOR = 'select, [role="combobox"], [role="listbox"]'
const TASK_SELECTOR = '.taskbar-tasks .task'
const HORIZONTAL_ARROWS: readonly string[] = ['ArrowLeft', 'ArrowRight']
const VERTICAL_ARROWS: readonly string[] = ['ArrowUp', 'ArrowDown']
const optionKeyTypesText = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac OS X')

const cameFrom = ({ target }: KeyboardEvent, selector: string): boolean => target instanceof Element && target.closest(selector) !== null

const deskIsCovered = (): boolean => locked() || [...document.querySelectorAll('[aria-modal="true"]')].some((element) => element.id !== overviewDialog.contentId)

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

function shortcutFor(event: KeyboardEvent): (() => void) | undefined {
	if (!event.altKey || event.ctrlKey || event.metaKey) return undefined
	if (optionKeyTypesText && cameFrom(event, TEXT_SELECTOR)) return undefined
	const whileOverviewIsClosed = (run: () => void) => () => {
		if (!overviewDialog.value()) run()
	}
	if (event.code === 'KeyQ') return whileOverviewIsClosed(() => windowSwitcher.advance(event.shiftKey ? -1 : 1))
	const isVertical = VERTICAL_ARROWS.includes(event.key)
	if (!isVertical && !HORIZONTAL_ARROWS.includes(event.key)) return undefined
	if (event.shiftKey && cameFrom(event, TASK_SELECTOR)) return undefined
	if (isVertical && cameFrom(event, OWN_VERTICAL_ARROWS_SELECTOR)) return undefined
	return whileOverviewIsClosed(() => windowDesk.active()?.frame.placeByKey(event.key))
}

function handleShortcut(event: KeyboardEvent): boolean {
	const shortcut = shortcutFor(event)
	if (shortcut === undefined) return false
	if (!deskIsCovered()) shortcut()
	return true
}

export function installWindowKeys(): () => void {
	const handleKeyDown = (event: KeyboardEvent) => {
		const handled = (!locked() && handleGestureKey(event)) || (!locked() && windowSwitcher.open() && handleWhileSwitching(event)) || handleShortcut(event)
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
