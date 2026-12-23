import type { TBandKind } from './kinds'

export type TBand = {
	readonly type: TBandKind
	readonly frequency: number
	readonly gain: number
	readonly quality: number
	readonly width: number
	readonly slope: number
	readonly solo: boolean
	readonly mute: boolean
}

export type TSetting = { readonly bands: readonly TBand[]; readonly preamp: number }

export type TProfile = 'output' | 'input'

export type TCurvePoint = readonly [frequency: number, level: number]

export type TComparison = TSetting & { readonly name: string }
