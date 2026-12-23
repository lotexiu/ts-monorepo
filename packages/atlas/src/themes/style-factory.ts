import { StylePreset, ThemeStyle } from '@lotexiu/typescript'
import type { TStyleInfo, TStyleSpec } from './types'

const DEFAULT_ROUNDNESS = 0.5
const PRESET_ROUNDNESS_AT_MAXIMUM = 2

function createDeskStyle(spec: TStyleSpec) {
	const info: TStyleInfo = { id: spec.id, label: spec.label, description: spec.description, inspiration: spec.inspiration, backdrop: spec.backdrop, frame: spec.frame }
	const preset = new StylePreset({
		name: spec.id,
		accent: spec.seed,
		accentLabel: 'Cor de destaque',
		surfaces: spec.neutralChroma,
		tones: spec.tones,
		components: info,
		tokens: ({ mode, roles, adjustments, color }) => {
			const decorated = spec.decorate({ mode, roles, color, animated: adjustments.animated, roundness: adjustments.roundness / PRESET_ROUNDNESS_AT_MAXIMUM })
			const blur = String(decorated.blur ?? '0px')
			return { ...decorated, 'backdrop-blur': blur === '0px' ? 'none' : `blur(${blur})` }
		},
	})
	const { name, palettes, roles, components, metric, tokens } = preset.style
	const style = new ThemeStyle({
		name,
		palettes,
		roles,
		components,
		metric,
		adjustments: spec.adjustments,
		tokens: (context) => {
			const { roundness = DEFAULT_ROUNDNESS, density = 'comfortable', animated = true } = context.adjustments as { roundness?: number; density?: 'compact' | 'comfortable'; animated?: boolean }
			return tokens({ ...context, adjustments: { roundness: roundness * PRESET_ROUNDNESS_AT_MAXIMUM, density, animated } })
		},
	})
	return { style, preset }
}

export { createDeskStyle }
