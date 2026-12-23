import { ANALOG_BAND_CONTROLS, ANALOG_BAND_TYPES } from '@lotexiu/typescript'
import type { TAnalogBandControl, TAnalogBandType } from '@lotexiu/typescript'

export type TBandKind = TAnalogBandType

export type TBandControl = TAnalogBandControl

export type TBandKindInfo = { readonly label: string; readonly presetName: string; readonly controls: readonly TBandControl[] }

const KIND_NAMES: Readonly<Record<TBandKind, { readonly label: string; readonly presetName: string }>> = {
	off: { label: 'Desligado', presetName: 'Off' },
	bell: { label: 'Bell', presetName: 'Bell' },
	highpass: { label: 'High-pass', presetName: 'Hi-pass' },
	highshelf: { label: 'High-shelf', presetName: 'Hi-shelf' },
	lowpass: { label: 'Low-pass', presetName: 'Lo-pass' },
	lowshelf: { label: 'Low-shelf', presetName: 'Lo-shelf' },
	notch: { label: 'Notch', presetName: 'Notch' },
	resonance: { label: 'Resonance', presetName: 'Resonance' },
	allpass: { label: 'Allpass', presetName: 'Allpass' },
	bandpass: { label: 'Bandpass', presetName: 'Bandpass' },
	ladderpass: { label: 'Ladder-pass', presetName: 'Ladder-pass' },
	ladderrejection: { label: 'Ladder-rejection', presetName: 'Ladder-rej' },
}

export const BAND_KINDS = Object.fromEntries(
	ANALOG_BAND_TYPES.map((kind) => [kind, { ...KIND_NAMES[kind], controls: ANALOG_BAND_CONTROLS[kind] }]),
) as Readonly<Record<TBandKind, TBandKindInfo>>

export const BAND_KIND_KEYS: readonly TBandKind[] = ANALOG_BAND_TYPES

export const usesControl = (kind: TBandKind, control: TBandControl) => BAND_KINDS[kind].controls.includes(control)

export const hasGain = (kind: TBandKind) => usesControl(kind, 'gain')

export const hasSlope = (kind: TBandKind) => kind !== 'off' && kind !== 'notch' && kind !== 'allpass'

export const kindFromPresetName = (presetName: unknown): TBandKind => BAND_KIND_KEYS.find((kind) => BAND_KINDS[kind].presetName === presetName) ?? 'off'
