import { FocusUtils } from '@lotexiu/dom'
import { windowDesk } from '../core/desk'

type TRegion = { readonly name: string; readonly find: () => HTMLElement | null }

const REGIONS: readonly TRegion[] = [
	{ name: 'window', find: () => { const active = windowDesk.active(); return active === undefined ? null : document.getElementById(active.frame.id) } },
	{ name: 'taskbar', find: () => document.querySelector<HTMLElement>('.taskbar') },
	{ name: 'desktop', find: () => document.querySelector<HTMLElement>('.desk-surface') },
]

const lastFocused = new Map<string, HTMLElement>()

function rememberFocus(event: FocusEvent): void {
	if (!(event.target instanceof HTMLElement)) return
	const target = event.target
	const region = REGIONS.find(({ find }) => find()?.contains(target))
	if (region !== undefined) lastFocused.set(region.name, target)
}

function enter({ name, find }: TRegion): boolean {
	const element = find()
	if (element === null || !(element.checkVisibility?.() ?? true)) return false
	const remembered = lastFocused.get(name)
	const target = remembered !== undefined && element.contains(remembered) ? remembered : name === 'window' ? element : FocusUtils.tabbables(element)[0]
	target?.focus({ preventScroll: true })
	return target !== undefined && document.activeElement === target
}

export function moveToRegion(step: 1 | -1): void {
	const current = REGIONS.findIndex(({ find }) => find()?.contains(document.activeElement))
	const start = current === -1 ? (step === 1 ? -1 : 0) : current
	for (let distance = 1; distance <= REGIONS.length; distance += 1) {
		const index = (start + step * distance + REGIONS.length * 2) % REGIONS.length
		if (enter(REGIONS[index])) return
	}
}

export function installRegions(): () => void {
	document.addEventListener('focusin', rememberFocus)
	return () => document.removeEventListener('focusin', rememberFocus)
}
