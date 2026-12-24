import { StylePreset } from '@lotexiu/typescript'
import { accentVariables } from './accent'
import type { TStyleInfo, TStyleSpec } from './types'

const DEFAULT_ROUNDNESS = 0.5
const MAXIMUM_RADIUS_PIXELS = 16

function createDeskStyle(spec: TStyleSpec) {
	const info: TStyleInfo = { id: spec.id, seed: spec.seed, label: spec.label, description: spec.description, inspiration: spec.inspiration, backdrop: spec.backdrop, frame: spec.frame }
	const preset = new StylePreset({
		name: spec.id,
		accent: spec.seed,
		accentLabel: 'Cor de destaque',
		surfaces: spec.neutralChroma,
		tones: spec.tones,
		components: info,
		adjustments: () => spec.adjustments,
		tokens: ({ mode, roles, adjustments, color }) => {
			const { roundness = DEFAULT_ROUNDNESS, animated = true } = adjustments as { roundness?: number; animated?: boolean }
			const decorated = spec.decorate({ mode, roles, color, animated, roundness })
			const blur = String(decorated.blur ?? '0px')
			return { ...accentVariables(spec.seed, spec.anchor), radius: `${Math.round(MAXIMUM_RADIUS_PIXELS * roundness)}px`, ...decorated, 'backdrop-blur': blur === '0px' ? 'none' : `blur(${blur})` }
		},
	})
	return { style: preset.style, preset }
}

export { createDeskStyle }
