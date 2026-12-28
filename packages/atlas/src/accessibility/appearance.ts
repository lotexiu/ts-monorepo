import { computed, Signal } from '@lotexiu/typescript'
import { deskTheme } from '../themes/engine'
import { highContrast, largeTargets, plainFont, solidSurfaces, strongFocus, textScale, textSpacing } from './preferences'

const MARKS = {
	'data-high-contrast': highContrast,
	'data-solid-surfaces': computed(() => solidSurfaces() || highContrast()),
	'data-text-spacing': textSpacing,
	'data-plain-font': plainFont,
	'data-strong-focus': strongFocus,
	'data-large-targets': largeTargets,
} as const

const marked = computed(() => Object.entries(MARKS).filter(([, isOn]) => isOn()).map(([mark]) => mark))

function followContrast(): () => void {
	let chosen = Signal.untracked(deskTheme.contrast)
	const apply = () => {
		if (highContrast()) {
			chosen = Signal.untracked(deskTheme.contrast)
			deskTheme.contrast.set(1)
		} else deskTheme.contrast.set(chosen)
	}
	if (highContrast()) apply()
	return highContrast.subscribe(apply)
}

export function applyAppearance(): () => void {
	const root = document.documentElement
	const applyMarks = () => Object.keys(MARKS).forEach((mark) => root.toggleAttribute(mark, marked().includes(mark)))
	const applyScale = () => root.style.setProperty('--text-scale', String(textScale()))
	applyMarks()
	applyScale()
	const stops = [marked.subscribe(applyMarks), textScale.subscribe(applyScale), followContrast()]
	return () => stops.forEach((stop) => stop())
}
