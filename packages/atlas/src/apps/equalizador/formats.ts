import { AnalogBandUtils } from '@lotexiu/typescript'
import { BAND_KINDS, hasGain, kindFromPresetName } from './kinds'
import type { TBandKind } from './kinds'
import { activeBands } from './filters'
import { LIMITS, clamp } from './limits'
import type { TBand, TCurvePoint, TProfile, TSetting } from './types'

const ANALOG_MODE = 'RLC (BT)'
const BIQUAD_MODE = 'APO (DR)'
const DEFAULT_QUALITY = 1.5
const DEFAULT_WIDTH = 4
const DEFAULT_FREQUENCY = 1000

const numberWithin = (value: unknown, range: { readonly minimum: number; readonly maximum: number }, fallback: number) => (Number.isFinite(Number(value)) ? clamp(Number(value), range) : fallback)

export type TExportModel = 'analog' | 'biquad'

export function writeEasyEffects({ bands, preamp }: TSetting, profile: TProfile, model: TExportModel = 'analog'): string {
	const exported = model === 'biquad' ? AnalogBandUtils.toBiquad(bands).bands : bands
	const channel = Object.fromEntries(
		exported.map((band, index) => [
			`band${index}`,
			{
				type: BAND_KINDS[band.type].presetName,
				mode: model === 'biquad' ? BIQUAD_MODE : ANALOG_MODE,
				slope: `x${band.slope}`,
				solo: band.solo,
				mute: band.mute,
				gain: band.gain,
				frequency: band.frequency,
				q: model === 'biquad' && AnalogBandUtils.needsQualityConversion(band.type) ? Math.round(AnalogBandUtils.biquadQuality(band) * 10000) / 10000 : band.quality,
				width: band.width,
			},
		]),
	)
	const equalizer = { bypass: false, 'input-gain': preamp, 'output-gain': 0, mode: 'IIR', 'split-channels': false, balance: 0, 'pitch-left': 0, 'pitch-right': 0, 'num-bands': exported.length, left: channel, right: channel }
	return JSON.stringify({ [profile]: { blocklist: [], 'equalizer#0': equalizer, plugins_order: ['equalizer#0'] } }, null, 2)
}

type TStoredBand = { type?: string; mode?: string; slope?: string; solo?: boolean; mute?: boolean; gain?: number; frequency?: number; q?: number; width?: number }
type TStoredEqualizer = { 'input-gain'?: number; 'num-bands'?: number; left?: Record<string, TStoredBand> }

export type TLoadedPreset = TSetting & { readonly profile: TProfile; readonly otherMode: number }

export function readEasyEffects(text: string): TLoadedPreset {
	const parsed = JSON.parse(text) as Partial<Record<TProfile, Record<string, unknown>>>
	const profile: TProfile = parsed.output === undefined ? 'input' : 'output'
	const section = parsed[profile]
	const key = section === undefined ? undefined : Object.keys(section).find((name) => name.startsWith('equalizer'))
	const equalizer = key === undefined ? undefined : (section![key] as TStoredEqualizer)
	if (equalizer?.left === undefined) throw new Error('O arquivo não tem um equalizador do Easy Effects.')
	let otherMode = 0
	const bands: TBand[] = []
	const count = numberWithin(equalizer['num-bands'], { minimum: 1, maximum: LIMITS.bands }, LIMITS.bands)
	for (let index = 0; index < count; index++) {
		const stored = equalizer.left[`band${index}`]
		if (stored === undefined) continue
		const type = kindFromPresetName(stored.type)
		const biquad = stored.mode === BIQUAD_MODE
		if (stored.mode !== undefined && stored.mode !== ANALOG_MODE && !biquad) otherMode++
		const gain = numberWithin(stored.gain, LIMITS.gain, 0)
		const slope = Math.round(numberWithin(String(stored.slope ?? 'x1').slice(1), LIMITS.slope, 1))
		const storedQuality = numberWithin(stored.q, LIMITS.quality, DEFAULT_QUALITY)
		bands.push({
			type,
			frequency: numberWithin(stored.frequency, LIMITS.storedFrequency, DEFAULT_FREQUENCY),
			gain,
			quality: biquad && AnalogBandUtils.needsQualityConversion(type) ? clamp(Math.round(AnalogBandUtils.analogQuality(type, storedQuality, gain, slope) * 100) / 100, LIMITS.quality) : storedQuality,
			width: numberWithin(stored.width, LIMITS.width, DEFAULT_WIDTH),
			slope,
			solo: stored.solo === true,
			mute: stored.mute === true,
		})
	}
	if (bands.length === 0) throw new Error('O arquivo não tem bandas.')
	return { bands, profile, otherMode, preamp: numberWithin(equalizer['input-gain'], LIMITS.preamp, 0) }
}

