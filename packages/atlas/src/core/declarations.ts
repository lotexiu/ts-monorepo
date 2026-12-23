export const STORAGE_KEYS = {
	STYLE: 'atlas.style',
	MODE: 'atlas.mode',
	SEED: 'atlas.seed',
	ADJUSTMENTS: 'atlas.style-adjustments',
	LEGACY_ADJUSTMENTS: 'atlas.adjustments',
	EFFECT: 'atlas.effect',
	METRICS_REFRESH: 'atlas.metrics-refresh',
	WALLPAPER: 'atlas.wallpaper',
} as const

export const FRAME_SAMPLES_KEPT = 180

export const LIVE_BLUR_WINDOWS = 3

export const METRICS_REFRESH_CHOICES = [
	{ value: '0', label: 'A cada quadro', milliseconds: 0 },
	{ value: '50', label: '50 ms (20 por segundo)', milliseconds: 50 },
	{ value: '100', label: '100 ms (10 por segundo)', milliseconds: 100 },
	{ value: '250', label: '250 ms (4 por segundo)', milliseconds: 250 },
	{ value: '500', label: '500 ms (2 por segundo)', milliseconds: 500 },
	{ value: '1000', label: '1 s', milliseconds: 1000 },
] as const

export const DEFAULT_METRICS_REFRESH = '100'

export const WALLPAPER_DEFAULTS = {
	DIM: 0.25,
	BLUR: 0,
	FIT: 'cover',
	COLOR_COUNT: 7,
	ANALYSIS_SIDE: 64,
	ANALYSIS_TIMEOUT_MILLISECONDS: 8000,
	VIDEO_FRAME_POSITIONS: [0.1, 0.5, 0.9],
} as const

export const WALLPAPER_DATABASE = { NAME: 'atlas-desk', STORE: 'blobs', CURRENT_KEY: 'wallpaper' } as const
