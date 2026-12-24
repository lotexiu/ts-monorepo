import { computed } from '@lotexiu/typescript'
import type { TCanvasSettings } from '@lotexiu/dom'
import { accentLookOf, chosenAccent } from '../themes/accent'
import { currentStyleInfo, deskTheme } from '../themes/engine'

function settingsFor(accent: string | undefined): TCanvasSettings {
	const look = accentLookOf(accent, currentStyleInfo().seed)
	const mode = deskTheme.mode()
	return look === undefined ? { mode } : { mode, accentHue: look.hue, accentStrength: look.strength }
}

export const backdropSettings = computed(() => settingsFor(chosenAccent.debounced()))

export const currentBackdropSettings = (): TCanvasSettings => settingsFor(chosenAccent())
