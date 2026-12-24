import { Random, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, clamp, createSurface, painted, panAt, shaded, smoothstep } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const RIDGE_STEP = 5
const WASH_WIDTH = 420
const BIRD_COUNT = 9
const MIST_SIZE = { width: 220, height: 70 }
const BLOT_SECONDS = 7
const BLOT_POINTS = 64
const RIDGES = [
	{ seed: 2, base: 0.5, reach: 0.26, detail: 2.1, darkness: 0.2, depth: 0.2 },
	{ seed: 7, base: 0.62, reach: 0.34, detail: 2.6, darkness: 0.36, depth: 0.45 },
	{ seed: 13, base: 0.78, reach: 0.3, detail: 2.2, darkness: 0.62, depth: 0.75 },
	{ seed: 29, base: 0.95, reach: 0.2, detail: 3.2, darkness: 0.9, depth: 1 },
] as const
const BAMBOO = [
	{ x: 0.055, lean: 0.035, thickness: 0.017, darkness: 0.78 },
	{ x: 0.105, lean: -0.02, thickness: 0.011, darkness: 0.45 },
	{ x: 0.018, lean: 0.05, thickness: 0.009, darkness: 0.32 },
] as const
const PALETTES = {
	light: { paper: [243, 237, 222], fibre: [-16, -18, -24], ink: '24, 24, 30', mist: [246, 241, 228], sun: ['rgba(206, 44, 34, 0.94)', 'rgba(222, 74, 54, 0.86)'], sunPlace: { x: 0.7, y: 0.27, radius: 0.105 } },
	dark: { paper: [17, 18, 23], fibre: [14, 14, 17], ink: '196, 202, 214', mist: [19, 20, 26], sun: ['rgba(214, 48, 38, 0.95)', 'rgba(160, 26, 26, 0.9)'], sunPlace: { x: 0.7, y: 0.27, radius: 0.105 } },
} as const
const ANCHORS = { dark: '#c8322a', light: '#c8322a' } as const

type TSceneLook = TLook<typeof PALETTES>

function paintPaper(look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const palette = look.palette
	const noise = new ValueNoise(55)
	const random = new Random(9)
	const grain = shaded(320, 200, (horizontal, vertical) => {
		const cloud = noise.fractal(horizontal * 5, vertical * 4, { octaves: 5 }) - 0.5
		const speck = random.uniform() - 0.5
		const channel = (index: 0 | 1 | 2) => palette.paper[index] + palette.fibre[index] * (cloud * 1.1 + speck * 0.28)
		return [channel(0), channel(1), channel(2), 255]
	})
	return painted(width, height, (context) => {
		context.imageSmoothingQuality = 'high'
		context.drawImage(grain, 0, 0, width, height)
		context.strokeStyle = `rgba(${palette.ink}, 0.05)`
		context.lineWidth = 0.8
		for (let index = 0; index < 150; index++) {
			const startX = random.uniform() * width
			const startY = random.uniform() * height
			const angle = random.uniform() * TURN
			const length = 8 + random.uniform() * 34
			context.beginPath()
			context.moveTo(startX, startY)
			context.quadraticCurveTo(startX + Math.cos(angle) * length * 0.5 + 4, startY + Math.sin(angle) * length * 0.5 - 4, startX + Math.cos(angle) * length, startY + Math.sin(angle) * length)
			context.stroke()
		}
	})
}

