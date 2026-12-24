import { Random, ValueNoise } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, createSurface, glowSprite, mix, painted, panAt } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const LIGHT_COUNT = 90
const BEAD_COUNT = 520
const LENS_COUNT = 46
const RUNNER_COUNT = 13
const BLUR_FACTOR = 6
const PALETTES = {
	dark: {
		sky: ['#0b1220', '#16233a', '#2a2436'], building: 'rgba(6, 10, 20, 0.55)',
		lights: ['rgba(255, 178, 92, 0.9)', 'rgba(255, 120, 84, 0.85)', 'rgba(120, 190, 255, 0.8)', 'rgba(255, 222, 160, 0.85)', 'rgba(110, 255, 214, 0.7)', 'rgba(255, 96, 140, 0.75)'],
		mist: 'rgb(150, 178, 214)', mistAlpha: 0.13, lightAlpha: 1, blend: 'lighter', dropEdge: 'rgba(4, 8, 18, 0.6)', dropShine: 'rgba(235, 244, 255, 0.85)', dropFill: 'rgba(190, 212, 240, 0.16)',
	},
	light: {
		sky: ['#c3d0dd', '#dbe3ea', '#e9e4de'], building: 'rgba(104, 124, 146, 0.32)',
		lights: ['rgba(255, 196, 120, 0.75)', 'rgba(255, 150, 120, 0.6)', 'rgba(140, 190, 235, 0.7)', 'rgba(255, 238, 200, 0.85)', 'rgba(150, 220, 205, 0.6)', 'rgba(240, 150, 175, 0.55)'],
		mist: 'rgb(255, 255, 255)', mistAlpha: 0.34, lightAlpha: 0.85, blend: 'source-over', dropEdge: 'rgba(58, 78, 102, 0.42)', dropShine: 'rgba(255, 255, 255, 0.95)', dropFill: 'rgba(255, 255, 255, 0.28)',
	},
} as const
const ANCHORS = { dark: '#16233a', light: '#7f9dbe' } as const

type TSceneLook = TLook<typeof PALETTES>

type TRunner = { x: number; y: number; radius: number; speed: number; seed: number; sinceTrail: number }

function paintCity(look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const palette = look.palette
	const random = new Random(204)
	const small = painted(width / BLUR_FACTOR, height / BLUR_FACTOR, (context) => {
		context.scale(1 / BLUR_FACTOR, 1 / BLUR_FACTOR)
		const sky = context.createLinearGradient(0, 0, 0, height)
		palette.sky.forEach((color, index) => sky.addColorStop(index / (palette.sky.length - 1), color))
		context.fillStyle = sky
		context.fillRect(0, 0, width, height)
		context.fillStyle = palette.building
		let left = -20
		while (left < width) {
			const buildingWidth = width * (0.04 + random.uniform() * 0.08)
			const buildingHeight = height * (0.22 + random.uniform() * 0.42)
			context.fillRect(left, height - buildingHeight, buildingWidth, buildingHeight)
			left += buildingWidth * (0.7 + random.uniform() * 0.5)
		}
	})
	return painted(width, height, (context) => {
		context.imageSmoothingQuality = 'high'
		context.drawImage(small, 0, 0, width, height)
	})
}

function paintDisc(color: string): TSurface['canvas'] {
	const size = 128
	return painted(size, size, (context) => {
		const middle = size / 2
		const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, middle)
		gradient.addColorStop(0, color.replace(/[\d.]+\)$/, '0.42)'))
		gradient.addColorStop(0.8, color.replace(/[\d.]+\)$/, '0.5)'))
		gradient.addColorStop(0.92, color)
		gradient.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
		context.fillStyle = gradient
		context.fillRect(0, 0, size, size)
	})
}

