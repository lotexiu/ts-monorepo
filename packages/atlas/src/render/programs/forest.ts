import { Random, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, glowSprite, painted, panAt, shaded, smoothstep, withAlpha } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const FIREFLY_COUNT = 64
const GRASS_COUNT = 190
const STAR_COUNT = 130
const PARALLAX_PIXELS = 0.018
const POINTER_REACH = 0.2
const FOG_SIZE = { width: 200, height: 60 }
const LAYERS = [
	{ seed: 3, ground: 0.72, treeHeight: 0.2, count: 46, depth: 0.25, fogHeight: 0.34 },
	{ seed: 8, ground: 0.8, treeHeight: 0.34, count: 26, depth: 0.5, fogHeight: 0.3 },
	{ seed: 21, ground: 0.92, treeHeight: 0.56, count: 13, depth: 1, fogHeight: 0.22 },
] as const
const PALETTES = {
	dark: {
		sky: ['#050b1a', '#0d2233', '#1d4144'], moon: '#f7f3d8', moonGlow: 'rgba(214, 232, 206, 0.8)', star: 'rgba(224, 240, 255, 0.7)',
		trees: ['#143036', '#0b2024', '#050f12'], fog: [150, 200, 190], fogAlpha: 0.3, grass: '#030a0b', fly: 'rgba(214, 255, 110, 0.95)', flyCore: '#fbffd8', moonPlace: { x: 0.73, y: 0.24, radius: 0.075 },
	},
	light: {
		sky: ['#cfe6e4', '#f2ecd2', '#fbd9a8'], moon: '#fffbe6', moonGlow: 'rgba(255, 226, 150, 0.95)', star: 'rgba(255, 255, 255, 0)',
		trees: ['#a5c4ad', '#6f9c80', '#3d6a50'], fog: [255, 246, 224], fogAlpha: 0.62, grass: '#2f5641', fly: 'rgba(255, 214, 110, 0.9)', flyCore: '#fffdf0', moonPlace: { x: 0.7, y: 0.4, radius: 0.085 },
	},
} as const
const ANCHORS = { dark: '#14323c', light: '#6f9c80' } as const

type TSceneLook = TLook<typeof PALETTES>

function paintConifer(context: TCanvasContext, random: Random, x: number, ground: number, treeHeight: number): void {
	const spread = treeHeight * (0.17 + random.uniform() * 0.08)
	const tiers = 9 + random.int(0, 4)
	context.beginPath()
	context.moveTo(x, ground - treeHeight)
	const edge = (side: 1 | -1, tier: number) => {
		const progress = (tier + 1) / tiers
		const width = spread * progress ** 0.85 * (0.82 + random.uniform() * 0.3)
		const level = ground - treeHeight + treeHeight * 0.94 * progress
		return { tipX: x + side * width, tipY: level + treeHeight * 0.018, innerX: x + side * width * 0.42, innerY: level - treeHeight * 0.012 }
	}
	for (let tier = 0; tier < tiers; tier++) {
		const point = edge(1, tier)
		context.lineTo(point.tipX, point.tipY)
		context.lineTo(point.innerX, point.innerY)
	}
	context.lineTo(x + treeHeight * 0.012, ground + treeHeight * 0.1)
	context.lineTo(x - treeHeight * 0.012, ground + treeHeight * 0.1)
	for (let tier = tiers - 1; tier >= 0; tier--) {
		const point = edge(-1, tier)
		context.lineTo(point.innerX, point.innerY)
		context.lineTo(point.tipX, point.tipY)
	}
	context.closePath()
	context.fill()
}

function paintLayer(index: number, look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const layer = LAYERS[index]
	const random = new Random(layer.seed)
	const noise = new ValueNoise(layer.seed)
	const margin = width * PARALLAX_PIXELS * 2
	return painted(width + margin * 2, height, (context) => {
		context.fillStyle = look.palette.trees[index]
		const groundAt = (x: number) => (layer.ground + (noise.fractal((x / width) * 3, layer.seed, { octaves: 3 }) - 0.5) * 0.1) * height
		context.beginPath()
		context.moveTo(0, height)
		for (let x = 0; x <= width + margin * 2 + 12; x += 12) context.lineTo(x, groundAt(x))
		context.lineTo(width + margin * 2, height)
		context.closePath()
		context.fill()
		for (let tree = 0; tree < layer.count; tree++) {
			const x = ((tree + random.uniform() * 0.9) / layer.count) * (width + margin * 2)
			if (index === LAYERS.length - 1 && x > width * 0.3 && x < width * 0.74) continue
			paintConifer(context, random, x, groundAt(x) + 4, height * layer.treeHeight * (0.62 + random.uniform() * 0.55))
		}
	})
}

