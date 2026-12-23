import { Signal, computed, signal, writable } from '@lotexiu/typescript'
import { isBetween, isBoolean, isOneOf, persistedSignal } from '../../core/persisted'
import { headroomFor } from './filters'
import { BAND_KIND_KEYS } from './kinds'
import type { TBandKind } from './kinds'
import { LIMITS, clamp } from './limits'
import { DEFAULT_PRESET, PRESETS } from './presets'
import type { TBand, TComparison, TCurvePoint, TProfile, TSetting } from './types'

const DEFAULT_WIDTH = 4
const DEFAULT_QUALITY = 1.5

const normalize = (band: TBand): TBand => ({
	type: band.type,
	frequency: Math.round(clamp(band.frequency, LIMITS.storedFrequency) * 10) / 10,
	gain: Math.round(clamp(band.gain, LIMITS.gain) * 10) / 10,
	quality: Math.round(clamp(band.quality, LIMITS.quality) * 100) / 100,
	width: Math.round(clamp(band.width ?? DEFAULT_WIDTH, LIMITS.width) * 10) / 10,
	slope: Math.round(clamp(band.slope ?? 1, LIMITS.slope)),
	solo: band.solo === true,
	mute: band.mute === true,
})

const isBand = (stored: unknown): boolean => {
	const band = stored as Partial<TBand> | null
	return typeof band === 'object' && band !== null && BAND_KIND_KEYS.includes(band.type as TBandKind) && [band.frequency, band.gain, band.quality, band.width].every((value) => Number.isFinite(value))
}

const isBandList = (stored: unknown): boolean => Array.isArray(stored) && stored.length > 0 && stored.length <= LIMITS.bands && stored.every(isBand)

const isSetting = (stored: unknown): boolean => stored === null || (typeof stored === 'object' && isBandList((stored as TSetting).bands) && Number.isFinite((stored as TSetting).preamp))

export const equalizerBands = persistedSignal<readonly TBand[]>('atlas.equalizer.bands.analog', PRESETS[DEFAULT_PRESET].bands, isBandList)
export const equalizerPreamp = persistedSignal('atlas.equalizer.preamp', 0, isBetween(LIMITS.preamp.minimum, LIMITS.preamp.maximum))
export const equalizerEnabled = persistedSignal('atlas.equalizer.enabled', true, isBoolean)
export const equalizerProfile = persistedSignal<TProfile>('atlas.equalizer.profile', 'output', isOneOf(['output', 'input']))
const parkedSetting = persistedSignal<TSetting | null>('atlas.equalizer.parked.analog', null, isSetting)
export const equalizerChosenBand = signal(0)
export const equalizerUndo = signal<TSetting | undefined>(undefined)
export const equalizerComparison = signal<TComparison | undefined>(undefined)
export const hearingComparison = signal(false)
export const originalShown = signal(true)
export const selectedLineShown = signal(true)
export const measurementCurve = signal<readonly TCurvePoint[] | undefined>(undefined)
export const targetCurve = signal<readonly TCurvePoint[] | undefined>(undefined)

equalizerBands.set(equalizerBands().map(normalize))

export const equalizerSelected = computed(() => Math.max(0, Math.min(equalizerChosenBand(), equalizerBands().length - 1)))

export const currentSetting = (): TSetting => ({ bands: equalizerBands(), preamp: equalizerPreamp() })

export function selectBand(index: number) {
	const count = equalizerBands().length
	equalizerChosenBand.set(((index % count) + count) % count)
}

export function updateBand(index: number, changes: Partial<TBand>) {
	equalizerBands.set(equalizerBands().map((band, position) => (position === index ? normalize({ ...band, ...changes }) : band)))
}

export function addBand(frequency: number, gain: number): number | undefined {
	const bands = equalizerBands()
	if (bands.length >= LIMITS.bands) return undefined
	Signal.batch(() => {
		equalizerBands.set([...bands, normalize({ type: 'bell', frequency, gain, quality: DEFAULT_QUALITY, width: DEFAULT_WIDTH, slope: 1, solo: bands.some((band) => band.solo), mute: false })])
		equalizerChosenBand.set(bands.length)
	})
	return bands.length
}

export function removeBand(index: number) {
	const bands = equalizerBands()
	if (bands.length <= 1) return
	Signal.batch(() => {
		equalizerBands.set(bands.filter((_band, position) => position !== index))
		equalizerChosenBand.set(Math.max(0, index - 1))
	})
}

