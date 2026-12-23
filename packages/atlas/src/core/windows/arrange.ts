import type { TRect } from '@lotexiu/typescript'

const CASCADE_STEP = 32
const CASCADE_SHARE = 0.6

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

export function cascadeRects(count: number, area: TRect): readonly TRect[] {
	const width = Math.round(area.width * CASCADE_SHARE)
	const height = Math.round(area.height * CASCADE_SHARE)
	return Array.from({ length: count }, (_unused, index) => {
		const offset = (index + 1) * CASCADE_STEP
		return { x: area.x + (offset % (area.width - width + 1)), y: area.y + (offset % (area.height - height + 1)), width, height }
	})
}
