export type TEffectInfo = {
	readonly id: string
	readonly label: string
	readonly description: string
	readonly libraries: readonly string[]
}

export const LENS_ID = 'lens'

export const LENS_INFO: TEffectInfo = {
	id: LENS_ID,
	label: 'Lente',
	description: 'Uma lente de vidro segue o cursor com mola e dobra de verdade o que está embaixo: janelas, texto e imagens. Clique para a lente inchar. A refração real usa um filtro SVG no backdrop (Chromium); nos outros navegadores vira um vidro com brilho.',
	libraries: ['Spring', 'useSubscribe', 'feDisplacementMap'],
}
