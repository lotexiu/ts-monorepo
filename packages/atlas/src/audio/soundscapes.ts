import type { TCanvasSettings } from '@lotexiu/dom'
import type { TThemeMode } from '@lotexiu/typescript'
import type { Instrument } from './instrument'

export type TSoundscape = {
	readonly ambience?: (instrument: Instrument, mode: TThemeMode) => () => void
	readonly events?: Readonly<Record<string, (instrument: Instrument, detail: TCanvasSettings) => void>>
}

const PENTATONIC = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2]
const BELL_PARTIALS = [[0.5, 0.5], [1, 1], [1.19, 0.5], [1.5, 0.35], [2, 0.6], [2.74, 0.3], [4.07, 0.16]] as const

const between = (minimum: number, maximum: number) => minimum + Math.random() * (maximum - minimum)
const oneOf = <Item>(items: readonly Item[]): Item => items[Math.floor(Math.random() * items.length)]
const anywhere = () => between(-0.9, 0.9)
const panOf = (detail: TCanvasSettings) => (typeof detail.pan === 'number' ? detail.pan : 0)
const numberOf = (value: unknown) => (typeof value === 'number' ? value : 1)
const together = (...stops: readonly (() => void)[]) => () => stops.forEach((stop) => stop())

function occasionally(minimumSeconds: number, maximumSeconds: number, play: () => void): () => void {
	let timer = 0
	const schedule = () => {
		timer = window.setTimeout(() => {
			play()
			schedule()
		}, between(minimumSeconds, maximumSeconds) * 1000)
	}
	schedule()
	return () => window.clearTimeout(timer)
}

function ringBell(instrument: Instrument, frequency: number, seconds: number, gain: number, pan: number): void {
	for (const [ratio, share] of BELL_PARTIALS) instrument.tone({ frequency: frequency * ratio, seconds: seconds / Math.max(1, ratio * 0.8), gain: gain * share, pan })
}

function strikeGlass(instrument: Instrument, frequency: number, gain: number, pan: number, delay = 0): void {
	instrument.tone({ frequency, seconds: 0.9, gain, pan, delay })
	instrument.tone({ frequency: frequency * 2.76, seconds: 0.4, gain: gain * 0.4, pan, delay })
	instrument.tone({ frequency: frequency * 5.4, seconds: 0.16, gain: gain * 0.2, pan, delay })
}

function dropWater(instrument: Instrument, frequency: number, gain: number, pan: number, delay = 0): void {
	instrument.tone({ frequency, glideTo: frequency * 2.1, seconds: 0.11, gain, pan, delay })
	instrument.burst({ filter: 'bandpass', frequency: 3200, quality: 2, seconds: 0.03, gain: gain * 0.35, pan, delay })
}

function rumble(instrument: Instrument, gain: number, pan: number): void {
	instrument.burst({ filter: 'lowpass', frequency: 260, glideTo: 50, seconds: 4.5, gain, attack: 0.5, pan })
	instrument.burst({ filter: 'lowpass', frequency: 120, glideTo: 40, seconds: 5.5, gain: gain * 0.8, attack: 1.4, delay: 0.6, pan: -pan })
}

const clock: TSoundscape = {
	events: {
		tick: (instrument, { even }) => {
			instrument.burst({ filter: 'bandpass', frequency: even === true ? 3400 : 2500, quality: 7, seconds: 0.035, gain: 0.5, attack: 0.001 })
			instrument.tone({ frequency: even === true ? 1250 : 940, seconds: 0.05, gain: 0.06, attack: 0.001, shape: 'triangle' })
			instrument.burst({ filter: 'bandpass', frequency: 5200, quality: 9, seconds: 0.02, gain: 0.16, attack: 0.001, delay: 0.055 })
		},
		strike: (instrument, detail) => {
			const [strength, pan] = [numberOf(detail.strength), panOf(detail)]
			instrument.tone({ frequency: 120, glideTo: 34, seconds: 1.3, gain: 0.8 * strength, pan: pan * 0.4 })
			instrument.burst({ filter: 'lowpass', frequency: 3600, glideTo: 160, seconds: 0.9, gain: 0.55 * strength, attack: 0.002, pan })
			for (let shard = 0; shard < 12; shard++) strikeGlass(instrument, between(700, 2600), 0.045 * strength, pan + between(-0.6, 0.6), between(0, 0.32))
		},
		dock: (instrument, detail) => {
			const weight = numberOf(detail.weight)
			const pan = panOf(detail)
			const frequency = between(1100, 1500) / Math.sqrt(weight)
			instrument.tone({ frequency, seconds: 0.22, gain: 0.05 * weight, attack: 0.001, pan })
			instrument.tone({ frequency: frequency * 2.76, seconds: 0.09, gain: 0.03 * weight, attack: 0.001, pan })
			instrument.burst({ filter: 'bandpass', frequency: 2900, quality: 5, seconds: 0.03, gain: 0.12 * weight, attack: 0.001, pan })
		},
	},
}

