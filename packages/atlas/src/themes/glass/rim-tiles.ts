const NEUTRAL = 128
const RANGE = 127
const STRIP_WIDTH = 4
const FALLOFF_POWER = 2

export type TRimTiles = {
	readonly top: string
	readonly bottom: string
	readonly left: string
	readonly right: string
	readonly topLeft: string
	readonly topRight: string
	readonly bottomLeft: string
	readonly bottomRight: string
	readonly corner: number
	readonly thickness: number
	readonly scale: number
}

const cache = new Map<string, TRimTiles>()

function pushAt(depth: number, thickness: number): number {
	return depth >= thickness ? 0 : (1 - depth / thickness) ** FALLOFF_POWER
}

function toUrl(width: number, height: number, paint: (column: number, row: number) => readonly [number, number]): string {
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	const context = canvas.getContext('2d')
	if (context === null) return ''
	const image = context.createImageData(width, height)
	for (let row = 0; row < height; row++) {
		for (let column = 0; column < width; column++) {
			const [pushX, pushY] = paint(column, row)
			const target = (row * width + column) * 4
			image.data[target] = NEUTRAL + pushX * RANGE
			image.data[target + 1] = NEUTRAL + pushY * RANGE
			image.data[target + 2] = NEUTRAL
			image.data[target + 3] = 255
		}
	}
	context.putImageData(image, 0, 0)
	return canvas.toDataURL()
}

function cornerUrl(corner: number, thickness: number, horizontalSign: number, verticalSign: number): string {
	return toUrl(corner, corner, (column, row) => {
		const localX = horizontalSign > 0 ? column : corner - 1 - column
		const localY = verticalSign > 0 ? row : corner - 1 - row
		const towardCenterX = corner - (localX + 0.5)
		const towardCenterY = corner - (localY + 0.5)
		const distance = Math.hypot(towardCenterX, towardCenterY)
		if (distance === 0 || distance > corner) return [0, 0]
		const push = pushAt(corner - distance, thickness)
		return [(towardCenterX / distance) * push * horizontalSign, (towardCenterY / distance) * push * verticalSign]
	})
}

export function createRimTiles(radius: number, thicknessLimit: number): TRimTiles {
	const corner = Math.max(2, Math.round(radius))
	const thickness = Math.max(2, Math.min(corner, Math.round(thicknessLimit)))
	const key = `${corner}:${thickness}`
	const cached = cache.get(key)
	if (cached !== undefined) return cached
	const tiles: TRimTiles = {
		top: toUrl(STRIP_WIDTH, thickness, (_, row) => [0, pushAt(row + 0.5, thickness)]),
		bottom: toUrl(STRIP_WIDTH, thickness, (_, row) => [0, -pushAt(thickness - row - 0.5, thickness)]),
		left: toUrl(thickness, STRIP_WIDTH, (column) => [pushAt(column + 0.5, thickness), 0]),
		right: toUrl(thickness, STRIP_WIDTH, (column) => [-pushAt(thickness - column - 0.5, thickness), 0]),
		topLeft: cornerUrl(corner, thickness, 1, 1),
		topRight: cornerUrl(corner, thickness, -1, 1),
		bottomLeft: cornerUrl(corner, thickness, 1, -1),
		bottomRight: cornerUrl(corner, thickness, -1, -1),
		corner,
		thickness,
		scale: (thickness * 0.8 * 255) / RANGE,
	}
	cache.set(key, tiles)
	return tiles
}
