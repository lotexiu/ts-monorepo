import { COMMON_ADJUSTMENTS, FRONT_BLUR_ONLY, ROUNDNESS } from '../adjustments'
import { createDeskStyle } from '../style-factory'
import { EXTRA_STYLES } from './definitions-extra'
import { CUTOUT, SKETCH } from './definitions-paper'
import { SCENIC_STYLES } from './definitions-scenic'

export const AURORA = createDeskStyle({
	id: 'aurora',
	label: 'Aurora',
	description: 'Vidro fosco sobre luzes que se movem devagar. Janelas translúcidas com desfoque.',
	inspiration: 'Liquid glass, Windows Acrylic',
	seed: '#7c5cff',
	neutralChroma: 0.03,
	tones: { background: { dark: 8, light: 94 }, surface: { dark: 16, light: 99 }, raised: { dark: 24, light: 100 }, outline: { dark: 34, light: 80 }, accent: { dark: 72, light: 46 }, onBackground: { dark: 96, light: 12 }, onSurface: { dark: 94, light: 14 }, muted: { dark: 70, light: 40 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS, ...FRONT_BLUR_ONLY },
	decorate: ({ color }) => ({
		'window-bg': color('surface', 0.5),
		'titlebar-bg': color('raised', 0.35),
		'window-border': `1px solid ${color('onSurface', 0.16)}`,
		'window-shadow': '0 24px 70px rgba(4, 6, 30, 0.45)',
		'window-shadow-active': '0 30px 90px rgba(4, 6, 30, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.1)',
		blur: '26px',
		'taskbar-bg': color('surface', 0.45),
		'card-bg': color('raised', 0.4),
		'control-bg': color('raised', 0.5),
		font: "'Inter', system-ui, sans-serif",
	}),
	backdrop: 'aurora',
})

export const TERMINAL = createDeskStyle({
	id: 'terminal',
	label: 'Terminal',
	description: 'Fósforo verde, linhas de varredura e chuva de caracteres. Tudo em fonte monoespaçada.',
	inspiration: 'CRT, Matrix, BBS',
	seed: '#27d65a',
	neutralChroma: 0.04,
	tones: { background: { dark: 4, light: 92 }, surface: { dark: 8, light: 97 }, raised: { dark: 13, light: 100 }, outline: { dark: 28, light: 70 }, accent: { dark: 78, light: 34 }, onBackground: { dark: 86, light: 14 }, onSurface: { dark: 86, light: 14 }, muted: { dark: 62, light: 38 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface', 0.92),
		'titlebar-bg': color('raised'),
		'window-border': `1px solid ${color('accent', 0.7)}`,
		'window-shadow': `0 0 0 1px ${color('accent', 0.2)}, 0 0 24px ${color('accent', 0.18)}`,
		'window-shadow-active': `0 0 0 1px ${color('accent', 0.7)}, 0 0 38px ${color('accent', 0.35)}`,
		blur: '0px',
		'taskbar-bg': color('surface'),
		'card-bg': color('surface', 0.9),
		'control-bg': color('raised'),
		font: "'JetBrains Mono', 'Fira Code', ui-monospace, monospace",
		'title-height': '32px',
	}),
	backdrop: 'terminal',
})

export const PAPER = createDeskStyle({
	id: 'paper',
	label: 'Papel',
	description: 'Claro, calmo e sem ruído. Sombras suaves e pontilhado discreto, como um caderno.',
	inspiration: 'Notion, Things, cadernos pontilhados',
	seed: '#d9822b',
	neutralChroma: 0.012,
	tones: { background: { dark: 14, light: 95 }, surface: { dark: 18, light: 100 }, raised: { dark: 22, light: 98 }, outline: { dark: 30, light: 86 }, accent: { dark: 72, light: 50 }, onBackground: { dark: 94, light: 16 }, onSurface: { dark: 94, light: 14 }, muted: { dark: 66, light: 44 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS },
	decorate: ({ color }) => ({
		'window-bg': color('surface'),
		'titlebar-bg': color('surface'),
		'window-border': `1px solid ${color('outline', 0.9)}`,
		'window-shadow': '0 1px 2px rgba(0, 0, 0, 0.08), 0 6px 18px rgba(0, 0, 0, 0.08)',
		'window-shadow-active': '0 2px 4px rgba(0, 0, 0, 0.1), 0 14px 36px rgba(0, 0, 0, 0.16)',
		blur: '0px',
		'taskbar-bg': color('surface', 0.94),
		'card-bg': color('surface'),
		'control-bg': color('raised'),
		font: "'Georgia', 'Iowan Old Style', serif",
	}),
	backdrop: 'paper',
})

export const NEON = createDeskStyle({
	id: 'neon',
	label: 'Neon',
	description: 'Noite de cidade futurista: contornos que brilham e uma grade em perspectiva.',
	inspiration: 'Synthwave, Cyberpunk',
	seed: '#ff2bd6',
	neutralChroma: 0.05,
	tones: { background: { dark: 6, light: 92 }, surface: { dark: 11, light: 98 }, raised: { dark: 16, light: 100 }, outline: { dark: 30, light: 76 }, accent: { dark: 70, light: 48 }, onBackground: { dark: 96, light: 12 }, onSurface: { dark: 94, light: 12 }, muted: { dark: 72, light: 40 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS, ...FRONT_BLUR_ONLY },
	decorate: ({ color }) => ({
		'window-bg': color('surface', 0.82),
		'titlebar-bg': `linear-gradient(90deg, ${color('accent', 0.35)}, ${color('accent', 0.05)})`,
		'window-border': `1px solid ${color('accent')}`,
		'window-shadow': `0 0 18px ${color('accent', 0.35)}, inset 0 0 18px ${color('accent', 0.08)}`,
		'window-shadow-active': `0 0 34px ${color('accent', 0.75)}, inset 0 0 22px ${color('accent', 0.14)}`,
		blur: '6px',
		'taskbar-bg': color('surface', 0.8),
		'card-bg': color('surface', 0.7),
		'control-bg': color('raised', 0.8),
		font: "'Rajdhani', 'Orbitron', system-ui, sans-serif",
		glow: `0 0 14px ${color('accent', 0.7)}`,
	}),
	backdrop: 'neon',
})

export const BRUTAL = createDeskStyle({
	id: 'brutal',
	label: 'Brutalista',
	description: 'Bordas grossas, sombras duras e cores chapadas. Sem sutileza, de propósito.',
	inspiration: 'Neo-brutalismo, Gumroad',
	seed: '#ff5a36',
	neutralChroma: 0.01,
	tones: { background: { dark: 20, light: 88 }, surface: { dark: 14, light: 100 }, raised: { dark: 26, light: 94 }, outline: { dark: 96, light: 8 }, accent: { dark: 66, light: 62 }, onBackground: { dark: 98, light: 8 }, onSurface: { dark: 98, light: 8 }, muted: { dark: 78, light: 34 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS },
	decorate: ({ color }) => ({
		'window-bg': color('surface'),
		'titlebar-bg': color('accent'),
		'window-border': `3px solid ${color('outline')}`,
		'window-shadow': `6px 6px 0 ${color('outline')}`,
		'window-shadow-active': `10px 10px 0 ${color('outline')}`,
		blur: '0px',
		'taskbar-bg': color('surface'),
		'card-bg': color('surface'),
		'control-bg': color('raised'),
		font: "'Space Grotesk', 'Archivo', system-ui, sans-serif",
		'title-text': color('onAccent'),
		'border-width': '3px',
	}),
	backdrop: 'brutal',
})

export const RETRO = createDeskStyle({
	id: 'retro',
	label: 'Retrô 95',
	description: 'Janelas com relevo, barra de título em degradê e área de trabalho verde-água.',
	inspiration: 'Windows 95, Mac OS clássico',
	seed: '#1a6f78',
	neutralChroma: 0.004,
	tones: { background: { dark: 34, light: 52 }, surface: { dark: 72, light: 82 }, raised: { dark: 80, light: 88 }, outline: { dark: 30, light: 36 }, accent: { dark: 38, light: 34 }, onBackground: { dark: 98, light: 98 }, onSurface: { dark: 10, light: 10 }, muted: { dark: 30, light: 34 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface'),
		'titlebar-bg': `linear-gradient(90deg, ${color('accent')}, ${color('accent', 0.6)})`,
		'window-border': `2px solid ${color('outline')}`,
		'window-shadow': '2px 2px 0 rgba(0, 0, 0, 0.5)',
		'window-shadow-active': '3px 3px 0 rgba(0, 0, 0, 0.6)',
		blur: '0px',
		'taskbar-bg': color('surface'),
		'card-bg': color('surface'),
		'control-bg': color('raised'),
		font: "'Tahoma', 'MS Sans Serif', 'Segoe UI', sans-serif",
		'title-text': '#ffffff',
		'title-height': '26px',
	}),
	backdrop: 'retro',
})

export const DESK_STYLES = [AURORA, TERMINAL, PAPER, NEON, BRUTAL, RETRO, ...EXTRA_STYLES, SKETCH, CUTOUT, ...SCENIC_STYLES]
