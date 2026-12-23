import type { TRect, TSize } from '@lotexiu/typescript'

const CASCADE_STEP = 32

export function tileRects(count: number, area: TRect): readonly TRect[] {
	const columns = Math.ceil(Math.sqrt(count))
	const rows = Math.ceil(count / columns)
	return Array.from({ length: count }, (_unused, index) => {
		const row = Math.floor(index / columns)
		const inRow = row === rows - 1 ? count - row * columns : columns
		const width = area.width / inRow
		const height = area.height / rows
		return { x: area.x + (index % columns) * width, y: area.y + row * height, width, height }
	})
}

export function cascadeRects(sizes: readonly TSize[], area: TRect): readonly TRect[] {
	return sizes.map((size, index) => {
		const width = Math.min(size.width, area.width)
		const height = Math.min(size.height, area.height)
		const horizontalRoom = area.width - width
		const verticalRoom = area.height - height
		const offset = (index + 1) * CASCADE_STEP
		return { x: area.x + (horizontalRoom === 0 ? 0 : offset % (horizontalRoom + 1)), y: area.y + (verticalRoom === 0 ? 0 : offset % (verticalRoom + 1)), width, height }
	})
}
