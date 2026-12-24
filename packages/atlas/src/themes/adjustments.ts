import { glassRefracts } from './glass/support'

const prefersReducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const ROUNDNESS = {
	roundness: { kind: 'range', label: 'Arredondamento', default: 0.5, min: 0, max: 1, step: 0.05 },
} as const

export const COMMON_ADJUSTMENTS = {
	density: {
		kind: 'choice',
		label: 'Densidade',
		default: 'comfortable',
		options: ['compact', 'comfortable'],
		optionLabels: { compact: 'Compacta', comfortable: 'Confortável' },
		control: 'radio',
	},
	animated: { kind: 'toggle', label: 'Animações e fundo animado', default: !prefersReducedMotion },
} as const

export const FRONT_BLUR_ONLY = {
	frontBlurOnly: { kind: 'toggle', label: 'Desfoque só nas janelas da frente (mais leve)', default: false },
} as const

const REFRACTION = {
	refraction: { kind: 'toggle', label: 'Refração e aberração cromática', default: true },
} as const

export const SUPPORTED_REFRACTION: Partial<typeof REFRACTION> = glassRefracts ? REFRACTION : {}
