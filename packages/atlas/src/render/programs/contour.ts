import { EasingUtils, FrameUtils, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, clamp, createSurface, mix, panAt } from './surface'
import type { TLook } from './surface'

const CELL_PIXELS = 15
const FINE_PIXELS = CELL_PIXELS / 2
const TERRAIN_SHARE_OF_TIME = 0.35
const MILLISECONDS_PER_SECOND = 1000
const LEVELS = 15
const BASE_LEVEL = 0.2
const LEVEL_STEP = 0.66 / LEVELS
const INDEX_LEVEL_EVERY = 4
const DRIFT_PER_SECOND = 0.011
const POINTER_HILL = 0.17
const POINTER_REACH = 0.19
const HIKE_SECONDS = 46
const HIKE_POINTS = 90
const METERS_PER_LEVEL = 50
const PALETTES = {
	dark: { low: [9, 24, 34], high: [52, 82, 74], shade: 1.5, line: 'rgba(122, 196, 180, 0.3)', indexLine: 'rgba(150, 224, 204, 0.62)', grid: 'rgba(140, 200, 210, 0.07)', label: 'rgba(182, 238, 222, 0.85)', labelBack: 'rgba(18, 36, 42, 0.92)', trail: 'rgba(255, 158, 84, 0.95)', hiker: '#ffd9a8' },
	light: { low: [206, 228, 206], high: [255, 240, 214], shade: 0.9, line: 'rgba(158, 106, 58, 0.36)', indexLine: 'rgba(140, 84, 40, 0.72)', grid: 'rgba(60, 110, 150, 0.13)', label: 'rgba(110, 62, 26, 0.95)', labelBack: 'rgba(242, 236, 212, 0.92)', trail: 'rgba(206, 50, 40, 0.95)', hiker: '#ffffff' },
} as const
const ANCHORS = { dark: '#2a4a4e', light: '#6a9c86' } as const

type TSceneLook = TLook<typeof PALETTES>
const TRAIL_STOPS: readonly TPoint[] = [{ x: 0.12, y: 0.78 }, { x: 0.24, y: 0.6 }, { x: 0.34, y: 0.66 }, { x: 0.44, y: 0.46 }, { x: 0.56, y: 0.5 }, { x: 0.66, y: 0.32 }, { x: 0.78, y: 0.36 }, { x: 0.88, y: 0.18 }]

function curveAt(stops: readonly TPoint[], progress: number): TPoint {
	const scaled = clamp(progress) * (stops.length - 1)
	const index = Math.min(stops.length - 2, Math.floor(scaled))
	const local = scaled - index
	const before = stops[Math.max(0, index - 1)]
	const start = stops[index]
	const end = stops[index + 1]
	const after = stops[Math.min(stops.length - 1, index + 2)]
	const axis = (key: 'x' | 'y') => 0.5 * (2 * start[key] + (end[key] - before[key]) * local + (2 * before[key] - 5 * start[key] + 4 * end[key] - after[key]) * local ** 2 + (3 * start[key] - before[key] - 3 * end[key] + after[key]) * local ** 3)
	return { x: axis('x'), y: axis('y') }
}

