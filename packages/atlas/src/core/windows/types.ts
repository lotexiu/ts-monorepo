import type { TRect, TWindowState } from '@lotexiu/typescript'
import type { TSnapZone } from './snap'

export type TSnappedWindow = { readonly zone: TSnapZone; readonly previous: TRect }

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
}
