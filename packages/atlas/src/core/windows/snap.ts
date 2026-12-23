import type { TPoint, TRect } from '@lotexiu/typescript'

export type TSnapZone = 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export type TPlacement = TSnapZone | 'maximize'

export type TPlacementStep = TPlacement | 'restore' | 'minimize'

export type TArrowKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown'

export const SNAP_ZONES: readonly TSnapZone[] = ['left', 'right', 'top-left', 'top-right', 'bottom-left', 'bottom-right']

const EDGE_REACH = 8
const CORNER_SHARE = 0.25

const STEPS: Readonly<Record<TPlacement | 'free', Partial<Record<TArrowKey, TPlacementStep>>>> = {
	free: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'maximize', ArrowDown: 'minimize' },
	maximize: { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'restore' },
	left: { ArrowRight: 'restore', ArrowUp: 'top-left', ArrowDown: 'bottom-left' },
	right: { ArrowLeft: 'restore', ArrowUp: 'top-right', ArrowDown: 'bottom-right' },
	'top-left': { ArrowRight: 'top-right', ArrowUp: 'maximize', ArrowDown: 'left' },
	'top-right': { ArrowLeft: 'top-left', ArrowUp: 'maximize', ArrowDown: 'right' },
	'bottom-left': { ArrowRight: 'bottom-right', ArrowUp: 'left', ArrowDown: 'minimize' },
	'bottom-right': { ArrowLeft: 'bottom-left', ArrowUp: 'right', ArrowDown: 'minimize' },
}

export function placementRect(placement: TPlacement, area: TRect): TRect {
	if (placement === 'maximize') return area
	const leftWidth = Math.floor(area.width / 2)
	const topHeight = Math.floor(area.height / 2)
	const onRight = placement.endsWith('right')
	const horizontal = onRight ? { x: area.x + leftWidth, width: area.width - leftWidth } : { x: area.x, width: leftWidth }
	if (placement.startsWith('top')) return { ...horizontal, y: area.y, height: topHeight }
	if (placement.startsWith('bottom')) return { ...horizontal, y: area.y + topHeight, height: area.height - topHeight }
	return { ...horizontal, y: area.y, height: area.height }
}

export function placementAt(pointer: TPoint, area: TRect): TPlacement | undefined {
	const atLeft = pointer.x <= area.x + EDGE_REACH
	const atRight = pointer.x >= area.x + area.width - EDGE_REACH
	if (!atLeft && !atRight) return pointer.y <= area.y + EDGE_REACH ? 'maximize' : undefined
	const side = atLeft ? 'left' : 'right'
	const share = (pointer.y - area.y) / area.height
	if (share <= CORNER_SHARE) return `top-${side}`
	return share >= 1 - CORNER_SHARE ? `bottom-${side}` : side
}

export const placementStep = (current: TPlacement | undefined, arrow: TArrowKey): TPlacementStep | undefined => STEPS[current ?? 'free'][arrow]