function paintDrop(look: TSceneLook): TSurface['canvas'] {
	const palette = look.palette
	const size = 64
	return painted(size, size, (context) => {
		const middle = size / 2
		const radius = middle - 2
		const body = context.createRadialGradient(middle, middle * 0.72, radius * 0.1, middle, middle, radius)
		body.addColorStop(0, palette.dropFill)
		body.addColorStop(0.72, palette.dropFill)
		body.addColorStop(0.94, palette.dropEdge)
		body.addColorStop(1, 'rgba(0, 0, 0, 0)')
		context.fillStyle = body
		context.beginPath()
		context.arc(middle, middle, radius, 0, TURN)
		context.fill()
		context.fillStyle = palette.dropShine
		context.beginPath()
		context.ellipse(middle * 0.72, middle * 0.62, radius * 0.17, radius * 0.1, -0.7, 0, TURN)
		context.fill()
		context.globalAlpha = 0.4
		context.strokeStyle = palette.dropShine
		context.lineWidth = 2
		context.beginPath()
		context.arc(middle, middle, radius * 0.74, 0.5, 2.1)
		context.stroke()
	})
}

export const rain: TCanvasProgram = {
	scale: 0.75,
	create: ({ width, height }, emit) => {
		const random = new Random(31)
		const noise = new ValueNoise(12)
		const unit = Math.min(width, height)
		const lights = Array.from({ length: LIGHT_COUNT }, () => {
			const depth = random.uniform()
			return { x: random.uniform(), y: 0.34 + random.uniform() * 0.6, radius: unit * mix(0.012, 0.062, depth ** 1.6), tint: random.int(0, 5), phase: random.uniform() * TURN, speed: 0.15 + random.uniform() * 0.5, drift: random.chance(0.35) ? (random.uniform() - 0.5) * 0.012 : 0 }
		})
		const beadRadius = () => unit * (0.0018 + random.uniform() ** 4 * 0.0075)
		const lenses = Array.from({ length: LENS_COUNT }, () => ({ x: random.uniform() * width, y: random.uniform() * height, radius: unit * (0.008 + random.uniform() ** 2 * 0.012) }))
		const spawn = (scattered: boolean): TRunner => ({ x: random.uniform() * width, y: scattered ? random.uniform() * height : -20, radius: unit * (0.008 + random.uniform() * 0.009), speed: 0.4 + random.uniform(), seed: random.uniform() * 200, sinceTrail: 0 })
		const runners = Array.from({ length: RUNNER_COUNT }, () => spawn(true))
		const scene = byLook(PALETTES, ANCHORS, (look) => {
			const drop = paintDrop(look)
			const beads = createSurface(width, height)
			const wet = createSurface(width / 2, height / 2)
			wet.context.scale(0.5, 0.5)
			wet.context.fillStyle = look.palette.mist
			wet.context.fillRect(0, 0, width, height)
			for (let index = 0; index < BEAD_COUNT; index++) {
				const radius = beadRadius()
				beads.context.drawImage(drop, random.uniform() * width - radius, random.uniform() * height - radius, radius * 2, radius * 2.2)
			}
			return { palette: look.palette, city: paintCity(look, width, height), discs: look.palette.lights.map(paintDisc), halos: look.palette.lights.map((color) => glowSprite(64, color, color, 0.1)), drop, beads, wet, mirror: createSurface(width / 8, height / 8) }
		})
		type TScene = ReturnType<typeof scene>

		const drawLights = (context: TCanvasContext, seconds: number, current: TScene) => {
			context.globalCompositeOperation = current.palette.blend
			lights.forEach((light) => {
				const x = (((light.x + seconds * light.drift) % 1) + 1) % 1 * (width + light.radius * 4) - light.radius * 2
				const y = light.y * height
				context.globalAlpha = current.palette.lightAlpha * (0.5 + 0.25 * Math.sin(seconds * light.speed + light.phase))
				context.drawImage(current.discs[light.tint], x - light.radius, y - light.radius, light.radius * 2, light.radius * 2)
				context.globalAlpha *= 0.3
				context.drawImage(current.halos[light.tint], x - light.radius * 3, y - light.radius * 3, light.radius * 6, light.radius * 6)
			})
			context.globalAlpha = 1
			context.globalCompositeOperation = 'source-over'
		}

		const drawLens = (context: TCanvasContext, x: number, y: number, radius: number, stretch: number, current: TScene) => {
			const { canvas } = current.mirror
			const reachX = radius * 9
			const reachY = radius * 9
			const sourceWidth = (reachX * 2) / 8
			const sourceHeight = (reachY * 2) / 8
			const sourceX = Math.min(Math.max((x - reachX) / 8, 0), Math.max(0, canvas.width - sourceWidth))
			const sourceY = Math.min(Math.max((y - reachY) / 8, 0), Math.max(0, canvas.height - sourceHeight))
			context.save()
			context.beginPath()
			context.ellipse(x, y, radius, radius * stretch, 0, 0, TURN)
			context.clip()
			context.translate(x, y)
			context.scale(-1, -1)
			context.drawImage(canvas, sourceX, sourceY, sourceWidth, sourceHeight, -radius, -radius * stretch, radius * 2, radius * 2 * stretch)
			context.restore()
			context.drawImage(current.drop, x - radius * 1.06, y - radius * stretch * 1.06, radius * 2.12, radius * 2.12 * stretch)
		}

		const slide = (runner: TRunner, seconds: number, deltaSeconds: number, current: TScene) => {
			const impulse = noise.at(runner.seed + seconds * 0.55, runner.seed)
			const velocity = Math.max(0, impulse - 0.42) ** 1.5 * unit * 2.4 * runner.speed
			const previousY = runner.y
			runner.y += velocity * deltaSeconds
			runner.x += (noise.at(runner.y / (unit * 0.05), runner.seed) - 0.5) * velocity * deltaSeconds * 0.5
			const travelled = runner.y - previousY
			if (travelled <= 0) return
			for (const [surface, thickness, strength] of [[current.beads, 1.7, 1], [current.wet, 1.4, 0.7]] as const) {
				surface.context.globalCompositeOperation = 'destination-out'
				surface.context.fillStyle = `rgba(0, 0, 0, ${strength})`
				surface.context.fillRect(runner.x - (runner.radius * thickness) / 2, previousY - runner.radius, runner.radius * thickness, travelled + runner.radius)
				surface.context.globalCompositeOperation = 'source-over'
			}
			runner.sinceTrail += travelled
			if (runner.sinceTrail > runner.radius * (1.4 + random.uniform() * 3)) {
				const radius = runner.radius * (0.14 + random.uniform() * 0.24)
				current.beads.context.drawImage(current.drop, runner.x + (random.uniform() - 0.5) * runner.radius * 0.7 - radius, runner.y - runner.radius * 2.2, radius * 2, radius * 2.4)
				runner.sinceTrail = 0
			}
			if (runner.y > height + runner.radius * 3) Object.assign(runner, spawn(false))
		}

		const condense = (deltaSeconds: number, current: TScene) => {
			const { wet, beads, palette } = current
			if (random.chance(Math.min(1, deltaSeconds * 4))) {
				wet.context.globalAlpha = 0.05
				wet.context.fillStyle = palette.mist
				wet.context.fillRect(0, 0, width, height)
				wet.context.globalAlpha = 1
			}
			if (random.chance(Math.min(1, deltaSeconds * 14))) {
				const radius = beadRadius()
				beads.context.drawImage(current.drop, random.uniform() * width - radius, random.uniform() * height - radius, radius * 2, radius * 2.2)
			}
		}

		return {
			pointerDown: (point) => {
				emit?.('drop', { pan: panAt(point.x, width) })
				Object.assign(runners[random.int(0, runners.length - 1)], { ...spawn(false), x: point.x, y: point.y, radius: unit * 0.017, speed: 1.6 })
			},
			frame: ({ context, seconds, deltaSeconds, settings, animated }) => {
				const current = scene(settings)
				context.drawImage(current.city, 0, 0, width, height)
				drawLights(context, seconds, current)
				current.mirror.context.drawImage(context.canvas as HTMLCanvasElement, 0, 0, current.mirror.canvas.width, current.mirror.canvas.height)
				if (animated) {
					condense(deltaSeconds, current)
					runners.forEach((runner) => slide(runner, seconds, deltaSeconds, current))
				}
				context.globalAlpha = current.palette.mistAlpha
				context.drawImage(current.wet.canvas, 0, 0, width, height)
				context.globalAlpha = 1
				context.drawImage(current.beads.canvas, 0, 0)
				lenses.forEach((lens) => drawLens(context, lens.x, lens.y, lens.radius, 1.08, current))
				runners.forEach((runner) => drawLens(context, runner.x, runner.y, runner.radius, 1.3, current))
			},
		}
	},
}