export type TApoExport = { readonly text: string; readonly filters: number; readonly skipped: number; readonly approximated: number }

const APO_TYPES: Partial<Record<TBandKind, string>> = { bell: 'PK', lowshelf: 'LSC', highshelf: 'HSC', lowpass: 'LPQ', highpass: 'HPQ', notch: 'NO' }

export function writeEqualizerApo({ bands, preamp }: TSetting): TApoExport {
	const conversion = AnalogBandUtils.toBiquad(activeBands(bands))
	const lines = [`Preamp: ${preamp.toFixed(1)} dB`]
	let filters = 0
	let skipped = 0
	for (const band of conversion.bands) {
		const apoType = APO_TYPES[band.type]
		if (apoType === undefined) {
			skipped++
			continue
		}
		const stages = band.type === 'bell' || band.type === 'lowshelf' || band.type === 'highshelf' ? band.slope : band.type === 'notch' ? 1 : band.slope
		const stageGain = hasGain(band.type) ? band.gain / stages : 0
		const gainText = hasGain(band.type) ? ` Gain ${stageGain.toFixed(2)} dB` : ''
		for (let index = 0; index < stages; index++) lines.push(`Filter ${++filters}: ON ${apoType} Fc ${band.frequency.toFixed(1)} Hz${gainText} Q ${AnalogBandUtils.biquadQuality(band).toFixed(4)}`)
	}
	return { text: `${lines.join('\n')}\n`, filters, skipped, approximated: conversion.approximated }
}

export function levelAt(curve: readonly TCurvePoint[] | undefined, frequency: number): number {
	if (curve === undefined) return 0
	const next = curve.findIndex(([pointFrequency]) => pointFrequency >= frequency)
	if (next === 0) return curve[0][1]
	if (next < 0) return curve[curve.length - 1][1]
	const [lowerFrequency, lowerLevel] = curve[next - 1]
	const [upperFrequency, upperLevel] = curve[next]
	return lowerLevel + ((upperLevel - lowerLevel) * Math.log(frequency / lowerFrequency)) / Math.log(upperFrequency / lowerFrequency)
}

export function readCurve(text: string): readonly TCurvePoint[] {
	const points: TCurvePoint[] = []
	for (const line of text.split(/\r?\n/)) {
		const trimmed = line.trim()
		if (!/^\d/.test(trimmed)) continue
		const [frequency, level] = (/[;\t]/.test(trimmed) ? trimmed.replace(/,/g, '.') : trimmed).split(/[;\s,]+/).map(Number)
		if (frequency > 0 && Number.isFinite(level)) points.push([frequency, level])
	}
	points.sort((left, right) => left[0] - right[0])
	if (points.length < 10) throw new Error('A curva precisa de pelo menos 10 linhas com frequência e dB.')
	const reference = Array.from({ length: 50 }, (_unused, index) => levelAt(points, 300 * 10 ** (index / 49)))
	const average = reference.reduce((total, level) => total + level, 0) / reference.length
	return points.map(([frequency, level]) => [frequency, level - average])
}
