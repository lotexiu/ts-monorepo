import type { TBandKind } from './kinds'
import type { TBand } from './types'

const DEFAULT_QUALITY = 1
const DEFAULT_WIDTH = 4

export const makeBand = (type: TBandKind, frequency: number, gain = 0, quality = DEFAULT_QUALITY, slope = 1): TBand => ({ type, frequency, gain, quality, width: DEFAULT_WIDTH, slope, solo: false, mute: false })

const OCTAVES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
const GRAPHIC_QUALITY = 1.41

const graphic = (gains: readonly number[]): readonly TBand[] => OCTAVES.map((frequency, index) => makeBand('bell', frequency, gains[index], GRAPHIC_QUALITY))

const RADIO = [makeBand('highpass', 350, 0, 0.4, 2), makeBand('lowpass', 3200, 0, 0.4, 2)]
const HEADSET = [makeBand('highpass', 60, 0, 0.4), makeBand('bell', 280, -3, 1), makeBand('bell', 3000, 2, 1), makeBand('bell', 7000, -2.5, 2), makeBand('highshelf', 10000, 1, 0.3)]
const CLEAR_VOICE = [makeBand('highpass', 90, 0, 0.4), makeBand('bell', 300, -3, 1), makeBand('bell', 3500, 3, 1), makeBand('highshelf', 8000, 2, 0.3)]

export type TRecipe = { readonly name: string; readonly description: string; readonly bands: readonly TBand[] }

export const RECIPES: readonly TRecipe[] = [
	{ name: 'Neutro', description: 'Tudo em zero, para comparar.', bands: graphic([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) },
	{ name: 'Rádio / telefone', description: 'High-pass em 350 Hz e Low-pass em 3200 Hz: somem o ronco e o brilho.', bands: RADIO },
	{ name: 'Rádio só com Bell', description: 'Parecido, feito com cortes largos e um morro no meio. É menos radical, porque Bell não apaga tudo.', bands: [makeBand('bell', 100, -15, 0.3), makeBand('bell', 250, -8, 0.8), makeBand('bell', 1300, 8, 0.7), makeBand('bell', 5000, -10, 0.5), makeBand('bell', 11000, -15, 0.3)] },
	{ name: 'Mais ronco grave', description: 'Low-shelf com +7 dB em 130 Hz: mais corpo, e o resto continua.', bands: [makeBand('lowshelf', 130, 7, 0.3)] },
	{ name: 'Atrás da parede', description: 'Low-pass em 600 Hz.', bands: [makeBand('lowpass', 600, 0, 0.4)] },
	{ name: 'A armadilha', description: 'Um Low-pass em 299 Hz com Q 4,36 faz os aumentos em 3 e 8 kHz quase sumirem. Mude o primeiro para Desligado e compare.', bands: [makeBand('lowpass', 299, 0, 4.36), makeBand('bell', 3000, 9, 1.5), makeBand('bell', 8000, 9, 1.5)] },
	{ name: 'Voz mais clara (microfone)', description: 'Para usar com o microfone captado: corta o ronco, reduz o abafado e dá presença. É um chute inicial.', bands: CLEAR_VOICE },
	{ name: 'Ponto de partida para headset', description: 'Ajustes suaves: limpa o subgrave, reduz o abafado, dá clareza e segura o “sss”. É um chute inicial.', bands: HEADSET },
]

export const PRESETS: Readonly<Record<string, { readonly label: string; readonly bands: readonly TBand[] }>> = {
	flat: { label: 'Plano', bands: graphic([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) },
	rock: { label: 'Rock', bands: graphic([4, 3, 2, 0, -1, -1, 1, 3, 4, 4]) },
	pop: { label: 'Pop', bands: graphic([-1, 0, 2, 3, 4, 3, 1, 0, 0, -1]) },
	jazz: { label: 'Jazz', bands: graphic([3, 2, 1, 2, -1, -1, 0, 1, 2, 3]) },
	classical: { label: 'Clássica', bands: graphic([3, 2, 1, 0, 0, 0, -1, 0, 2, 3]) },
	electronic: { label: 'Eletrônica', bands: graphic([5, 4, 1, 0, -2, 0, 1, 1, 4, 5]) },
	hipHop: { label: 'Hip-hop', bands: graphic([5, 4, 2, 3, -1, -1, 1, 0, 2, 3]) },
	acoustic: { label: 'Acústico', bands: graphic([3, 3, 2, 0, 1, 1, 3, 3, 2, 1]) },
	podcast: { label: 'Voz / podcast', bands: graphic([-6, -4, -1, -1, 1, 3, 4, 3, 1, -1]) },
	bass: { label: 'Mais grave', bands: graphic([6, 5, 3, 1, 0, 0, 0, 0, 0, 0]) },
	treble: { label: 'Mais agudo', bands: graphic([0, 0, 0, 0, 0, 1, 2, 4, 5, 5]) },
	radio: { label: 'Rádio', bands: RADIO },
	wall: { label: 'Atrás da parede', bands: [makeBand('lowpass', 600, 0, 0.4)] },
	headset: { label: 'Headset (ponto de partida)', bands: HEADSET },
	voice: { label: 'Microfone: voz clara', bands: CLEAR_VOICE },
}

export const DEFAULT_PRESET = 'rock'

export const FILTER_EXAMPLES: Readonly<Record<TBandKind, TBand>> = {
	off: makeBand('off', 1000),
	bell: makeBand('bell', 1000, 9, 1.5),
	highpass: makeBand('highpass', 200, 0, 0.4),
	highshelf: makeBand('highshelf', 3000, 9, 0.3),
	lowpass: makeBand('lowpass', 3000, 0, 0.4),
	lowshelf: makeBand('lowshelf', 200, 9, 0.3),
	notch: makeBand('notch', 1000, 0, 2),
	resonance: makeBand('resonance', 1000, 9, 3),
	allpass: makeBand('allpass', 1000),
	bandpass: makeBand('bandpass', 1000, 0, 0.4),
	ladderpass: makeBand('ladderpass', 1000, 9, 0.4),
	ladderrejection: makeBand('ladderrejection', 1000, 9, 0.4),
}
