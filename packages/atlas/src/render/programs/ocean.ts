import { Random, ValueNoise } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, glowSprite, painted, panAt, withAlpha } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const WAVE_STEP = 12
const BUBBLE_COUNT = 42
const FISH_COUNT = 26
const RAY_COUNT = 9
const SURFACE_LEVEL = 0.3
const POINTER_REACH = 0.22
const PALETTES = {
	dark: {
		sky: ['#020a1c', '#0a2a4c', '#1d5a7c'], disc: '#eaf6ff', discGlow: 'rgba(170, 220, 255, 0.55)', water: ['#0c5a80', '#06395c', '#021428'], crest: 'rgba(190, 240, 255, 0.55)', wave: ['rgba(20, 110, 150, 0.75)', 'rgba(14, 92, 132, 0.8)'],
		ray: 'rgba(140, 230, 255, 0.11)', fish: 'rgba(1, 16, 32, 0.6)', bubble: 'rgba(200, 244, 255, 0.55)', sand: ['#06263a', '#03141f'], weed: 'rgba(2, 24, 34, 0.9)', plankton: 'rgba(130, 255, 236, 0.85)',
	},
	light: {
		sky: ['#8fd0f4', '#c9ebfb', '#f3fbff'], disc: '#fffdf0', discGlow: 'rgba(255, 250, 220, 0.95)', water: ['#6fd3e6', '#36a9d0', '#1a78ab'], crest: 'rgba(255, 255, 255, 0.95)', wave: ['rgba(140, 222, 238, 0.75)', 'rgba(104, 206, 230, 0.8)'],
		ray: 'rgba(255, 255, 255, 0.11)', fish: 'rgba(12, 74, 116, 0.5)', bubble: 'rgba(255, 255, 255, 0.85)', sand: ['#d9c79a', '#8fb7a6'], weed: 'rgba(16, 96, 104, 0.7)', plankton: 'rgba(255, 255, 255, 0.85)',
	},
} as const
const ANCHORS = { dark: '#0c5a80', light: '#36a9d0' } as const

type TSceneLook = TLook<typeof PALETTES>

function paintBackdrop(look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const palette = look.palette
	const noise = new ValueNoise(4)
	const random = new Random(61)
	const unit = Math.min(width, height)
	return painted(width, height, (context) => {
		const level = SURFACE_LEVEL * height
		const sky = context.createLinearGradient(0, 0, 0, level)
		palette.sky.forEach((color, index) => sky.addColorStop(index / 2, color))
		context.fillStyle = sky
		context.fillRect(0, 0, width, height)
		const discX = width * 0.72
		const discY = height * 0.13
		const discRadius = unit * 0.05
		const halo = context.createRadialGradient(discX, discY, discRadius * 0.7, discX, discY, discRadius * 6)
		halo.addColorStop(0, palette.discGlow)
		halo.addColorStop(1, withAlpha(palette.discGlow, 0))
		context.fillStyle = halo
		context.fillRect(0, 0, width, height)
		context.fillStyle = palette.disc
		context.beginPath()
		context.arc(discX, discY, discRadius, 0, TURN)
		context.fill()
		const water = context.createLinearGradient(0, level, 0, height)
		palette.water.forEach((color, index) => water.addColorStop(index / 2, color))
		context.fillStyle = water
		context.fillRect(0, level + unit * 0.02, width, height)
		const floor = context.createLinearGradient(0, height * 0.88, 0, height)
		floor.addColorStop(0, palette.sand[0])
		floor.addColorStop(1, palette.sand[1])
		context.fillStyle = floor
		context.beginPath()
		context.moveTo(0, height)
		for (let x = 0; x <= width + 14; x += 14) context.lineTo(x, height * (0.955 - noise.fractal((x / width) * 4, 2, { octaves: 3 }) * 0.075))
		context.lineTo(width, height)
		context.closePath()
		context.fill()
		context.fillStyle = palette.weed
		for (let rock = 0; rock < 7; rock++) {
			const x = random.uniform() * width
			context.beginPath()
			context.ellipse(x, height * 0.965, unit * (0.03 + random.uniform() * 0.06), unit * (0.018 + random.uniform() * 0.032), 0, Math.PI, TURN)
			context.fill()
		}
	})
}

function paintBubble(color: string): TSurface['canvas'] {
	return painted(48, 48, (context) => {
		const gradient = context.createRadialGradient(24, 24, 8, 24, 24, 22)
		gradient.addColorStop(0, withAlpha(color, 0.03))
		gradient.addColorStop(0.75, withAlpha(color, 0.12))
		gradient.addColorStop(0.94, color)
		gradient.addColorStop(1, withAlpha(color, 0))
		context.fillStyle = gradient
		context.fillRect(0, 0, 48, 48)
		context.fillStyle = withAlpha(color, 0.9)
		context.beginPath()
		context.ellipse(16, 15, 5, 2.6, -0.7, 0, TURN)
		context.fill()
	})
}