const rain: TSoundscape = {
	ambience: (instrument) =>
		together(
			instrument.breeze({ filter: 'bandpass', frequency: 1500, quality: 0.35, gain: 0.15, swell: 0.35, swellSeconds: 13 }),
			instrument.breeze({ filter: 'highpass', frequency: 5200, gain: 0.035, swell: 0.4, swellSeconds: 7 }),
			occasionally(0.25, 1.4, () => dropWater(instrument, between(620, 1500), between(0.015, 0.05), anywhere())),
			occasionally(45, 110, () => rumble(instrument, 0.4, anywhere()))
		),
	events: { drop: (instrument, detail) => [0, 0.09, 0.21].forEach((delay, index) => dropWater(instrument, between(520, 900), 0.22 / (index + 1), panOf(detail), delay)) },
}

const ocean: TSoundscape = {
	ambience: (instrument) =>
		together(
			instrument.breeze({ filter: 'lowpass', frequency: 520, gain: 0.26, swell: 0.85, swellSeconds: 9 }),
			instrument.breeze({ filter: 'bandpass', frequency: 1700, quality: 0.5, gain: 0.03, swell: 0.95, swellSeconds: 9 }),
			occasionally(5, 14, () => [0, 0.12, 0.2].forEach((delay) => dropWater(instrument, between(280, 520), 0.05, anywhere(), delay)))
		),
	events: {
		bubbles: (instrument, detail) => {
			for (let index = 0; index < 8; index++) dropWater(instrument, between(260, 700), 0.14, panOf(detail) + between(-0.2, 0.2), index * between(0.04, 0.09))
		},
	},
}

const forest: TSoundscape = {
	ambience: (instrument, mode) =>
		together(
			instrument.breeze({ filter: 'bandpass', frequency: 420, quality: 0.4, gain: 0.26, swell: 0.8, swellSeconds: 14 }),
			mode === 'dark'
				? occasionally(0.9, 2.6, () => {
						const [frequency, pan] = [between(4100, 4700), anywhere()]
						for (let pulse = 0; pulse < 4; pulse++) instrument.tone({ frequency, seconds: 0.045, gain: 0.016, attack: 0.012, delay: pulse * 0.062, pan })
					})
				: occasionally(1.8, 6, () => {
						const [frequency, pan] = [between(2100, 3300), anywhere()]
						for (let note = 0; note < 2 + Math.floor(Math.random() * 3); note++) instrument.tone({ frequency: frequency * between(0.92, 1.1), glideTo: frequency * between(1.1, 1.35), seconds: 0.12, gain: 0.03, attack: 0.02, delay: note * 0.16, pan })
					})
		),
	events: {
		scatter: (instrument, detail) => {
			for (let index = 0; index < 7; index++) instrument.tone({ frequency: 740 * oneOf(PENTATONIC) * oneOf([1, 2]), seconds: 0.9, gain: 0.05, attack: 0.02, delay: index * 0.045, pan: panOf(detail) + between(-0.5, 0.5) })
		},
	},
}

const space: TSoundscape = {
	ambience: (instrument, mode) =>
		together(
			instrument.drone({ frequencies: mode === 'dark' ? [55, 82.5, 110.4, 165.3] : [65.4, 98, 130.9, 196.3], gain: 0.13, swellSeconds: 17 }),
			occasionally(5, 13, () => instrument.tone({ frequency: 880 * oneOf(PENTATONIC), seconds: 3.4, gain: 0.02, attack: 1.1, pan: anywhere() }))
		),
	events: {
		meteor: (instrument, detail) => {
			const strength = numberOf(detail.strength)
			instrument.burst({ filter: 'bandpass', frequency: 2600, glideTo: 380, quality: 1.6, seconds: 1.3, gain: 0.3 * strength, attack: 0.16, pan: panOf(detail) })
			instrument.tone({ frequency: 1760, glideTo: 520, seconds: 0.9, gain: 0.02 * strength, attack: 0.08, pan: panOf(detail) })
		},
	},
}

const sakura: TSoundscape = {
	ambience: (instrument) =>
		together(
			instrument.breeze({ filter: 'bandpass', frequency: 620, quality: 0.4, gain: 0.2, swell: 0.9, swellSeconds: 11 }),
			occasionally(2.5, 8, () => {
				const pan = anywhere()
				for (let note = 0; note < 1 + Math.floor(Math.random() * 3); note++) strikeGlass(instrument, 1046 * oneOf(PENTATONIC), 0.028, pan, note * between(0.14, 0.4))
			})
		),
}