function paintFog(look: TSceneLook, seed: number): TSurface['canvas'] {
	const noise = new ValueNoise(seed)
	const { fog, fogAlpha } = look.palette
	return shaded(FOG_SIZE.width, FOG_SIZE.height, (horizontal, vertical) => {
		const seam = Math.min(horizontal, 1 - horizontal) * 2
		const cloud = noise.fractal(horizontal * 6, vertical * 2.4, { octaves: 4 }) * seam + noise.fractal((1 - Math.abs(horizontal - 0.5)) * 6, vertical * 2.4 + 9, { octaves: 4 }) * (1 - seam)
		return [fog[0], fog[1], fog[2], smoothstep(0.28, 0.8, cloud) * Math.sin(vertical * Math.PI) ** 1.4 * fogAlpha * 255]
	})
}

function paintSky(look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const palette = look.palette
	const random = new Random(66)
	return painted(width, height, (context) => {
		const sky = context.createLinearGradient(0, 0, 0, height * 0.86)
		palette.sky.forEach((color, index) => sky.addColorStop(index / 2, color))
		context.fillStyle = sky
		context.fillRect(0, 0, width, height)
		context.fillStyle = palette.star
		for (let index = 0; index < STAR_COUNT; index++) {
			const size = random.chance(0.85) ? 1 : 1.8
			context.fillRect(random.uniform() * width, random.uniform() ** 1.4 * height * 0.6, size, size)
		}
		const centerX = palette.moonPlace.x * width
		const centerY = palette.moonPlace.y * height
		const radius = palette.moonPlace.radius * height
		const halo = context.createRadialGradient(centerX, centerY, radius * 0.7, centerX, centerY, radius * 7)
		halo.addColorStop(0, withAlpha(palette.moonGlow, look.mode === 'dark' ? 0.42 : 0.9))
		halo.addColorStop(0.25, withAlpha(palette.moonGlow, look.mode === 'dark' ? 0.13 : 0.4))
		halo.addColorStop(1, withAlpha(palette.moonGlow, 0))
		context.fillStyle = halo
		context.fillRect(0, 0, width, height)
		context.fillStyle = palette.moon
		context.beginPath()
		context.arc(centerX, centerY, radius, 0, TURN)
		context.fill()
		if (look.mode === 'light') return
		context.save()
		context.clip()
		context.fillStyle = 'rgba(150, 160, 140, 0.24)'
		for (const [offsetX, offsetY, size] of [[-0.3, -0.25, 0.28], [0.25, 0.05, 0.36], [-0.12, 0.42, 0.22], [0.42, -0.45, 0.16], [-0.55, 0.15, 0.18]]) {
			context.beginPath()
			context.arc(centerX + offsetX * radius, centerY + offsetY * radius, size * radius, 0, TURN)
			context.fill()
		}
		context.restore()
	})
}

