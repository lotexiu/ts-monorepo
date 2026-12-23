import type { TRect, TSnapZone, TWindowState } from '@lotexiu/typescript'

export type TWindowSnapshot = {
	readonly id: string
	readonly rect: TRect
	readonly state: TWindowState
	readonly workspace: string
	readonly zone?: TSnapZone
}

export type TDeskSnapshot = {
	readonly workspace: string
	readonly windows: readonly TWindowSnapshot[]
	readonly taskOrder?: readonly string[]
}
