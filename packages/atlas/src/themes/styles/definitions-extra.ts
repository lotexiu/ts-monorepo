import { COMMON_ADJUSTMENTS, FRONT_BLUR_ONLY, ROUNDNESS, SUPPORTED_REFRACTION } from '../adjustments'
import { createDeskStyle } from '../style-factory'

export const OCEAN = createDeskStyle({
	id: 'ocean',
	label: 'Oceano',
	description: 'Raios de luz atravessam a água, algas balançam e um cardume foge do cursor. Janelas como vidro submerso.',
	inspiration: 'Frutiger Aero, aquários',
	seed: '#1fb5d6',
	neutralChroma: 0.05,
	tones: { background: { dark: 10, light: 92 }, surface: { dark: 18, light: 98 }, raised: { dark: 26, light: 100 }, outline: { dark: 40, light: 78 }, accent: { dark: 74, light: 44 }, onBackground: { dark: 96, light: 12 }, onSurface: { dark: 95, light: 12 }, muted: { dark: 74, light: 42 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS, ...FRONT_BLUR_ONLY },
	decorate: ({ color }) => ({
		'window-bg': `linear-gradient(160deg, ${color('surface', 0.62)}, ${color('surface', 0.4)})`,
		'titlebar-bg': `linear-gradient(180deg, ${color('accent', 0.35)}, ${color('accent', 0.08)})`,
		'window-border': `1px solid ${color('onSurface', 0.3)}`,
		'window-shadow': '0 12px 40px rgba(0, 30, 60, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
		'window-shadow-active': '0 18px 60px rgba(0, 40, 80, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
		blur: '16px',
		'taskbar-bg': color('surface', 0.55),
		'card-bg': color('raised', 0.45),
		'control-bg': color('raised', 0.55),
		font: "'Segoe UI', 'Trebuchet MS', system-ui, sans-serif",
	}),
	backdrop: 'ocean',
})

export const SPACE = createDeskStyle({
	id: 'space',
	label: 'Constelação',
	description: 'Constelações de verdade se desenham estrela por estrela sobre nebulosas. O cursor liga estrelas próximas e o clique lança uma cadente.',
	inspiration: 'Observatórios, jogos de exploração espacial',
	seed: '#8aa7ff',
	neutralChroma: 0.045,
	tones: { background: { dark: 4, light: 90 }, surface: { dark: 9, light: 98 }, raised: { dark: 15, light: 100 }, outline: { dark: 30, light: 78 }, accent: { dark: 74, light: 46 }, onBackground: { dark: 96, light: 12 }, onSurface: { dark: 94, light: 14 }, muted: { dark: 70, light: 42 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS, ...FRONT_BLUR_ONLY },
	decorate: ({ color }) => ({
		'window-bg': color('surface', 0.78),
		'titlebar-bg': `linear-gradient(90deg, ${color('accent', 0.22)}, transparent)`,
		'window-border': `1px solid ${color('accent', 0.35)}`,
		'window-shadow': `0 0 0 1px ${color('accent', 0.1)}, 0 20px 60px rgba(0, 0, 0, 0.6)`,
		'window-shadow-active': `0 0 0 1px ${color('accent', 0.6)}, 0 0 40px ${color('accent', 0.25)}, 0 24px 70px rgba(0, 0, 0, 0.7)`,
		blur: '10px',
		'taskbar-bg': color('surface', 0.8),
		'card-bg': color('raised', 0.6),
		'control-bg': color('raised', 0.7),
		font: "'Exo 2', 'Segoe UI', system-ui, sans-serif",
	}),
	backdrop: 'space',
})

export const SAKURA = createDeskStyle({
	id: 'sakura',
	label: 'Sakura',
	description: 'Cerejeira em flor diante do monte Fuji; as pétalas giram no ar e o cursor sopra as que estão perto.',
	inspiration: 'Primavera japonesa, apps de bem-estar',
	seed: '#f06292',
	neutralChroma: 0.03,
	tones: { background: { dark: 12, light: 96 }, surface: { dark: 18, light: 100 }, raised: { dark: 24, light: 98 }, outline: { dark: 34, light: 88 }, accent: { dark: 76, light: 48 }, onBackground: { dark: 96, light: 14 }, onSurface: { dark: 95, light: 14 }, muted: { dark: 74, light: 42 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS, ...FRONT_BLUR_ONLY },
	decorate: ({ color }) => ({
		'window-bg': color('surface', 0.9),
		'titlebar-bg': `linear-gradient(90deg, ${color('accent', 0.28)}, ${color('accent', 0.04)})`,
		'window-border': `1px solid ${color('accent', 0.35)}`,
		'window-shadow': `0 10px 30px ${color('accent', 0.15)}`,
		'window-shadow-active': `0 16px 48px ${color('accent', 0.32)}`,
		blur: '8px',
		'taskbar-bg': color('surface', 0.88),
		'card-bg': color('raised', 0.8),
		'control-bg': color('raised', 0.9),
		font: "'Zen Maru Gothic', 'Nunito', system-ui, sans-serif",
	}),
	backdrop: 'sakura',
})

export const CLAY = createDeskStyle({
	id: 'clay',
	label: 'Argila',
	description: 'Tudo em relevo suave, sem bordas: botões que afundam ao clicar e campos escavados.',
	inspiration: 'Neumorfismo, interfaces táteis',
	seed: '#6c8cff',
	neutralChroma: 0.02,
	tones: { background: { dark: 20, light: 92 }, surface: { dark: 20, light: 92 }, raised: { dark: 22, light: 94 }, outline: { dark: 26, light: 84 }, accent: { dark: 70, light: 52 }, onBackground: { dark: 92, light: 20 }, onSurface: { dark: 92, light: 18 }, muted: { dark: 66, light: 44 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS },
	decorate: ({ mode, color }) => {
		const light = mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.9)'
		const dark = mode === 'dark' ? 'rgba(0, 0, 0, 0.55)' : 'rgba(80, 90, 120, 0.28)'
		return {
			'window-bg': color('surface'),
			'titlebar-bg': 'transparent',
			'window-border': '0px solid transparent',
			'window-shadow': `10px 10px 24px ${dark}, -8px -8px 20px ${light}`,
			'window-shadow-active': `14px 14px 34px ${dark}, -10px -10px 26px ${light}`,
			blur: '0px',
			'taskbar-bg': color('surface'),
			'card-bg': color('surface'),
			'control-bg': color('surface'),
			font: "'Nunito', 'Quicksand', system-ui, sans-serif",
			'border-width': '0px',
			'neo-out': `5px 5px 12px ${dark}, -4px -4px 10px ${light}`,
			'neo-in': `inset 4px 4px 9px ${dark}, inset -3px -3px 8px ${light}`,
		}
	},
	backdrop: 'clay',
})

export const PIXEL = createDeskStyle({
	id: 'pixel',
	label: 'Pixel',
	description: 'Quatro tons de verde, cantos recortados em degraus e fundo xadrez que desliza em passos.',
	inspiration: 'Game Boy, jogos de 8 bits',
	seed: '#9bbc0f',
	neutralChroma: 0.09,
	tones: { background: { dark: 12, light: 80 }, surface: { dark: 22, light: 90 }, raised: { dark: 30, light: 95 }, outline: { dark: 60, light: 30 }, accent: { dark: 68, light: 36 }, onBackground: { dark: 86, light: 14 }, onSurface: { dark: 86, light: 12 }, muted: { dark: 64, light: 34 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface'),
		'titlebar-bg': color('accent'),
		'window-border': `4px solid ${color('outline')}`,
		'window-shadow': `4px 4px 0 ${color('outline', 0.6)}`,
		'window-shadow-active': `6px 6px 0 ${color('outline')}`,
		blur: '0px',
		'taskbar-bg': color('surface'),
		'card-bg': color('surface'),
		'control-bg': color('raised'),
		font: "'Press Start 2P', 'VT323', ui-monospace, monospace",
		'title-text': color('onAccent'),
		'border-width': '3px',
		'title-height': '32px',
	}),
	backdrop: 'pixel',
})

export const BLUEPRINT = createDeskStyle({
	id: 'blueprint',
	label: 'Planta',
	description: 'Papel azul de projeto: o compasso desenha círculos e polígonos em traço branco, sem parar.',
	inspiration: 'Plantas técnicas, CAD',
	seed: '#3b82f6',
	neutralChroma: 0.11,
	tones: { background: { dark: 24, light: 92 }, surface: { dark: 28, light: 98 }, raised: { dark: 34, light: 100 }, outline: { dark: 70, light: 36 }, accent: { dark: 92, light: 28 }, onBackground: { dark: 96, light: 8 }, onSurface: { dark: 96, light: 8 }, muted: { dark: 82, light: 34 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface', 0.94),
		'titlebar-bg': 'transparent',
		'window-border': `1px dashed ${color('onSurface', 0.7)}`,
		'window-shadow': `0 0 0 4px ${color('background', 0.4)}`,
		'window-shadow-active': `0 0 0 4px ${color('onSurface', 0.2)}`,
		blur: '0px',
		'taskbar-bg': color('surface'),
		'card-bg': color('surface', 0.6),
		'control-bg': color('raised', 0.7),
		font: "'IBM Plex Mono', 'Courier New', ui-monospace, monospace",
	}),
	backdrop: 'blueprint',
})

export const GLASS = createDeskStyle({
	id: 'glass',
	label: 'Vidro líquido',
	description: 'Vidro com refração nas bordas e cantos arredondados, aberração cromática, brilho especular que segue o cursor e luzes ao fundo. A refração usa filtros SVG (Chromium) e pode ser desligada em Temas.',
	inspiration: 'Liquid Glass (Apple), visionOS',
	seed: '#0a84ff',
	neutralChroma: 0.012,
	tones: { background: { dark: 10, light: 90 }, surface: { dark: 22, light: 98 }, raised: { dark: 34, light: 100 }, outline: { dark: 60, light: 74 }, accent: { dark: 66, light: 50 }, onBackground: { dark: 98, light: 12 }, onSurface: { dark: 98, light: 12 }, muted: { dark: 80, light: 40 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS, ...FRONT_BLUR_ONLY, ...SUPPORTED_REFRACTION },
	decorate: ({ mode, color, roundness }) => {
		const edge = mode === 'dark' ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.7)'
		return {
			'window-bg': color('surface', mode === 'dark' ? 0.32 : 0.44),
			'titlebar-bg': 'rgba(255, 255, 255, 0.06)',
			'window-border': `1px solid ${edge}`,
			'window-shadow': `inset 0 1px 0 ${edge}, 0 16px 36px rgba(0, 0, 0, 0.28)`,
			'window-shadow-active': `inset 0 1px 0 ${edge}, inset 0 0 0 1px rgba(255, 255, 255, 0.08), 0 20px 44px rgba(0, 0, 0, 0.38)`,
			blur: '2px',
			'glass-radius': `${Math.round(56 * roundness)}px`,
			'taskbar-bg': color('surface', mode === 'dark' ? 0.32 : 0.5),
			'card-bg': 'rgba(255, 255, 255, 0.07)',
			'control-bg': 'rgba(255, 255, 255, 0.1)',
			font: "-apple-system, 'SF Pro Text', 'Inter', system-ui, sans-serif",
			'glass-edge': edge,
		}
	},
	backdrop: 'glass',
})

export const EXTRA_STYLES = [GLASS, OCEAN, SPACE, SAKURA, CLAY, PIXEL, BLUEPRINT]