export function spreadBands(count: number): readonly TBand[] {
	const ratio = (LIMITS.frequency.maximum / LIMITS.frequency.minimum) ** (1 / count)
	return Array.from({ length: count }, (_unused, index) => {
		const lower = LIMITS.frequency.minimum * ratio ** index
		const upper = lower * ratio
		const center = (lower + upper) / 2
		return normalize({ type: 'bell', frequency: center, gain: 0, quality: center / (upper - lower), width: DEFAULT_WIDTH, slope: 1, solo: false, mute: false })
	})
}

export function setBandCount(requested: number) {
	const count = Math.round(clamp(requested, { minimum: 1, maximum: LIMITS.bands }))
	const bands = equalizerBands()
	const spread = spreadBands(count)
	const untouched = bands.every((band) => band.type === 'bell' && band.gain === 0 && !band.mute && !band.solo)
	equalizerBands.set(untouched ? spread : spread.map((band, index) => bands[index] ?? band))
}

export function distributeBands() {
	const spread = spreadBands(equalizerBands().length)
	equalizerBands.set(equalizerBands().map((band, index) => ({ ...band, frequency: spread[index].frequency, quality: spread[index].quality })))
}

export function resetBand(index: number) {
	updateBand(index, spreadBands(equalizerBands().length)[index])
}

export function flattenGains() {
	Signal.batch(() => {
		equalizerBands.set(equalizerBands().map((band) => ({ ...band, gain: 0 })))
		equalizerPreamp.set(0)
	})
}

export function applySetting({ bands, preamp }: TSetting) {
	Signal.batch(() => {
		if (equalizerUndo() === undefined) equalizerUndo.set(currentSetting())
		equalizerBands.set([...bands].map(normalize).sort((left, right) => left.frequency - right.frequency))
		equalizerPreamp.set(preamp)
		equalizerChosenBand.set(0)
	})
}

export const applyBands = (bands: readonly TBand[]) => applySetting({ bands, preamp: headroomFor(bands) })

export function undoSetting() {
	const previous = equalizerUndo()
	if (previous === undefined) return
	Signal.batch(() => {
		equalizerBands.set(previous.bands)
		equalizerPreamp.set(previous.preamp)
		equalizerUndo.set(undefined)
	})
}

export function switchProfile(profile: TProfile) {
	if (profile === equalizerProfile()) return
	const stored = parkedSetting() ?? { bands: spreadBands(10), preamp: 0 }
	Signal.batch(() => {
		parkedSetting.set(currentSetting())
		equalizerProfile.set(profile)
		equalizerBands.set(stored.bands.map(normalize))
		equalizerPreamp.set(stored.preamp)
		equalizerUndo.set(undefined)
		equalizerChosenBand.set(0)
	})
}

const selectedBand = () => equalizerBands()[equalizerSelected()]

const selectedField = <Field extends keyof TBand>(field: Field) => writable<TBand[Field]>(() => selectedBand()[field], (value) => updateBand(equalizerSelected(), { [field]: value }))

export const selectedType = selectedField('type')
export const selectedGain = selectedField('gain')
export const selectedQuality = selectedField('quality')
export const selectedWidth = selectedField('width')
export const selectedFrequency = selectedField('frequency')

export const bandCount = writable<number>(() => equalizerBands().length, (count) => setBandCount(count))

export const selectedSlope = writable<string | undefined>(
	() => String(selectedBand().slope),
	(value) => updateBand(equalizerSelected(), { slope: Number(value) }),
)

export const selectedKey = writable<string | undefined>(
	() => String(equalizerSelected()),
	(value) => selectBand(Number(value)),
)

const octaves = Math.log2(LIMITS.frequency.maximum / LIMITS.frequency.minimum)

export const frequencyOfPitch = (ratio: number) => LIMITS.frequency.minimum * 2 ** (ratio * octaves)

export const selectedPitch = writable<number>(
	() => Math.log2(selectedBand().frequency / LIMITS.frequency.minimum) / octaves,
	(ratio) => updateBand(equalizerSelected(), { frequency: frequencyOfPitch(ratio) }),
)

const shapeOf = (bands: readonly TBand[]) => JSON.stringify(bands.map(({ type, frequency, gain, quality, width, slope }) => [type, frequency, gain, quality, width, slope]))

const presetShapes = Object.entries(PRESETS).map(([key, preset]) => [key, shapeOf([...preset.bands].map(normalize).sort((left, right) => left.frequency - right.frequency))] as const)

export const selectedPreset = writable<string | undefined>(
	() => {
		const shape = shapeOf(equalizerBands())
		return presetShapes.find(([, candidate]) => candidate === shape)?.[0]
	},
	(key) => {
		if (key !== undefined) applyBands(PRESETS[key].bands)
	},
)

export const formatFrequency = (frequency: number) => (frequency < 1000 ? `${Math.round(frequency)} Hz` : `${Math.round(frequency / 100) / 10} kHz`)
