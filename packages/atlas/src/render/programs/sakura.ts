import { Random, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, painted, withAlpha } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const PETAL_COUNT = 84
const SPRITE_SIZE = 48
const BLOSSOM_SIZE = 72
const PALETTES = {
	dark: {
		sky: ['#150c26', '#3b1a42', '#8a3f62'], disc: '#ffe9ec', discGlow: 'rgba(255, 190, 206, 0.6)', discPlace: { x: 0.24, y: 0.26, radius: 0.09 },
		hills: ['rgba(96, 48, 92, 0.75)', 'rgba(62, 30, 70, 0.9)', 'rgba(34, 17, 46, 1)'], snow: 'rgba(255, 224, 236, 0.55)', bark: ['#2a1420', '#5b3242'], petals: [['#ffc4d8', '#f57fa8'], ['#ffd9e6', '#ee92b4'], ['#fff0f5', '#f7a9c4']], stamen: '#ffe08a',
	},
	light: {
		sky: ['#cfe7f7', '#fdeef3', '#ffd9e2'], disc: '#ffffff', discGlow: 'rgba(255, 246, 224, 0.95)', discPlace: { x: 0.24, y: 0.24, radius: 0.075 },
		hills: ['rgba(190, 200, 226, 0.75)', 'rgba(214, 184, 208, 0.85)', 'rgba(236, 176, 196, 0.95)'], snow: 'rgba(255, 255, 255, 0.95)', bark: ['#5a3a34', '#8d6256'], petals: [['#ffd3e0', '#f08aae'], ['#ffe6ee', '#f3a4bf'], ['#fff7fa', '#f8bed0']], stamen: '#e3a63a',
	},
} as const
const ANCHORS = { dark: '#f57fa8', light: '#f08aae' } as const

type TSceneLook = TLook<typeof PALETTES>
const BOUGHS: readonly { readonly points: readonly TPoint[]; readonly thickness: number }[] = [
	{ points: [{ x: 1.03, y: -0.02 }, { x: 0.93, y: 0.07 }, { x: 0.82, y: 0.09 }, { x: 0.71, y: 0.17 }, { x: 0.6, y: 0.16 }, { x: 0.49, y: 0.24 }], thickness: 0.032 },
	{ points: [{ x: 0.93, y: 0.07 }, { x: 0.88, y: 0.2 }, { x: 0.8, y: 0.29 }, { x: 0.76, y: 0.4 }], thickness: 0.017 },
	{ points: [{ x: 0.82, y: 0.09 }, { x: 0.75, y: 0.03 }, { x: 0.66, y: 0.02 }], thickness: 0.012 },
	{ points: [{ x: 0.71, y: 0.17 }, { x: 0.66, y: 0.27 }, { x: 0.6, y: 0.31 }], thickness: 0.01 },
	{ points: [{ x: 1.02, y: 0.3 }, { x: 0.95, y: 0.35 }, { x: 0.9, y: 0.46 }], thickness: 0.013 },
]

function tracePetal(context: TCanvasContext, length: number): void {
	context.beginPath()
	context.moveTo(0, 0)
	context.bezierCurveTo(-length * 0.55, -length * 0.28, -length * 0.48, -length * 0.92, -length * 0.13, -length)
	context.lineTo(0, -length * 0.86)
	context.lineTo(length * 0.13, -length)
	context.bezierCurveTo(length * 0.48, -length * 0.92, length * 0.55, -length * 0.28, 0, 0)
	context.closePath()
}

function paintPetal(colors: readonly [string, string]): TSurface['canvas'] {
	return painted(SPRITE_SIZE, SPRITE_SIZE, (context) => {
		context.translate(SPRITE_SIZE / 2, SPRITE_SIZE * 0.94)
		const gradient = context.createLinearGradient(0, 0, 0, -SPRITE_SIZE * 0.88)
		gradient.addColorStop(0, colors[1])
		gradient.addColorStop(0.75, colors[0])
		context.fillStyle = gradient
		tracePetal(context, SPRITE_SIZE * 0.88)
		context.fill()
	})
}

function paintBlossom(colors: readonly [string, string], stamen: string, outline: string): TSurface['canvas'] {
	return painted(BLOSSOM_SIZE, BLOSSOM_SIZE, (context) => {
		context.translate(BLOSSOM_SIZE / 2, BLOSSOM_SIZE / 2)
		for (let petal = 0; petal < 5; petal++) {
			context.save()
			context.rotate((petal / 5) * TURN)
			const gradient = context.createLinearGradient(0, 0, 0, -BLOSSOM_SIZE * 0.47)
			gradient.addColorStop(0, colors[1])
			gradient.addColorStop(0.6, colors[0])
			context.fillStyle = gradient
			context.strokeStyle = outline
			tracePetal(context, BLOSSOM_SIZE * 0.47)
			context.fill()
			context.stroke()
			context.restore()
		}
		context.strokeStyle = colors[1]
		context.fillStyle = stamen
		for (let thread = 0; thread < 9; thread++) {
			const angle = (thread / 9) * TURN + 0.2
			const reach = BLOSSOM_SIZE * (thread % 2 === 0 ? 0.17 : 0.13)
			context.beginPath()
			context.moveTo(0, 0)
			context.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach)
			context.stroke()
			context.beginPath()
			context.arc(Math.cos(angle) * reach, Math.sin(angle) * reach, 1.7, 0, TURN)
			context.fill()
		}
	})
}