export const ocean: TCanvasProgram = {
	scale: 0.8,
	create: ({ width, height }, emit) => {
		const noise = new ValueNoise(31)
		const random = new Random(9)
		const unit = Math.min(width, height)
		const level = SURFACE_LEVEL * height
		let clock = 0
		const bubbles = Array.from({ length: BUBBLE_COUNT }, () => ({ x: random.uniform(), offset: random.uniform(), radius: unit * (0.0025 + random.uniform() ** 2 * 0.012), speed: 0.035 + random.uniform() * 0.06 }))
		const plankton = Array.from({ length: 70 }, () => ({ x: random.uniform() * width, y: height * (SURFACE_LEVEL + 0.1 + random.uniform() * 0.58), phase: random.uniform() * TURN, size: unit * (0.004 + random.uniform() * 0.008) }))
		const fish = Array.from({ length: FISH_COUNT }, () => ({ x: width * (0.2 + random.uniform() * 0.3), y: height * (0.5 + random.uniform() * 0.2), speedX: unit * 0.09, speedY: 0, size: unit * (0.013 + random.uniform() * 0.013), phase: random.uniform() * TURN, slotX: random.normal(0, 0.11), slotY: random.normal(0, 0.06) }))
		const weeds = Array.from({ length: 22 }, () => ({ x: random.uniform() * width, length: unit * (0.07 + random.uniform() * 0.17), thickness: unit * (0.004 + random.uniform() * 0.006), phase: random.uniform() * TURN }))
		const rays = Array.from({ length: RAY_COUNT }, () => ({ x: random.uniform() * 1.2 - 0.1, breadth: 0.03 + random.uniform() * 0.06, phase: random.uniform() * TURN, speed: 0.18 + random.uniform() * 0.25 }))
		const scene = byLook(PALETTES, ANCHORS, (look) => ({ palette: look.palette, backdrop: paintBackdrop(look, width, height), bubble: paintBubble(look.palette.bubble), glow: glowSprite(32, look.palette.plankton, look.palette.plankton) }))
		type TScene = ReturnType<typeof scene>

		const waveAt = (x: number, seconds: number, layer: number) => level + unit * (layer * 0.022 + (noise.at((x / width) * (5 + layer * 2) + seconds * (layer === 0 ? 0.22 : -0.3), layer * 9) - 0.5) * 0.055 + (noise.at((x / width) * 17 - seconds * 0.5, layer * 5 + 3) - 0.5) * 0.014)

		const drawRays = (context: TCanvasContext, seconds: number, current: TScene) => {
			context.globalCompositeOperation = 'lighter'
			rays.forEach((ray) => {
				const strength = 0.45 + 0.55 * Math.sin(seconds * ray.speed + ray.phase)
				if (strength <= 0) return
				const top = (ray.x + Math.sin(seconds * 0.07 + ray.phase) * 0.03) * width
				const light = context.createLinearGradient(0, level + unit * 0.05, 0, height * 0.94)
				light.addColorStop(0, current.palette.ray)
				light.addColorStop(1, withAlpha(current.palette.ray, 0))
				context.globalAlpha = strength
				context.fillStyle = light
				context.beginPath()
				context.moveTo(top, level + unit * 0.05)
				context.lineTo(top + ray.breadth * width, level + unit * 0.05)
				context.lineTo(top + ray.breadth * width * 2.1 - width * 0.17, height * 0.94)
				context.lineTo(top - ray.breadth * width * 0.7 - width * 0.17, height * 0.94)
				context.closePath()
				context.fill()
			})
			context.globalAlpha = 1
			context.globalCompositeOperation = 'source-over'
		}

		const drawFish = (context: TCanvasContext, seconds: number, deltaSeconds: number, pointer: { x: number; y: number } | undefined, current: TScene) => {
			const leadX = width * (0.5 + 0.44 * Math.sin(seconds * 0.13))
			const leadY = height * (0.6 + 0.11 * Math.sin(seconds * 0.21 + 1))
			context.fillStyle = current.palette.fish
			const cruise = unit * 0.13
			fish.forEach((member) => {
				let pullX = (leadX + member.slotX * unit * 1.5 - member.x) * 0.7
				let pullY = (leadY + member.slotY * unit * 1.5 - member.y) * 0.9
				if (pointer !== undefined) {
					const awayX = member.x - pointer.x
					const awayY = member.y - pointer.y
					const distance = Math.hypot(awayX, awayY) || 1
					const fear = Math.max(0, 1 - distance / (unit * POINTER_REACH)) * unit * 3.4
					pullX += (awayX / distance) * fear
					pullY += (awayY / distance) * fear
				}
				member.speedX += pullX * deltaSeconds
				member.speedY += pullY * deltaSeconds
				const speed = Math.hypot(member.speedX, member.speedY) || 1
				const limited = Math.min(cruise * 2.6, Math.max(cruise * 0.35, speed)) / speed
				member.speedX *= limited
				member.speedY *= limited * 0.97
				member.x += member.speedX * deltaSeconds
				member.y = Math.max(level + unit * 0.09, Math.min(height * 0.9, member.y + member.speedY * deltaSeconds))
				const beat = Math.sin(seconds * 9 + member.phase)
				const { size } = member
				context.save()
				context.translate(member.x, member.y)
				context.rotate(Math.atan2(member.speedY, Math.abs(member.speedX)) * Math.sign(member.speedX || 1))
				context.scale(member.speedX < 0 ? -1 : 1, 1)
				context.beginPath()
				context.moveTo(size, 0)
				context.quadraticCurveTo(size * 0.2, -size * 0.52, -size * 0.72, -size * 0.05)
				context.lineTo(-size * 1.2, -size * (0.36 + beat * 0.14))
				context.lineTo(-size * 1.02, 0)
				context.lineTo(-size * 1.2, size * (0.36 - beat * 0.14))
				context.lineTo(-size * 0.72, size * 0.05)
				context.quadraticCurveTo(size * 0.2, size * 0.52, size, 0)
				context.fill()
				context.restore()
			})
		}

		const drawWaves = (context: TCanvasContext, seconds: number, current: TScene) => {
			for (const layer of [0, 1]) {
				const crest = new Path2D()
				for (let x = 0; x <= width + WAVE_STEP; x += WAVE_STEP) crest.lineTo(x, waveAt(x, seconds, layer))
				const body = new Path2D(crest)
				body.lineTo(width + WAVE_STEP, level + unit * 0.17)
				body.lineTo(0, level + unit * 0.17)
				body.closePath()
				const water = context.createLinearGradient(0, level, 0, level + unit * 0.16)
				water.addColorStop(0, current.palette.wave[layer])
				water.addColorStop(1, withAlpha(current.palette.wave[layer], 0))
				context.fillStyle = water
				context.fill(body)
				context.strokeStyle = current.palette.crest
				context.globalAlpha = layer === 0 ? 0.45 : 1
				context.lineWidth = Math.max(1, unit * 0.0022)
				context.stroke(crest)
				context.globalAlpha = 1
			}
		}

		return {
			pointerDown: (point) => {
				emit?.('bubbles', { pan: panAt(point.x, width) })
				for (let index = 0; index < 8; index++) {
					const bubble = bubbles[random.int(0, bubbles.length - 1)]
					bubble.x = point.x / width + (random.uniform() - 0.5) * 0.02
					bubble.offset = (((height * 0.95 - point.y) / (height * 0.95 - level) - clock * bubble.speed + random.uniform() * 0.03) % 1 + 1) % 1
				}
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings }) => {
				const current = scene(settings)
				clock = seconds
				context.drawImage(current.backdrop, 0, 0)
				drawRays(context, seconds, current)
				context.strokeStyle = current.palette.weed
				context.lineCap = 'round'
				weeds.forEach((weed) => {
					const sway = Math.sin(seconds * 0.7 + weed.phase) * weed.length * 0.28
					context.lineWidth = weed.thickness
					context.beginPath()
					context.moveTo(weed.x, height * 0.97)
					context.bezierCurveTo(weed.x - sway * 0.6, height * 0.97 - weed.length * 0.4, weed.x + sway * 0.9, height * 0.97 - weed.length * 0.7, weed.x + sway, height * 0.97 - weed.length)
					context.stroke()
				})
				plankton.forEach((speck) => {
					context.globalAlpha = 0.25 + 0.4 * Math.sin(seconds * 0.9 + speck.phase) ** 2
					context.drawImage(current.glow, speck.x + Math.sin(seconds * 0.2 + speck.phase) * unit * 0.03, speck.y, speck.size, speck.size)
				})
				context.globalAlpha = 1
				drawFish(context, seconds, deltaSeconds, pointer, current)
				bubbles.forEach((bubble) => {
					const progress = (bubble.offset + seconds * bubble.speed) % 1
					const y = height * 0.95 - progress * (height * 0.95 - level)
					const radius = bubble.radius * (0.7 + progress * 0.6)
					const x = bubble.x * width + Math.sin(progress * 26 + bubble.offset * 40) * unit * 0.008
					context.globalAlpha = Math.min(1, (1 - progress) * 8)
					context.drawImage(current.bubble, x - radius, y - radius, radius * 2, radius * 2)
				})
				context.globalAlpha = 1
				drawWaves(context, seconds, current)
			},
		}
	},
}
