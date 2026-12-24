import { COMMON_ADJUSTMENTS } from '../adjustments'
import { createDeskStyle } from '../style-factory'

export const SKETCH = createDeskStyle({
	id: 'sketch',
	label: 'Rascunho',
	description: 'Tudo desenhado à mão em papel amassado, com o traço tremendo como em animação quadro a quadro.',
	inspiration: 'Line boil, cadernos de rabiscos',
	seed: '#d9480f',
	neutralChroma: 0.022,
	tones: { background: { dark: 14, light: 90 }, surface: { dark: 19, light: 97 }, raised: { dark: 25, light: 100 }, outline: { dark: 78, light: 24 }, accent: { dark: 70, light: 48 }, onBackground: { dark: 93, light: 16 }, onSurface: { dark: 93, light: 14 }, muted: { dark: 72, light: 38 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface'),
		'titlebar-bg': 'transparent',
		'window-border': `2px solid ${color('outline')}`,
		'window-shadow': 'none',
		'window-shadow-active': 'none',
		blur: '0px',
		'taskbar-bg': color('surface'),
		'card-bg': 'transparent',
		'control-bg': color('raised'),
		font: "'Comic Neue', 'Comic Sans MS', 'Segoe Print', 'Bradley Hand', 'Chalkboard SE', cursive",
	}),
	backdrop: 'sketch',
	frame: 'sketch',
})

export const CUTOUT = createDeskStyle({
	id: 'cutout',
	label: 'Recorte',
	description: 'Um mundo de papel recortado: bordas brancas, sombras chapadas, janelas que se desdobram e colinas em camadas.',
	inspiration: 'Paper Mario, livros pop-up',
	seed: '#e8590c',
	anchor: '#7fc8a9',
	neutralChroma: 0.03,
	tones: { background: { dark: 22, light: 86 }, surface: { dark: 24, light: 97 }, raised: { dark: 32, light: 100 }, outline: { dark: 52, light: 70 }, accent: { dark: 72, light: 52 }, onBackground: { dark: 97, light: 12 }, onSurface: { dark: 95, light: 14 }, muted: { dark: 76, light: 40 } },
	adjustments: COMMON_ADJUSTMENTS,
	decorate: ({ color }) => ({
		'window-bg': color('surface'),
		'titlebar-bg': 'transparent',
		'window-border': '4px solid #fffdf5',
		'window-shadow': '8px 8px 0 rgba(20, 10, 40, 0.35)',
		'window-shadow-active': '8px 8px 0 rgba(20, 10, 40, 0.35)',
		blur: '0px',
		'taskbar-bg': color('surface'),
		'card-bg': color('raised'),
		'control-bg': color('raised'),
		font: "'Baloo 2', 'Nunito', 'Arial Rounded MT Bold', 'Varela Round', system-ui, sans-serif",
	}),
	backdrop: 'cutout',
	frame: 'cutout',
})
