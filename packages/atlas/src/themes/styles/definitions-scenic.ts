import { COMMON_ADJUSTMENTS, FRONT_BLUR_ONLY, ROUNDNESS } from '../adjustments'
import { followAccent } from '../accent'
import { createDeskStyle } from '../style-factory'

export const RAIN = createDeskStyle({
	id: 'rain',
	label: 'Chuva',
	description: 'Gotas escorrem pelo vidro embaçado e cada uma mostra a cidade de cabeça para baixo. Clique para soltar uma gota.',
	inspiration: 'Noites de lo-fi, fotografia com bokeh',
	seed: '#ffb054',
	neutralChroma: 0.007,
	tones: { background: { dark: 10, light: 88 }, surface: { dark: 14, light: 98 }, raised: { dark: 22, light: 100 }, outline: { dark: 42, light: 72 }, accent: { dark: 80, light: 44 }, onBackground: { dark: 96, light: 12 }, onSurface: { dark: 95, light: 12 }, muted: { dark: 74, light: 38 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS, ...FRONT_BLUR_ONLY },
	decorate: ({ mode, color }) => {
		const edge = mode === 'dark' ? 'rgba(200, 224, 255, 0.2)' : 'rgba(255, 255, 255, 0.85)'
		return {
			'window-bg': `linear-gradient(170deg, ${color('surface', mode === 'dark' ? 0.66 : 0.7)}, ${color('surface', mode === 'dark' ? 0.8 : 0.82)})`,
			'titlebar-bg': 'transparent',
			'window-border': `1px solid ${edge}`,
			'window-shadow': `0 14px 40px rgba(4, 10, 24, 0.35), inset 0 1px 0 ${edge}`,
			'window-shadow-active': `0 22px 64px rgba(4, 10, 24, 0.55), inset 0 1px 0 ${edge}`,
			blur: '14px',
			'taskbar-bg': color('surface', 0.62),
			'card-bg': color('raised', 0.46),
			'control-bg': color('raised', 0.6),
			font: "'Outfit', 'Inter', system-ui, sans-serif",
			'wet-edge': edge,
		}
	},
	backdrop: 'rain',
})

export const FOREST = createDeskStyle({
	id: 'forest',
	label: 'Vaga-lumes',
	description: 'Clareira com névoa entre pinheiros. Os vaga-lumes vêm até o cursor e se espalham com o clique; no modo claro, amanhece.',
	inspiration: 'Firewatch, noites de acampamento',
	seed: '#a8d84a',
	neutralChroma: 0.026,
	tones: { background: { dark: 8, light: 88 }, surface: { dark: 12, light: 97 }, raised: { dark: 19, light: 100 }, outline: { dark: 34, light: 74 }, accent: { dark: 82, light: 40 }, onBackground: { dark: 95, light: 12 }, onSurface: { dark: 94, light: 12 }, muted: { dark: 72, light: 38 } },
	adjustments: { ...ROUNDNESS, ...COMMON_ADJUSTMENTS, ...FRONT_BLUR_ONLY },
	decorate: ({ color }) => ({
		'window-bg': color('surface', 0.84),
		'titlebar-bg': `linear-gradient(180deg, ${color('accent', 0.13)}, transparent)`,
		'window-border': `1px solid ${color('accent', 0.24)}`,
		'window-shadow': '0 16px 44px rgba(0, 10, 8, 0.42)',
		'window-shadow-active': `0 22px 60px rgba(0, 10, 8, 0.55), 0 0 34px ${color('accent', 0.2)}`,
		blur: '9px',
		'taskbar-bg': color('surface', 0.78),
		'card-bg': color('raised', 0.55),
		'control-bg': color('raised', 0.75),
		font: "'Nunito Sans', 'Segoe UI', system-ui, sans-serif",
		glow: `0 0 16px ${color('accent', 0.42)}`,
	}),
	backdrop: 'forest',
})

export const INK = createDeskStyle({
	id: 'ink',
	label: 'Nanquim',
	description: 'Montanhas em aguada, bambu ao vento e um sol vermelho sobre papel de arroz. Cada clique pinga tinta no papel.',
	inspiration: 'Sumi-ê, gravuras japonesas',
	seed: '#c8322a',
	neutralChroma: 0.006,
	tones: { background: { dark: 7, light: 93 }, surface: { dark: 11, light: 96 }, raised: { dark: 17, light: 99 }, outline: { dark: 64, light: 24 }, accent: { dark: 60, light: 44 }, onBackground: { dark: 92, light: 12 }, onSurface: { dark: 92, light: 12 }, muted: { dark: 68, light: 40 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface'),
		'titlebar-bg': 'transparent',
		'window-border': `1.5px solid ${color('outline', 0.85)}`,
		'window-shadow': 'none',
		'window-shadow-active': 'none',
		blur: '0px',
		radius: '3px',
		'taskbar-bg': color('surface', 0.95),
		'card-bg': 'transparent',
		'control-bg': color('raised'),
		font: "'Shippori Mincho', 'Noto Serif JP', 'Hiragino Mincho ProN', 'Yu Mincho', Georgia, serif",
	}),
	backdrop: 'ink',
	frame: 'ink',
})

export const DECO = createDeskStyle({
	id: 'deco',
	label: 'Art déco',
	description: 'Arranha-céus com contorno de ouro, raios em leque e holofotes que seguem o cursor. Molduras com cantos em degrau.',
	inspiration: 'Chrysler Building, O Grande Gatsby',
	seed: '#d9a441',
	neutralChroma: 0.012,
	tones: { background: { dark: 6, light: 90 }, surface: { dark: 9, light: 97 }, raised: { dark: 15, light: 100 }, outline: { dark: 60, light: 48 }, accent: { dark: 76, light: 40 }, onBackground: { dark: 94, light: 14 }, onSurface: { dark: 93, light: 14 }, muted: { dark: 72, light: 40 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ mode, color }) => {
		const gold = (mode === 'dark' ? ['#8a6426', '#f0cd84', '#b98a3a'] : ['#80581a', '#c99a45', '#80581a']).map((shade) => followAccent(shade))
		return {
			'window-bg': color('surface'),
			'titlebar-bg': 'transparent',
			'window-border': `1px solid ${color('accent', 0.75)}`,
			'window-shadow': '0 16px 40px rgba(0, 0, 0, 0.4)',
			'window-shadow-active': '0 22px 60px rgba(0, 0, 0, 0.55)',
			blur: '0px',
			radius: '0px',
			'taskbar-bg': color('surface'),
			'card-bg': color('raised', 0.6),
			'control-bg': color('raised'),
			font: "'Josefin Sans', 'Futura', 'Century Gothic', 'Avenir Next', system-ui, sans-serif",
			'title-text': color('accent'),
			'title-height': '42px',
			'gold-line': `linear-gradient(90deg, ${gold.join(', ')})`,
			'gold-start': gold[0],
			'gold-middle': gold[1],
			'gold-end': gold[2],
		}
	},
	backdrop: 'deco',
	frame: 'deco',
})

export const CONTOUR = createDeskStyle({
	id: 'contour',
	label: 'Topografia',
	description: 'Curvas de nível vivas: o terreno respira, sobe sob o cursor e uma trilha tracejada segue até o cume.',
	inspiration: 'Cartas do IBGE, mapas de montanhismo',
	seed: '#d8572a',
	neutralChroma: 0.006,
	tones: { background: { dark: 12, light: 90 }, surface: { dark: 14, light: 98 }, raised: { dark: 20, light: 100 }, outline: { dark: 46, light: 56 }, accent: { dark: 72, light: 46 }, onBackground: { dark: 95, light: 14 }, onSurface: { dark: 94, light: 14 }, muted: { dark: 72, light: 40 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface', 0.97),
		'titlebar-bg': color('raised', 0.7),
		'window-border': `1px solid ${color('onSurface', 0.55)}`,
		'window-shadow': `0 0 0 4px ${color('surface', 0.9)}, 0 0 0 5px ${color('onSurface', 0.4)}, 0 14px 34px rgba(0, 0, 0, 0.25)`,
		'window-shadow-active': `0 0 0 4px ${color('surface')}, 0 0 0 5px ${color('accent')}, 0 20px 48px rgba(0, 0, 0, 0.36)`,
		blur: '0px',
		radius: '2px',
		'taskbar-bg': color('surface', 0.97),
		'card-bg': color('raised', 0.55),
		'control-bg': color('raised'),
		font: "'IBM Plex Sans', 'Source Sans 3', system-ui, sans-serif",
	}),
	backdrop: 'contour',
})

export const STAINED = createDeskStyle({
	id: 'stained',
	label: 'Vitral',
	description: 'Uma rosácea gótica acesa pela luz que acompanha o cursor. As janelas têm borda de vidro colorido preso em chumbo.',
	inspiration: 'Notre-Dame, Sainte-Chapelle',
	seed: '#3565d8',
	neutralChroma: 0.02,
	tones: { background: { dark: 8, light: 86 }, surface: { dark: 11, light: 98 }, raised: { dark: 18, light: 100 }, outline: { dark: 38, light: 60 }, accent: { dark: 72, light: 42 }, onBackground: { dark: 97, light: 10 }, onSurface: { dark: 95, light: 12 }, muted: { dark: 74, light: 38 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface'),
		'titlebar-bg': 'transparent',
		'window-border': '4px solid #17171d',
		'window-shadow': '0 16px 42px rgba(0, 0, 0, 0.45)',
		'window-shadow-active': '0 22px 60px rgba(0, 0, 0, 0.6)',
		blur: '0px',
		radius: '5px',
		'taskbar-bg': color('surface', 0.97),
		'card-bg': color('raised', 0.6),
		'control-bg': color('raised'),
		font: "'Alegreya Sans', 'Gill Sans', 'Optima', system-ui, sans-serif",
		'jewel-strip': `linear-gradient(90deg, ${followAccent('#b81f38')} 0 14%, #17171d 0 14.6%, ${followAccent('#1b4db4')} 0 31%, #17171d 0 31.6%, ${followAccent('#d99a1c')} 0 42%, #17171d 0 42.6%, ${followAccent('#128258')} 0 58%, #17171d 0 58.6%, ${followAccent('#6f2aa0')} 0 73%, #17171d 0 73.6%, ${followAccent('#1488ae')} 0 87%, #17171d 0 87.6%, ${followAccent('#cf5f1e')} 0)`,
	}),
	backdrop: 'stained',
	frame: 'stained',
})

export const CLOCK = createDeskStyle({
	id: 'clock',
	label: 'Relógio partido',
	description: 'Um relógio de ouro se monta no ar e nunca fica inteiro: anéis, números e engrenagens flutuam, e feixes de luz marcam a hora certa. Clique para despedaçar.',
	inspiration: 'Magias de tempo de RPG, relojoaria antiga',
	seed: '#e0a23c',
	neutralChroma: 0.03,
	tones: { background: { dark: 7, light: 88 }, surface: { dark: 12, light: 97 }, raised: { dark: 19, light: 100 }, outline: { dark: 46, light: 54 }, accent: { dark: 79, light: 40 }, onBackground: { dark: 95, light: 12 }, onSurface: { dark: 94, light: 13 }, muted: { dark: 73, light: 39 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ mode, color }) => {
		const gold = (mode === 'dark' ? ['#6b3f12', '#ffe29a', '#b87a28'] : ['#7a4a14', '#dcae55', '#8a5818']).map((shade) => followAccent(shade))
		const flame = mode === 'dark' ? followAccent('#ff8c32', 0.3) : followAccent('#c4741e', 0.22)
		return {
			'window-bg': color('surface'),
			'titlebar-bg': 'transparent',
			'window-border': `1px solid ${color('accent', 0.7)}`,
			'window-shadow': '0 16px 40px rgba(20, 2, 0, 0.42)',
			'window-shadow-active': `0 22px 60px rgba(20, 2, 0, 0.55), 0 0 34px ${flame}`,
			blur: '0px',
			radius: '4px',
			'taskbar-bg': color('surface', 0.97),
			'card-bg': color('raised', 0.6),
			'control-bg': color('raised'),
			font: "'Spectral', 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif",
			'title-height': '42px',
			'clock-flame': flame,
			'gold-line': `linear-gradient(90deg, ${gold[0]}, ${gold[1]} 30%, ${gold[2]} 62%, ${gold[1]} 84%, ${gold[0]})`,
			'gold-start': gold[0],
			'gold-middle': gold[1],
			'gold-end': gold[2],
		}
	},
	backdrop: 'clock',
	frame: 'clock',
})

export const VAPORWAVE = createDeskStyle({
	id: 'vaporwave',
	label: 'Vaporwave',
	description: 'Piso xadrez sem fim, colunas gregas e um pôr do sol tocando numa janela de computador antigo. Clique para distorcer a fita.',
	inspiration: 'Capas de vaporwave, fitas VHS, computadores dos anos 90',
	seed: '#ff7ac6',
	neutralChroma: 0.035,
	tones: { background: { dark: 10, light: 84 }, surface: { dark: 16, light: 96 }, raised: { dark: 23, light: 100 }, outline: { dark: 56, light: 52 }, accent: { dark: 78, light: 44 }, onBackground: { dark: 96, light: 12 }, onSurface: { dark: 95, light: 13 }, muted: { dark: 75, light: 38 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ mode, color }) => {
		const bar = (mode === 'dark' ? ['#8f1f78', '#5a3bb8', '#0f7a78'] : ['#ffa9d6', '#cdbcff', '#a4f2df']).map((shade) => followAccent(shade))
		const [bright, dim] = mode === 'dark' ? [followAccent('#e9b8f0', 0.75), followAccent('#1a0838', 0.95)] : ['#ffffff', followAccent('#8d5a80', 0.9)]
		return {
			'window-bg': color('surface'),
			'titlebar-bg': `linear-gradient(90deg, ${bar.join(', ')})`,
			'title-text': mode === 'dark' ? '#ffffff' : '#2b1033',
			'window-border': `2px solid ${color('outline')}`,
			'window-shadow': `7px 7px 0 ${followAccent('#3a1458', 0.35)}`,
			'window-shadow-active': `7px 7px 0 ${followAccent('#ff7ac6', 0.6)}, 14px 14px 0 ${followAccent('#37dcc0', 0.45)}`,
			blur: '0px',
			radius: '0px',
			'taskbar-bg': color('surface', 0.97),
			'card-bg': color('raised', 0.6),
			'control-bg': color('raised'),
			font: "'Work Sans', 'Trebuchet MS', 'Segoe UI', system-ui, sans-serif",
			'bevel-bright': bright,
			'bevel-dim': dim,
			'tape-line': `linear-gradient(90deg, ${bar.join(', ')})`,
		}
	},
	backdrop: 'vaporwave',
})

export const SCENIC_STYLES = [CLOCK, VAPORWAVE, RAIN, FOREST, INK, DECO, CONTOUR, STAINED]