function paintScenery(look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const palette = look.palette
	const noise = new ValueNoise(14)
	const unit = Math.min(width, height)
	return painted(width, height, (context) => {
		const sky = context.createLinearGradient(0, 0, 0, height * 0.9)
		palette.sky.forEach((color, index) => sky.addColorStop(index / 2, color))
		context.fillStyle = sky
		context.fillRect(0, 0, width, height)
		const discX = palette.discPlace.x * width
		const discY = palette.discPlace.y * height
		const discRadius = palette.discPlace.radius * unit
		const halo = context.createRadialGradient(discX, discY, discRadius * 0.8, discX, discY, discRadius * 6)
		halo.addColorStop(0, palette.discGlow)
		halo.addColorStop(0.3, withAlpha(palette.discGlow, 0.18))
		halo.addColorStop(1, withAlpha(palette.discGlow, 0))
		context.fillStyle = halo
		context.fillRect(0, 0, width, height)
		context.fillStyle = palette.disc
		context.beginPath()
		context.arc(discX, discY, discRadius, 0, TURN)
		context.fill()
		const peakX = width * 0.46
		const peakY = height * 0.47
		const slope = (x: number) => peakY + Math.abs(x - peakX) ** 0.82 * unit ** 0.18 * 0.72
		const mountain = new Path2D()
		mountain.moveTo(0, height)
		for (let x = 0; x <= width; x += 6) mountain.lineTo(x, Math.max(peakY + unit * 0.012, slope(x)) + noise.at(x * 0.05, 3) * unit * 0.008)
		mountain.lineTo(width, height)
		mountain.closePath()
		context.fillStyle = palette.hills[0]
		context.fill(mountain)
		context.save()
		context.clip(mountain)
		context.fillStyle = palette.snow
		context.beginPath()
		context.moveTo(peakX - unit * 0.3, peakY - 10)
		for (let step = 0; step <= 26; step++) context.lineTo(peakX - unit * 0.24 + (step / 26) * unit * 0.48, peakY + unit * (0.075 + (step % 2 === 0 ? 0.045 : 0) + noise.at(step * 0.8, 9) * 0.035))
		context.lineTo(peakX + unit * 0.3, peakY - 10)
		context.closePath()
		context.fill()
		context.restore()
		for (const [index, base, reach] of [[1, 0.8, 0.12], [2, 0.93, 0.13]] as const) {
			context.fillStyle = palette.hills[index]
			context.beginPath()
			context.moveTo(0, height)
			for (let x = 0; x <= width + 10; x += 10) context.lineTo(x, (base - noise.fractal((x / width) * 3.2 + index * 7, index, { octaves: 3 }) * reach) * height)
			context.lineTo(width, height)
			context.closePath()
			context.fill()
		}
	})
}

function pointAlong(points: readonly TPoint[], progress: number): TPoint {
	const scaled = progress * (points.length - 1)
	const index = Math.min(points.length - 2, Math.floor(scaled))
	const local = scaled - index
	const eased = local * local * (3 - 2 * local)
	return { x: points[index].x + (points[index + 1].x - points[index].x) * local, y: points[index].y + (points[index + 1].y - points[index].y) * (local * 0.6 + eased * 0.4) }
}

