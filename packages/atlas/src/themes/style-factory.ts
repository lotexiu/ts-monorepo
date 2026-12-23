import { StylePreset } from '@lotexiu/typescript'
import type { TStyleInfo, TStyleSpec } from './types'

const ADJUSTMENTS = {
	roundness: { kind: 'range', label: 'Arredondamento', default: 1, min: 0, max: 2, step: 0.25 },
	density: {
		kind: 'choice',
		label: 'Densidade',
		default: 'comfortable',
		options: ['compact', 'comfortable'],
		optionLabels: { compact: 'Compacta', comfortable: 'Confortável' },
		control: 'radio',
	},
	animated: { kind: 'toggle', label: 'Animações e fundo animado', default: true },
	refraction: { kind: 'toggle', label: 'Refração e aberração cromática (vidro)', default: true },
} as const

function createDeskStyle(spec: TStyleSpec) {
	const info: TStyleInfo = { id: spec.id, label: spec.label, description: spec.description, inspiration: spec.inspiration, backdrop: spec.backdrop, frame: spec.frame }
	const preset = new StylePreset({
		name: spec.id,
		accent: spec.seed,
		accentLabel: 'Cor de destaque',
		surfaces: spec.neutralChroma,
		tones: spec.tones,
		components: info,
		adjustments: ADJUSTMENTS,
		tokens: ({ mode, roles, adjustments, color }) => {
			const decorated = spec.decorate({ mode, roles, color, animated: adjustments.animated, roundness: adjustments.roundness })
			const blur = String(decorated.blur ?? '0px')
			return { ...decorated, 'backdrop-blur': blur === '0px' ? 'none' : `blur(${blur})` }
		},
	})
	return { style: preset.style, preset }
}

export { createDeskStyle }