function paintRidge(index: number, look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const ridge = RIDGES[index]
	const palette = look.palette
	const noise = new ValueNoise(ridge.seed)
	const margin = width * 0.03
	const span = width + margin * 2
	const crest = (x: number) => {
		const position = (x / width) * ridge.detail
		const peaks = 1 - Math.abs(noise.at(position + 3, ridge.seed) * 2 - 1)
		const rough = noise.fractal(position * 5, ridge.seed + 8, { octaves: 5, gain: 0.55 }) - 0.5
		return (ridge.base - peaks ** 1.5 * ridge.reach + rough * 0.08) * height
	}
	return painted(span, height, (context) => {
		const path = new Path2D()
		path.moveTo(0, height)
		for (let x = 0; x <= span + RIDGE_STEP; x += RIDGE_STEP) path.lineTo(x, crest(x))
		path.lineTo(span, height)
		path.closePath()
		const wash = context.createLinearGradient(0, (ridge.base - ridge.reach) * height, 0, (ridge.base + 0.08) * height)
		wash.addColorStop(0, `rgba(${palette.ink}, ${ridge.darkness})`)
		wash.addColorStop(0.45, `rgba(${palette.ink}, ${ridge.darkness * 0.42})`)
		wash.addColorStop(1, `rgba(${palette.ink}, 0)`)
		context.fillStyle = wash
		context.fill(path)
		context.save()
		context.clip(path)
		const random = new Random(ridge.seed)
		for (let stroke = 0; stroke < 130; stroke++) {
			const x = random.uniform() * span
			const top = crest(x)
			const length = height * (0.025 + random.uniform() * 0.1)
			const lean = (crest(x + 8) - top) * 1.4 + (random.uniform() - 0.5) * 12
			context.strokeStyle = `rgba(${palette.ink}, ${ridge.darkness * (0.08 + random.uniform() * 0.2)})`
			context.lineWidth = 0.8 + random.uniform() * 3.4
			context.lineCap = 'round'
			context.beginPath()
			context.moveTo(x, top)
			context.quadraticCurveTo(x + lean * 0.2, top + length * 0.5, x + lean, top + length)
			context.stroke()
		}
		context.restore()
		context.lineCap = 'round'
		for (let x = 0; x < span; x += RIDGE_STEP) {
			const pressure = noise.at(x * 0.02, ridge.seed + 60)
			context.strokeStyle = `rgba(${palette.ink}, ${ridge.darkness * smoothstep(0.2, 0.7, pressure)})`
			context.lineWidth = 0.6 + pressure ** 2 * 4.2
			context.beginPath()
			context.moveTo(x, crest(x))
			context.lineTo(x + RIDGE_STEP, crest(x + RIDGE_STEP))
			context.stroke()
		}
	})
}

function paintSun(look: TSceneLook, radius: number): TSurface['canvas'] {
	const { sun } = look.palette
	const side = radius * 2.4
	const noise = new ValueNoise(3)
	return painted(side, side, (context) => {
		const gradient = context.createLinearGradient(0, side * 0.1, side * 0.3, side * 0.9)
		gradient.addColorStop(0, sun[0])
		gradient.addColorStop(1, sun[1])
		context.fillStyle = gradient
		context.beginPath()
		for (let step = 0; step <= 120; step++) {
			const angle = (step / 120) * TURN
			const wobble = radius * (0.985 + noise.at(Math.cos(angle) * 4 + 9, Math.sin(angle) * 4 + 9) * 0.05)
			context.lineTo(side / 2 + Math.cos(angle) * wobble, side / 2 + Math.sin(angle) * wobble)
		}
		context.fill()
		context.globalCompositeOperation = 'destination-out'
		for (let row = 0; row < side; row += 3) {
			context.fillStyle = `rgba(0, 0, 0, ${smoothstep(0.55, 0.95, noise.at(row * 0.09, 40)) * 0.35})`
			context.fillRect(0, row, side, 1.6)
		}
	})
}

function paintMist(look: TSceneLook): TSurface['canvas'] {
	const noise = new ValueNoise(71)
	const { mist } = look.palette
	return shaded(MIST_SIZE.width, MIST_SIZE.height, (horizontal, vertical) => {
		const wrapped = Math.min(horizontal, 1 - horizontal) * 2
		const cloud = noise.fractal(wrapped * 3, vertical * 2.5, { octaves: 4 })
		return [mist[0], mist[1], mist[2], smoothstep(0.3, 0.75, cloud) * Math.sin(vertical * Math.PI) * 235]
	})
}

function paintLeaf(context: TCanvasContext, x: number, y: number, angle: number, length: number): void {
	context.save()
	context.translate(x, y)
	context.rotate(angle)
	context.beginPath()
	context.moveTo(0, 0)
	context.bezierCurveTo(length * 0.25, -length * 0.1, length * 0.65, -length * 0.07, length, 0)
	context.bezierCurveTo(length * 0.65, length * 0.045, length * 0.25, length * 0.07, 0, 0)
	context.fill()
	context.restore()
}

