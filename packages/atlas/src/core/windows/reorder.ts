export type TSpan = { readonly start: number; readonly size: number }

export function moveWithin<Item>(items: readonly Item[], item: Item, index: number): readonly Item[] {
	const others = items.filter((candidate) => candidate !== item)
	const target = Math.min(Math.max(0, index), others.length)
	return [...others.slice(0, target), item, ...others.slice(target)]
}

export function keepInRow(spans: readonly TSpan[], from: number, distance: number): number {
	const dragged = spans[from]
	const last = spans[spans.length - 1]
	return Math.min(Math.max(distance, spans[0].start - dragged.start), last.start + last.size - dragged.start - dragged.size)
}

export function dropIndex(spans: readonly TSpan[], from: number, distance: number): number {
	const start = spans[from].start + distance
	const end = start + spans[from].size
	const centers = spans.map((span) => span.start + span.size / 2)
	if (distance > 0) return from + centers.slice(from + 1).filter((center) => center < end).length
	return from - centers.slice(0, from).filter((center) => center > start).length
}

export function neighborOffsets(spans: readonly TSpan[], from: number, to: number): readonly number[] {
	const gap = spans.length > 1 ? spans[1].start - spans[0].start - spans[0].size : 0
	const room = spans[from].size + gap
	return spans.map((_span, index) => {
		if (index > from && index <= to) return -room
		return index < from && index >= to ? room : 0
	})
}