function paintTree(look: TSceneLook, width: number, height: number, blossoms: readonly TSurface['canvas'][]): TSurface['canvas'] {
	const palette = look.palette
	const random = new Random(52)
	const unit = Math.min(width, height)
	return painted(width, height, (context) => {
		const flowers: { readonly x: number; readonly y: number; readonly size: number; readonly angle: number; readonly tint: number }[] = []
		BOUGHS.forEach((bough) => {
			const steps = 70
			for (const layer of [0, 1]) {
				context.strokeStyle = palette.bark[layer]
				context.lineCap = 'round'
				for (let step = 0; step < steps; step++) {
					const start = pointAlong(bough.points, step / steps)
					const end = pointAlong(bough.points, (step + 1) / steps)
					const taper = bough.thickness * unit * (1 - (step / steps) * 0.84)
					context.lineWidth = layer === 0 ? taper : taper * 0.34
					const lift = layer === 0 ? 0 : -taper * 0.2
					context.beginPath()
					context.moveTo(start.x * width, start.y * height + lift)
					context.lineTo(end.x * width, end.y * height + lift)
					context.stroke()
				}
			}
			const clusters = Math.round(bough.points.length * 4.4)
			for (let cluster = 0; cluster < clusters; cluster++) {
				const center = pointAlong(bough.points, 0.12 + (cluster / clusters) * 0.88)
				const amount = 3 + random.int(0, 5)
				for (let flower = 0; flower < amount; flower++) flowers.push({ x: center.x * width + random.normal(0, unit * 0.024), y: center.y * height + random.normal(unit * 0.006, unit * 0.021), size: unit * (0.026 + random.uniform() * 0.028), angle: random.uniform() * TURN, tint: random.int(0, blossoms.length - 1) })
			}
		})
		flowers.sort((left, right) => left.size - right.size)
		flowers.forEach((flower) => {
			context.save()
			context.translate(flower.x, flower.y)
			context.rotate(flower.angle)
			context.scale(1, 0.8)
			context.drawImage(blossoms[flower.tint], -flower.size / 2, -flower.size / 2, flower.size, flower.size)
			context.restore()
		})
	})
}

export const sakura: TCanvasProgram = {
	scale: 0.85,
	create: ({ width, height }) => {
		const noise = new ValueNoise(5)
		const random = new Random(13)
		const unit = Math.min(width, height)
		const petals = Array.from({ length: PETAL_COUNT }, () => {
			const depth = random.uniform()
			return { x: random.uniform(), offset: random.uniform(), depth, size: unit * (0.009 + depth ** 2 * 0.02), speed: 0.03 + depth * 0.045 + random.uniform() * 0.015, spin: random.uniform() * TURN, flip: 0.8 + random.uniform() * 1.6, tint: random.int(0, 2), gustX: 0, gustY: 0 }
		})
		const scene = byLook(PALETTES, ANCHORS, (look) => {
			const palette = look.palette
			const blossoms = palette.petals.map((colors) => paintBlossom(colors, palette.stamen, look.recolor('rgba(200, 80, 120, 0.16)')))
			return { scenery: paintScenery(look, width, height), tree: paintTree(look, width, height, blossoms), petals: palette.petals.map(paintPetal) }
		})
		const view = { x: 0 }
		let clock = 0
		const placeOf = (petal: (typeof petals)[number], seconds: number) => {
			const progress = (petal.offset + seconds * petal.speed) % 1
			const drift = (noise.at(petal.offset * 20, seconds * 0.18) - 0.5) * unit * 0.24
			return { x: (((petal.x - progress * 0.42 + 1) % 1) * 1.1 - 0.05) * width + drift + petal.gustX, y: progress * (height + unit * 0.12) - unit * 0.06 + petal.gustY }
		}
		return {
			pointerMove: (point, previous) => {
				if (previous === undefined) return
				const seconds = clock
				const motionX = point.x - previous.x
				const motionY = point.y - previous.y
				petals.forEach((petal) => {
					const place = placeOf(petal, seconds)
					const strength = Math.max(0, 1 - Math.hypot(place.x - point.x, place.y - point.y) / (unit * 0.16)) * 0.5
					petal.gustX += motionX * strength
					petal.gustY += motionY * strength
				})
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings }) => {
				const current = scene(settings)
				clock = seconds
				view.x += ((pointer === undefined ? 0 : (0.5 - pointer.x / width) * unit * 0.02) - view.x) * Math.min(1, deltaSeconds * 2)
				context.drawImage(current.scenery, 0, 0)
				const drawPetal = (petal: (typeof petals)[number]) => {
					const settle = Math.exp(-deltaSeconds * 0.9)
					petal.gustX *= settle
					petal.gustY *= settle
					const place = placeOf(petal, seconds)
					context.save()
					context.translate(place.x + view.x * petal.depth * 2, place.y)
					context.rotate(petal.spin + Math.sin(seconds * 0.9 + petal.spin) * 1.1 + seconds * 0.35)
					context.scale(1, 0.25 + Math.abs(Math.cos(seconds * petal.flip + petal.spin)) * 0.75)
					context.globalAlpha = 0.55 + petal.depth * 0.45
					context.drawImage(current.petals[petal.tint], -petal.size / 2, -petal.size / 2, petal.size, petal.size)
					context.restore()
				}
				petals.filter((petal) => petal.depth < 0.5).forEach(drawPetal)
				const sway = (noise.at(seconds * 0.2, 8) - 0.5) * 0.016
				context.save()
				context.translate(width, 0)
				context.rotate(sway)
				context.drawImage(current.tree, -width + view.x, 0)
				context.restore()
				petals.filter((petal) => petal.depth >= 0.5).forEach(drawPetal)
			},
		}
	},
}
