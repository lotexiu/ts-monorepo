export const LIMITS = {
	frequency: { minimum: 20, maximum: 20000 },
	storedFrequency: { minimum: 10, maximum: 22000 },
	gain: { minimum: -24, maximum: 24 },
	quality: { minimum: 0, maximum: 100 },
	sliderQuality: { minimum: 0, maximum: 20 },
	width: { minimum: 0.1, maximum: 12 },
	preamp: { minimum: -24, maximum: 12 },
	slope: { minimum: 1, maximum: 4 },
	bands: 32,
} as const

export const DEFAULT_VOLUME = 1

export const SPECTRUM_RATES = [60, 30, 15]

export const clamp = (value: number, { minimum, maximum }: { readonly minimum: number; readonly maximum: number }) => Math.min(maximum, Math.max(minimum, value))