const ink: TSoundscape = {
	ambience: (instrument) =>
		together(
			instrument.breeze({ filter: 'bandpass', frequency: 380, quality: 0.4, gain: 0.26, swell: 0.9, swellSeconds: 15 }),
			occasionally(11, 24, () => {
				instrument.tone({ frequency: 330, glideTo: 250, seconds: 0.16, gain: 0.16, attack: 0.001, pan: -0.6, shape: 'triangle' })
				instrument.burst({ filter: 'bandpass', frequency: 900, quality: 4, seconds: 0.05, gain: 0.14, attack: 0.001, pan: -0.6 })
			})
		),
	events: { drip: (instrument, detail) => [0, 0.17].forEach((delay, index) => dropWater(instrument, 420 - index * 90, 0.24 / (index + 1), panOf(detail), delay)) },
}

const deco: TSoundscape = {
	ambience: (instrument) => occasionally(7, 15, () => [1, 1.25, 1.5, 1.875].slice(Math.floor(Math.random() * 2)).forEach((ratio, index) => instrument.tone({ frequency: 233 * ratio, seconds: 2.8, gain: 0.024, attack: 0.01, delay: index * 0.13, pan: between(-0.5, 0.5) }))),
	events: { burst: (instrument, detail) => [1, 1.26, 1.5, 2].forEach((ratio, index) => strikeGlass(instrument, 466 * ratio, 0.07, panOf(detail), index * 0.055)) },
}

const stained: TSoundscape = {
	ambience: (instrument, mode) =>
		together(
			instrument.drone({ frequencies: mode === 'dark' ? [73.4, 110, 146.8, 220] : [98, 146.8, 196, 293.7], gain: 0.12, swellSeconds: 15, shape: 'triangle' }),
			occasionally(28, 60, () => ringBell(instrument, 220, 5, 0.06, anywhere() * 0.4))
		),
	events: { ring: (instrument, detail) => ringBell(instrument, 440 * oneOf(PENTATONIC), 3.2, 0.12, panOf(detail)) },
}

const contour: TSoundscape = {
	ambience: (instrument) => instrument.breeze({ filter: 'bandpass', frequency: 300, quality: 0.5, gain: 0.36, swell: 0.95, swellSeconds: 12 }),
	events: {
		pulse: (instrument, detail) => {
			instrument.tone({ frequency: 92, glideTo: 46, seconds: 0.8, gain: 0.45, pan: panOf(detail) })
			;[0, 0.42, 0.84].forEach((delay, index) => instrument.tone({ frequency: 587, seconds: 0.9, gain: 0.08 / (index * 1.6 + 1), attack: 0.01, delay, pan: panOf(detail) }))
		},
	},
}

const aurora: TSoundscape = {
	ambience: (instrument, mode) => instrument.drone({ frequencies: mode === 'dark' ? [110, 164.8, 220.5, 277.2, 329.6] : [130.8, 196, 261.6, 329.6, 392], gain: 0.13, swellSeconds: 11 }),
}

const glass: TSoundscape = {
	ambience: (instrument) => occasionally(2.5, 7, () => strikeGlass(instrument, 784 * oneOf(PENTATONIC), 0.03, anywhere())),
}

const terminal: TSoundscape = {
	ambience: (instrument) =>
		together(
			instrument.drone({ frequencies: [60, 120.3], gain: 0.05, swellSeconds: 21 }),
			instrument.breeze({ filter: 'bandpass', frequency: 900, quality: 0.6, gain: 0.014 }),
			occasionally(1.2, 5, () => {
				const pan = anywhere()
				for (let key = 0; key < 1 + Math.floor(Math.random() * 6); key++) instrument.burst({ filter: 'bandpass', frequency: between(1800, 3000), quality: 5, seconds: 0.024, gain: 0.08, attack: 0.001, delay: key * between(0.06, 0.13), pan })
			})
		),
}

const blueprint: TSoundscape = {
	ambience: (instrument) =>
		occasionally(1.2, 4.5, () => {
			const pan = between(0.2, 0.7)
			for (let stroke = 0; stroke < 1 + Math.floor(Math.random() * 3); stroke++) instrument.burst({ filter: 'bandpass', frequency: between(2600, 3400), glideTo: between(1900, 4200), quality: 1.4, seconds: between(0.16, 0.42), gain: 0.035, attack: 0.05, delay: stroke * 0.34, pan })
		}),
}

export const SOUNDSCAPES: Readonly<Record<string, TSoundscape>> = Object.fromEntries(
	Object.entries({ aurora, blueprint, clock, contour, deco, forest, glass, ink, ocean, rain, sakura, space, stained, terminal }).map(([id, soundscape]) => [`background:${id}`, soundscape])
)