export const ink: TCanvasProgram = {
	scale: 0.9,
	create: ({ width, height }, emit) => {
		const random = new Random(18)
		const noise = new ValueNoise(6)
		const unit = Math.min(width, height)
		const birds = Array.from({ length: BIRD_COUNT }, (_unused, index) => ({ row: Math.ceil(index / 2), side: index % 2 === 0 ? 1 : -1, phase: random.uniform() * TURN, size: unit * (0.011 + random.uniform() * 0.005), jitter: (random.uniform() - 0.5) * 0.02 }))
		const culms = BAMBOO.map((stalk) => ({
			...stalk,
			sprigs: Array.from({ length: 9 }, () => ({ level: 0.12 + random.uniform() * 0.7, side: random.chance(0.7) ? 1 : -1, leaves: Array.from({ length: random.int(3, 5) }, () => ({ angle: (random.uniform() - 0.35) * 1.3, length: unit * (0.05 + random.uniform() * 0.07) })) })),
		}))
		const blots: { readonly x: number; readonly y: number; readonly radius: number; readonly seed: number; age: number }[] = []
		const view = { x: 0 }
		const scene = byLook(PALETTES, ANCHORS, (look) => ({
			palette: look.palette,
			paper: paintPaper(look, width, height),
			ridges: RIDGES.map((_ridge, index) => paintRidge(index, look, width, height)),
			sun: paintSun(look, unit * look.palette.sunPlace.radius),
			mist: paintMist(look),
			blotSurface: createSurface(WASH_WIDTH, WASH_WIDTH),
		}))
		type TScene = ReturnType<typeof scene>

		const drawBamboo = (context: TCanvasContext, seconds: number, current: TScene) => {
			culms.forEach((stalk, index) => {
				const sway = (noise.at(seconds * 0.22, index * 5) - 0.5) * unit * 0.05
				const spine = (progress: number): TPoint => ({ x: (stalk.x + stalk.lean * progress) * width + sway * progress ** 2, y: height * (1.03 - progress * 1.08) })
				const thickness = unit * stalk.thickness
				const segments = 8
				for (let segment = 0; segment < segments; segment++) {
					const start = spine((segment + 0.02) / segments)
					const end = spine((segment + 0.97) / segments)
					const tone = context.createLinearGradient(start.x - thickness / 2, 0, start.x + thickness / 2, 0)
					tone.addColorStop(0, `rgba(${current.palette.ink}, ${stalk.darkness})`)
					tone.addColorStop(0.45, `rgba(${current.palette.ink}, ${stalk.darkness * 0.4})`)
					tone.addColorStop(1, `rgba(${current.palette.ink}, ${stalk.darkness * 0.85})`)
					context.strokeStyle = tone
					context.lineCap = 'butt'
					context.lineWidth = thickness * (1 - (segment / segments) * 0.35)
					context.beginPath()
					context.moveTo(start.x, start.y)
					context.lineTo(end.x, end.y)
					context.stroke()
					context.strokeStyle = `rgba(${current.palette.ink}, ${Math.min(1, stalk.darkness * 1.2)})`
					context.lineWidth = Math.max(1, thickness * 0.14)
					context.beginPath()
					context.moveTo(end.x - thickness * 0.62, end.y + 1)
					context.lineTo(end.x + thickness * 0.62, end.y - 1)
					context.stroke()
				}
				context.fillStyle = `rgba(${current.palette.ink}, ${stalk.darkness})`
				stalk.sprigs.forEach((sprig, sprigIndex) => {
					const origin = spine(sprig.level)
					const flutter = (noise.at(seconds * 0.6 + sprigIndex * 3, index * 9 + 40) - 0.5) * 0.36
					const tipX = origin.x + sprig.side * unit * 0.035
					const tipY = origin.y + unit * 0.004
					context.strokeStyle = `rgba(${current.palette.ink}, ${stalk.darkness * 0.8})`
					context.lineWidth = 1.3
					context.beginPath()
					context.moveTo(origin.x, origin.y)
					context.quadraticCurveTo(origin.x + sprig.side * unit * 0.02, origin.y - unit * 0.014, tipX, tipY)
					context.stroke()
					sprig.leaves.forEach((leaf) => paintLeaf(context, tipX, tipY, (sprig.side === 1 ? 0.35 : Math.PI - 0.35) + sprig.side * (leaf.angle + flutter), leaf.length))
				})
			})
		}

		const drawBirds = (context: TCanvasContext, seconds: number, current: TScene) => {
			const progress = ((seconds + 16) % 58) / 58
			const leadX = width * (1.12 - progress * 1.35)
			const leadY = height * (0.34 - Math.sin(progress * Math.PI) * 0.16)
			context.strokeStyle = `rgba(${current.palette.ink}, 0.8)`
			context.lineCap = 'round'
			birds.forEach((bird) => {
				const x = leadX + bird.row * unit * 0.034
				const y = leadY + (bird.row * bird.side * 0.017 + bird.jitter) * unit + Math.sin(seconds * 0.8 + bird.phase) * unit * 0.004
				const flap = Math.sin(seconds * 5.2 + bird.phase) * bird.size * 0.55
				context.lineWidth = Math.max(1, bird.size * 0.13)
				context.beginPath()
				context.moveTo(x - bird.size, y - flap)
				context.quadraticCurveTo(x - bird.size * 0.4, y - flap * 0.7 - bird.size * 0.22, x, y)
				context.quadraticCurveTo(x + bird.size * 0.4, y - flap * 0.7 - bird.size * 0.22, x + bird.size, y - flap)
				context.stroke()
			})
		}

		const drawBlots = (context: TCanvasContext, current: TScene) => {
			blots.forEach((blot) => {
				const progress = clamp(blot.age / BLOT_SECONDS)
				const growth = 1 - (1 - progress) ** 3.2
				for (let layer = 0; layer < 5; layer++) {
					const reach = blot.radius * growth * (0.42 + layer * 0.16)
					context.beginPath()
					for (let step = 0; step < BLOT_POINTS; step++) {
						const angle = (step / BLOT_POINTS) * TURN
						const wobble = 0.72 + noise.fractal(Math.cos(angle) * 1.7 + blot.seed + layer, Math.sin(angle) * 1.7 + blot.seed, { octaves: 4 }) * 0.62
						context.lineTo(blot.x + Math.cos(angle) * reach * wobble, blot.y + Math.sin(angle) * reach * wobble)
					}
					context.closePath()
					context.fillStyle = `rgba(${current.palette.ink}, ${0.17 * (1 - smoothstep(0.35, 1, progress))})`
					context.fill()
				}
			})
		}

		return {
			pointerDown: (point) => {
				emit?.('drip', { pan: panAt(point.x, width) })
				blots.push({ ...point, radius: unit * (0.05 + random.uniform() * 0.05), seed: random.uniform() * 100, age: 0 })
				if (blots.length > 6) blots.shift()
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings }) => {
				const current = scene(settings)
				const { sunPlace } = current.palette
				view.x += ((pointer === undefined ? 0 : (0.5 - pointer.x / width) * width * 0.045) - view.x) * Math.min(1, deltaSeconds * 2)
				blots.forEach((blot) => (blot.age += deltaSeconds))
				while (blots.length > 0 && blots[0].age > BLOT_SECONDS) blots.shift()
				context.drawImage(current.paper, 0, 0, width, height)
				const sunSide = unit * sunPlace.radius * 2.4
				context.drawImage(current.sun, sunPlace.x * width - sunSide / 2 + view.x * 0.12, sunPlace.y * height - sunSide / 2)
				RIDGES.forEach((ridge, index) => {
					context.drawImage(current.ridges[index], -width * 0.03 + view.x * ridge.depth, 0)
					const span = width * 1.5
					const shift = (seconds * unit * 0.008 * (index + 1) + index * 300) % span
					const top = (ridge.base - 0.13) * height
					context.drawImage(current.mist, -shift, top, span, height * 0.24)
					context.drawImage(current.mist, span - shift, top, span, height * 0.24)
				})
				drawBirds(context, seconds, current)
				drawBamboo(context, seconds, current)
				drawBlots(context, current)
			},
		}
	},
}