export const forest: TCanvasProgram = {
	scale: 0.85,
	create: ({ width, height }, emit) => {
		const random = new Random(5)
		const noise = new ValueNoise(17)
		const unit = Math.min(width, height)
		const fireflies = Array.from({ length: FIREFLY_COUNT }, () => ({ x: random.uniform() * width, y: height * (0.42 + random.uniform() * 0.52), seed: random.uniform() * 200, phase: random.uniform() * TURN, speed: 0.7 + random.uniform() * 1.1, size: unit * (0.02 + random.uniform() ** 2 * 0.045), pushX: 0, pushY: 0 }))
		const grass = Array.from({ length: GRASS_COUNT }, () => ({ x: random.uniform() * width, length: unit * (0.035 + random.uniform() ** 2 * 0.11), lean: (random.uniform() - 0.5) * 0.6, thickness: 1 + random.uniform() * 2.4 }))
		const view = { x: 0 }
		const scene = byLook(PALETTES, ANCHORS, (look) => ({
			mode: look.mode,
			palette: look.palette,
			sky: paintSky(look, width, height),
			layers: LAYERS.map((_layer, index) => paintLayer(index, look, width, height)),
			fogs: LAYERS.map((layer) => paintFog(look, layer.seed + 40)),
			fly: glowSprite(64, look.palette.fly, look.palette.flyCore, 0.09),
		}))
		type TScene = ReturnType<typeof scene>

		const drawFog = (context: TCanvasContext, index: number, seconds: number, current: TScene) => {
			const layer = LAYERS[index]
			const span = width * 1.6
			const shift = (seconds * unit * 0.006 * (index + 1)) % span
			const top = (layer.ground - layer.fogHeight * 0.62) * height
			context.drawImage(current.fogs[index], -shift, top, span, layer.fogHeight * height)
			context.drawImage(current.fogs[index], span - shift, top, span, layer.fogHeight * height)
		}

		const drawGrass = (context: TCanvasContext, seconds: number, current: TScene) => {
			context.strokeStyle = current.palette.grass
			context.lineCap = 'round'
			grass.forEach((blade) => {
				const wind = (noise.at(blade.x / (unit * 0.35) - seconds * 0.7, seconds * 0.12) - 0.5) * 1.3 + blade.lean
				context.lineWidth = blade.thickness
				context.beginPath()
				context.moveTo(blade.x, height + 2)
				context.quadraticCurveTo(blade.x + wind * blade.length * 0.15, height - blade.length * 0.6, blade.x + wind * blade.length, height - blade.length)
				context.stroke()
			})
		}

		const drawFireflies = (context: TCanvasContext, seconds: number, deltaSeconds: number, pointer: TPoint | undefined, current: TScene) => {
			context.globalCompositeOperation = current.mode === 'dark' ? 'lighter' : 'source-over'
			fireflies.forEach((fly) => {
				const headingX = noise.at(fly.seed, seconds * 0.16) - 0.5
				const headingY = noise.at(fly.seed + 90, seconds * 0.16) - 0.5
				if (pointer !== undefined) {
					const awayX = pointer.x - fly.x
					const awayY = pointer.y - fly.y
					const distance = Math.hypot(awayX, awayY) || 1
					const pull = Math.max(0, 1 - distance / (unit * POINTER_REACH * 1.8)) * (distance > unit * 0.05 ? 1 : -1.4)
					fly.pushX += (awayX / distance) * pull * unit * 0.35 * deltaSeconds
					fly.pushY += (awayY / distance) * pull * unit * 0.35 * deltaSeconds
				}
				const drag = Math.exp(-deltaSeconds * 1.6)
				fly.pushX *= drag
				fly.pushY *= drag
				fly.x += (headingX * unit * 0.16 + fly.pushX) * deltaSeconds
				fly.y += (headingY * unit * 0.12 + fly.pushY + (height * 0.7 - fly.y) * 0.02) * deltaSeconds
				if (fly.x < -40) fly.x = width + 40
				if (fly.x > width + 40) fly.x = -40
				const blink = smoothstep(-0.25, 0.75, Math.sin(seconds * fly.speed + fly.phase))
				context.globalAlpha = 0.08 + blink * 0.92
				const side = fly.size * (0.75 + blink * 0.35)
				context.drawImage(current.fly, fly.x - side / 2, fly.y - side / 2, side, side)
			})
			context.globalAlpha = 1
			context.globalCompositeOperation = 'source-over'
		}

		return {
			pointerDown: (point) => {
				emit?.('scatter', { pan: panAt(point.x, width) })
				fireflies.forEach((fly) => {
					const distance = Math.hypot(fly.x - point.x, fly.y - point.y) || 1
					const force = Math.max(0, 1 - distance / (unit * 0.45)) * unit * 0.9
					fly.pushX += ((fly.x - point.x) / distance) * force
					fly.pushY += ((fly.y - point.y) / distance) * force
				})
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings }) => {
				const current = scene(settings)
				const margin = width * PARALLAX_PIXELS * 2
				view.x += ((pointer === undefined ? 0 : (0.5 - pointer.x / width) * margin * 2) - view.x) * Math.min(1, deltaSeconds * 2.2)
				context.drawImage(current.sky, 0, 0, width, height)
				LAYERS.forEach((layer, index) => {
					context.drawImage(current.layers[index], -margin + view.x * layer.depth, 0)
					drawFog(context, index, seconds, current)
				})
				drawFireflies(context, seconds, deltaSeconds, pointer, current)
				drawGrass(context, seconds, current)
			},
		}
	},
}
