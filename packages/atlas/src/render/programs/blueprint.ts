import { PathBuilder } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook } from './surface'

const DRAWING_SIZE = 600
const CENTER = { x: 300, y: 300 }
const RING_RADII = [250, 190, 120, 60]
const RING_SEGMENTS = 180
const STAR_TIPS = 8
const OUTER_RADIUS = 250
const STAR_INNER_RADIUS = 120
const DIAMOND_TIPS = 2
const RING_DELAY_SECONDS = 0.6
const STAR_DELAY_SECONDS = 2.4
const DIAMOND_DELAY_SECONDS = 3
const DRAW_SECONDS = 4
const LINE_WIDTH = 1.2
const HEIGHT_SHARE = 0.52
const MAXIMUM_SIZE = 520
const RIGHT_MARGIN = 0.06
const BOTTOM_MARGIN = 0.08
const PALETTES = { dark: { line: 'rgba(255, 255, 255, 0.75)' }, light: { line: 'rgba(22, 64, 140, 0.7)' } } as const
const ANCHORS = { dark: '#3b82f6', light: '#3b82f6' } as const

type TStroke = { readonly points: readonly TPoint[]; readonly lengths: readonly number[]; readonly delay: number }

function ringPoints(radius: number): TPoint[] {
	return [...Array(RING_SEGMENTS + 1).keys()].map((index) => PathBuilder.polar(CENTER, radius, (index / RING_SEGMENTS) * 360))
}

function starPoints(tips: number, radius: number, innerRadius: number): TPoint[] {
	const step = 360 / (tips * 2)
	const vertices = [...Array(tips * 2).keys()].map((index) => PathBuilder.polar(CENTER, index % 2 === 0 ? radius : innerRadius, index * step))
	return [...vertices, vertices[0]]
}

function strokeOf(points: TPoint[], delay: number): TStroke {
	const lengths = [0]
	for (let index = 1; index < points.length; index += 1) {
		lengths.push(lengths[index - 1] + Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y))
	}
	return { points, lengths, delay }
}

const STROKES: readonly TStroke[] = [
	...RING_RADII.map((radius, index) => strokeOf(ringPoints(radius), index * RING_DELAY_SECONDS)),
	strokeOf(starPoints(STAR_TIPS, OUTER_RADIUS, STAR_INNER_RADIUS), STAR_DELAY_SECONDS),
	strokeOf(starPoints(DIAMOND_TIPS, OUTER_RADIUS, OUTER_RADIUS), DIAMOND_DELAY_SECONDS),
]

function progressAt(seconds: number, delay: number): number {
	const elapsed = seconds - delay
	if (elapsed <= 0) return 0
	const cycle = Math.floor(elapsed / DRAW_SECONDS)
	const phase = (elapsed - cycle * DRAW_SECONDS) / DRAW_SECONDS
	const linear = cycle % 2 === 0 ? phase : 1 - phase
	return linear * linear * (3 - 2 * linear)
}

function tracePartially(context: TCanvasContext, stroke: TStroke, progress: number) {
	if (progress <= 0) return
	const target = stroke.lengths[stroke.lengths.length - 1] * progress
	const { points, lengths } = stroke
	context.moveTo(points[0].x, points[0].y)
	for (let index = 1; index < points.length; index += 1) {
		if (lengths[index] <= target) {
			context.lineTo(points[index].x, points[index].y)
			continue
		}
		const share = (target - lengths[index - 1]) / (lengths[index] - lengths[index - 1])
		context.lineTo(points[index - 1].x + (points[index].x - points[index - 1].x) * share, points[index - 1].y + (points[index].y - points[index - 1].y) * share)
		return
	}
}

export const blueprint: TCanvasProgram = {
	create: () => {
		const paletteOf = byLook(PALETTES, ANCHORS, ({ palette }) => palette)
		return {
			frame: ({ context, width, height, seconds, settings, animated }) => {
				const size = Math.min(height * HEIGHT_SHARE, MAXIMUM_SIZE)
				const factor = size / DRAWING_SIZE
				context.save()
				context.translate(width * (1 - RIGHT_MARGIN) - size, height * (1 - BOTTOM_MARGIN) - size)
				context.scale(factor, factor)
				context.strokeStyle = paletteOf(settings).line
				context.lineWidth = LINE_WIDTH
				context.lineJoin = 'round'
				context.beginPath()
				for (const stroke of STROKES) tracePartially(context, stroke, animated ? progressAt(seconds, stroke.delay) : 1)
				context.stroke()
				context.restore()
			},
		}
	},
}