export const contour: TCanvasProgram = {
	scale: 0.9,
	create: ({ width, height }, emit) => {
		const noise = new ValueNoise(90)
		const unit = Math.min(width, height)
		const columns = Math.ceil(width / CELL_PIXELS) + 2
		const rows = Math.ceil(height / CELL_PIXELS) + 2
		const heights = new Float32Array(columns * rows)
		const pulses: { readonly x: number; readonly y: number; age: number }[] = []
		const hill = { x: width / 2, y: height / 2, strength: 0 }
		const scene = byLook(PALETTES, ANCHORS, (look) => look.palette)
		const fineColumns = columns * 2 - 1
		const fineRows = rows * 2 - 1
		const fineHeights = new Float32Array(fineColumns * fineRows)
		const terrain = createSurface(width, height)
		let refreshedAt = -Infinity
		let terrainSeconds = 0
		let refreshedPalette: unknown
		const relief = createSurface(columns, rows)
		const reliefImage = relief.context.createImageData(columns, rows)

		const measure = (seconds: number) => {
			const drift = seconds * DRIFT_PER_SECOND
			const frequency = 2.7 / unit
			const reachSquared = (unit * POINTER_REACH) ** 2
			for (let row = 0; row < rows; row++) {
				for (let column = 0; column < columns; column++) {
					const x = column * CELL_PIXELS
					const y = row * CELL_PIXELS
					const broad = noise.at(x * frequency + drift, y * frequency + drift * 0.6)
					const middle = noise.at(x * frequency * 2.3 - drift * 1.4 + 31, y * frequency * 2.3 + drift + 17)
					const fine = noise.at(x * frequency * 4.8 + 70, y * frequency * 4.8 - drift * 2 + 50)
					let value = broad * 0.62 + middle * 0.28 + fine * 0.1
					if (hill.strength > 0.01) value += hill.strength * POINTER_HILL * Math.exp(-((x - hill.x) ** 2 + (y - hill.y) ** 2) / reachSquared)
					for (const pulse of pulses) {
						const front = Math.hypot(x - pulse.x, y - pulse.y) - pulse.age * unit * 0.5
						value += 0.07 * (1 - pulse.age / 2) * Math.exp(-((front / (unit * 0.05)) ** 2))
					}
					heights[row * columns + column] = value
				}
			}
		}

		const shadeRelief = (palette: TSceneLook['palette']) => {
			for (let row = 0; row < rows; row++) {
				for (let column = 0; column < columns; column++) {
					const offset = row * columns + column
					const progress = clamp((heights[offset] - 0.22) / 0.56)
					const slope = heights[offset] - heights[Math.max(0, row - 1) * columns + Math.max(0, column - 1)]
					const light = clamp(slope * 260 * palette.shade, -26, 26)
					for (let channel = 0; channel < 3; channel++) reliefImage.data[offset * 4 + channel] = mix(palette.low[channel], palette.high[channel], progress) + light
					reliefImage.data[offset * 4 + 3] = 255
				}
			}
			relief.context.putImageData(reliefImage, 0, 0)
		}

		const between = (before: number, start: number, end: number, after: number) => (9 * (start + end) - before - after) / 16

		const refine = () => {
			for (let row = 0; row < rows; row++) {
				for (let column = 0; column < columns; column++) {
					const offset = row * columns + column
					const target = row * 2 * fineColumns + column * 2
					fineHeights[target] = heights[offset]
					if (column < columns - 1) fineHeights[target + 1] = between(heights[column > 0 ? offset - 1 : offset], heights[offset], heights[offset + 1], heights[column < columns - 2 ? offset + 2 : offset + 1])
				}
			}
			for (let row = 1; row < fineRows; row += 2) {
				const above = row - 1
				const below = row + 1
				const farAbove = Math.max(0, row - 3)
				const farBelow = Math.min(fineRows - 1, row + 3)
				for (let column = 0; column < fineColumns; column++) {
					fineHeights[row * fineColumns + column] = between(fineHeights[farAbove * fineColumns + column], fineHeights[above * fineColumns + column], fineHeights[below * fineColumns + column], fineHeights[farBelow * fineColumns + column])
				}
			}
		}

		const traceLevels = (): readonly Path2D[] => {
			refine()
			const paths = Array.from({ length: LEVELS }, () => new Path2D())
			for (let row = 0; row < fineRows - 1; row++) {
				for (let column = 0; column < fineColumns - 1; column++) {
					const offset = row * fineColumns + column
					const topLeft = fineHeights[offset]
					const topRight = fineHeights[offset + 1]
					const bottomRight = fineHeights[offset + fineColumns + 1]
					const bottomLeft = fineHeights[offset + fineColumns]
					const lowest = Math.max(0, Math.ceil((Math.min(topLeft, topRight, bottomRight, bottomLeft) - BASE_LEVEL) / LEVEL_STEP))
					const highest = Math.min(LEVELS - 1, Math.floor((Math.max(topLeft, topRight, bottomRight, bottomLeft) - BASE_LEVEL) / LEVEL_STEP))
					for (let index = lowest; index <= highest; index++) {
						const level = BASE_LEVEL + index * LEVEL_STEP
						const shape = (topLeft > level ? 8 : 0) | (topRight > level ? 4 : 0) | (bottomRight > level ? 2 : 0) | (bottomLeft > level ? 1 : 0)
						if (shape === 0 || shape === 15) continue
						const left = column * FINE_PIXELS
						const top = row * FINE_PIXELS
						const topX = left + ((level - topLeft) / (topRight - topLeft)) * FINE_PIXELS
						const rightY = top + ((level - topRight) / (bottomRight - topRight)) * FINE_PIXELS
						const bottomX = left + ((level - bottomLeft) / (bottomRight - bottomLeft)) * FINE_PIXELS
						const leftY = top + ((level - topLeft) / (bottomLeft - topLeft)) * FINE_PIXELS
						const segment = (startX: number, startY: number, endX: number, endY: number) => {
							paths[index].moveTo(startX, startY)
							paths[index].lineTo(endX, endY)
						}
						switch (shape) {
							case 1: case 14: segment(left, leftY, bottomX, top + FINE_PIXELS); break
							case 2: case 13: segment(bottomX, top + FINE_PIXELS, left + FINE_PIXELS, rightY); break
							case 3: case 12: segment(left, leftY, left + FINE_PIXELS, rightY); break
							case 4: case 11: segment(topX, top, left + FINE_PIXELS, rightY); break
							case 6: case 9: segment(topX, top, bottomX, top + FINE_PIXELS); break
							case 7: case 8: segment(left, leftY, topX, top); break
							case 5: segment(left, leftY, topX, top); segment(bottomX, top + FINE_PIXELS, left + FINE_PIXELS, rightY); break
							case 10: segment(topX, top, left + FINE_PIXELS, rightY); segment(left, leftY, bottomX, top + FINE_PIXELS); break
						}
					}
				}
			}
			return paths
		}

		const labelPlaces = (level: number): readonly { readonly x: number; readonly y: number; readonly angle: number }[] => {
			const places: { x: number; y: number; angle: number }[] = []
			for (const portion of [0.22, 0.58, 0.86]) {
				const column = Math.round(columns * (portion + (level * 7) % 0.1))
				for (let row = 3; row < rows - 4; row++) {
					const offset = row * columns + Math.min(columns - 2, column)
					if (heights[offset] > level === heights[offset + columns] > level) continue
					const slopeX = heights[offset + 1] - heights[offset - 1]
					const slopeY = heights[offset + columns] - heights[offset - columns]
					const angle = Math.atan2(slopeX, -slopeY)
					places.push({ x: column * CELL_PIXELS, y: (row + (level - heights[offset]) / (heights[offset + columns] - heights[offset])) * CELL_PIXELS, angle: Math.abs(angle) > Math.PI / 2 ? angle + Math.PI : angle })
					break
				}
			}
			return places
		}

		const drawTerrain = (context: TCanvasContext, palette: TSceneLook['palette'], seconds: number) => {
			measure(seconds)
			shadeRelief(palette)
			context.imageSmoothingQuality = 'high'
			context.drawImage(relief.canvas, -CELL_PIXELS / 2, -CELL_PIXELS / 2, columns * CELL_PIXELS, rows * CELL_PIXELS)
			traceLevels().forEach((path, index) => {
				const major = index % INDEX_LEVEL_EVERY === 0
				context.strokeStyle = major ? palette.indexLine : palette.line
				context.lineWidth = major ? 1.7 : 1
				context.stroke(path)
			})
			context.strokeStyle = palette.grid
			context.lineWidth = 1
			context.beginPath()
			const gridStep = unit * 0.16
			for (let x = gridStep / 2; x < width; x += gridStep) { context.moveTo(x, 0); context.lineTo(x, height) }
			for (let y = gridStep / 2; y < height; y += gridStep) { context.moveTo(0, y); context.lineTo(width, y) }
			context.stroke()
			context.font = `600 ${Math.max(9, Math.round(unit * 0.0125))}px 'IBM Plex Sans', system-ui, sans-serif`
			context.textAlign = 'center'
			context.textBaseline = 'middle'
			for (let index = INDEX_LEVEL_EVERY; index < LEVELS; index += INDEX_LEVEL_EVERY) {
				for (const place of labelPlaces(BASE_LEVEL + index * LEVEL_STEP)) {
					const text = String(400 + index * METERS_PER_LEVEL)
					const half = context.measureText(text).width / 2 + 4
					context.save()
					context.translate(place.x, place.y)
					context.rotate(place.angle)
					context.fillStyle = palette.labelBack
					context.fillRect(-half, -7, half * 2, 14)
					context.fillStyle = palette.label
					context.fillText(text, 0, 0.5)
					context.restore()
				}
			}
		}

		return {
			pointerDown: (point) => {
				emit?.('pulse', { pan: panAt(point.x, width) })
				pulses.push({ ...point, age: 0 })
				if (pulses.length > 4) pulses.shift()
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings, animated }) => {
				const palette = scene(settings)
				const follow = Math.min(1, deltaSeconds * 3)
				if (pointer !== undefined) {
					hill.x += (pointer.x - hill.x) * follow
					hill.y += (pointer.y - hill.y) * follow
				}
				const target = pointer === undefined || !animated ? 0 : 1
				hill.strength += (target - hill.strength) * follow
				pulses.forEach((pulse) => (pulse.age += deltaSeconds))
				while (pulses.length > 0 && pulses[0].age > 2) pulses.shift()
				if (refreshedPalette !== palette || !animated || seconds - refreshedAt >= terrainSeconds / TERRAIN_SHARE_OF_TIME) {
					refreshedAt = seconds
					refreshedPalette = palette
					const start = FrameUtils.now()
					drawTerrain(terrain.context, palette, seconds)
					terrainSeconds = mix(terrainSeconds, (FrameUtils.now() - start) / MILLISECONDS_PER_SECOND, 0.2)
				}
				context.drawImage(terrain.canvas, 0, 0, width, height)
				const progress = animated ? EasingUtils.easeInOut(clamp((seconds % HIKE_SECONDS) / (HIKE_SECONDS * 0.86))) : 0.7
				const place = (portion: number) => {
					const point = curveAt(TRAIL_STOPS, portion)
					return { x: point.x * width, y: point.y * height }
				}
				context.strokeStyle = palette.trail
				context.lineWidth = Math.max(2, unit * 0.0032)
				context.lineCap = 'round'
				context.setLineDash([unit * 0.009, unit * 0.011])
				context.beginPath()
				for (let index = 0; index <= HIKE_POINTS * progress; index++) {
					const point = place(index / HIKE_POINTS)
					if (index === 0) context.moveTo(point.x, point.y)
					else context.lineTo(point.x, point.y)
				}
				const head = place(progress)
				context.lineTo(head.x, head.y)
				context.stroke()
				context.setLineDash([])
				const start = place(0)
				const mark = unit * 0.008
				context.lineWidth = 2
				context.strokeRect(start.x - mark, start.y - mark, mark * 2, mark * 2)
				const ripple = (seconds % 1.8) / 1.8
				context.globalAlpha = (1 - ripple) * 0.8
				context.beginPath()
				context.arc(head.x, head.y, unit * (0.008 + ripple * 0.022), 0, Math.PI * 2)
				context.stroke()
				context.globalAlpha = 1
				context.fillStyle = palette.trail
				context.beginPath()
				context.arc(head.x, head.y, unit * 0.0085, 0, Math.PI * 2)
				context.fill()
				context.fillStyle = palette.hiker
				context.beginPath()
				context.arc(head.x, head.y, unit * 0.004, 0, Math.PI * 2)
				context.fill()
			},
		}
	},
}
