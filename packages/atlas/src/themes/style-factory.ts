import { StylePreset } from '@lotexiu/typescript'
import type { TPresetAdjustment } from '@lotexiu/typescript'
import type { TStyleInfo, TStyleSpec } from './types'

const STANDARD_ADJUSTMENTS: readonly TPresetAdjustment[] = ['roundness', 'density', 'animated']
const DEFAULT_ROUNDNESS = 0.5
const MAXIMUM_RADIUS_PIXELS = 16

function createDeskStyle(spec: TStyleSpec) {
	const info: TStyleInfo = { id: spec.id, label: spec.label, description: spec.description, inspiration: spec.inspiration, backdrop: spec.backdrop, frame: spec.frame }
	const preset = new StylePreset({
		name: spec.id,
		accent: spec.seed,
		accentLabel: 'Cor de destaque',
		surfaces: spec.neutralChroma,
		tones: spec.tones,
		components: info,
		omitAdjustments: STANDARD_ADJUSTMENTS.filter((identifier) => !(identifier in spec.adjustments)),
		adjustments: spec.adjustments,
		tokens: ({ mode, roles, adjustments, color }) => {
			const { roundness = DEFAULT_ROUNDNESS, animated = true } = adjustments as { roundness?: number; animated?: boolean }
			const decorated = spec.decorate({ mode, roles, color, animated, roundness })
			const blur = String(decorated.blur ?? '0px')
			return { radius: `${Math.round(MAXIMUM_RADIUS_PIXELS * roundness)}px`, ...decorated, 'backdrop-blur': blur === '0px' ? 'none' : `blur(${blur})` }
		},
	})
	return { style: preset.style, preset }
}

export { createDeskStyle }
