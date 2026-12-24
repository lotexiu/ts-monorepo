import { Random } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, clamp, glowSprite, painted, panAt, withAlpha } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const RAY_COUNT = 44
const SPARK_COUNT = 34
const GLEAM_SECONDS = 11
const PALETTES = {
	dark: { sky: ['#07080c', '#11131b', '#1c1a1c'], gold: ['#6e4e1c', '#d9aa55', '#fff0bd', '#c08f3c', '#7a5720'], goldRgb: '232, 190, 104', windowRgb: '232, 190, 104', ray: 'rgba(232, 190, 104, 0.085)', tower: ['#0b0c12', '#15161f'], scale: 'rgba(222, 178, 92, 0.2)', beam: 'rgba(255, 232, 170, 0.15)', spark: 'rgba(255, 226, 150, 0.9)', sparkCore: '#fffbe8' },
	light: { sky: ['#f7f0e0', '#f3e8d0', '#ead9b8'], gold: ['#7a5418', '#b9852f', '#e3b964', '#a87526', '#6f4b13'], goldRgb: '158, 112, 36', windowRgb: '255, 224, 150', ray: 'rgba(170, 122, 42, 0.12)', tower: ['#0f3b3a', '#1b5350'], scale: 'rgba(150, 104, 30, 0.26)', beam: 'rgba(255, 255, 255, 0.42)', spark: 'rgba(206, 156, 60, 0.8)', sparkCore: '#fff6dc' },
} as const
const ANCHORS = { dark: '#d9aa55', light: '#b9852f' } as const

type TSceneLook = TLook<typeof PALETTES>
const TOWERS = [
	{ x: 0.5, width: 0.115, height: 0.74, tiers: 6, spire: 0.15 },
	{ x: 0.385, width: 0.09, height: 0.5, tiers: 4, spire: 0.06 },
	{ x: 0.615, width: 0.09, height: 0.5, tiers: 4, spire: 0.06 },
	{ x: 0.285, width: 0.085, height: 0.36, tiers: 3, spire: 0.03 },
	{ x: 0.715, width: 0.085, height: 0.36, tiers: 3, spire: 0.03 },
	{ x: 0.19, width: 0.085, height: 0.25, tiers: 3, spire: 0.02 },
	{ x: 0.81, width: 0.085, height: 0.25, tiers: 3, spire: 0.02 },
] as const

type TWindow = { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly phase: number; readonly lit: boolean }

function goldGradient(context: TCanvasContext, look: TSceneLook, startX: number, startY: number, endX: number, endY: number): CanvasGradient {
	const gradient = context.createLinearGradient(startX, startY, endX, endY)
	look.palette.gold.forEach((color, index, all) => gradient.addColorStop(index / (all.length - 1), color))
	return gradient
}

function paintSky(look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const palette = look.palette
	return painted(width, height, (context) => {
		const sky = context.createLinearGradient(0, 0, 0, height)
		palette.sky.forEach((color, index) => sky.addColorStop(index / 2, color))
		context.fillStyle = sky
		context.fillRect(0, 0, width, height)
		const glow = context.createRadialGradient(width / 2, height, 0, width / 2, height, height * 1.1)
		glow.addColorStop(0, `rgba(${palette.goldRgb}, 0.34)`)
		glow.addColorStop(0.5, `rgba(${palette.goldRgb}, 0.09)`)
		glow.addColorStop(1, `rgba(${palette.goldRgb}, 0)`)
		context.fillStyle = glow
		context.fillRect(0, 0, width, height)
	})
}

function paintRays(look: TSceneLook, side: number): TSurface['canvas'] {
	const palette = look.palette
	return painted(side, side, (context) => {
		const middle = side / 2
		for (let ray = 0; ray < RAY_COUNT; ray++) {
			const angle = (ray / RAY_COUNT) * TURN
			const half = (TURN / RAY_COUNT) * (ray % 2 === 0 ? 0.3 : 0.12)
			context.fillStyle = palette.ray
			context.beginPath()
			context.moveTo(middle, middle)
			context.arc(middle, middle, middle, angle - half, angle + half)
			context.closePath()
			context.fill()
		}
	})
}

function paintScales(look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const palette = look.palette
	const radius = Math.min(width, height) * 0.052
	return painted(width, height, (context) => {
		context.strokeStyle = palette.scale
		const rows = Math.ceil(height / (radius * 0.5)) + 2
		for (let row = 0; row < rows; row++) {
			for (let column = -1; column < width / (radius * 2) + 1; column++) {
				const centerX = column * radius * 2 + (row % 2) * radius
				const centerY = row * radius * 0.5
				const away = Math.abs(centerX - width / 2) / (width / 2)
				const strength = clamp((away - 0.46) * 1.9) * clamp(centerY / height + 0.15)
				if (strength <= 0.01) continue
				context.globalAlpha = strength
				for (const portion of [1, 0.76, 0.52, 0.28]) {
					context.lineWidth = portion === 1 ? 1.6 : 0.9
					context.beginPath()
					context.arc(centerX, centerY + radius * 0.5, radius * portion, Math.PI * 1.17, Math.PI * 1.83)
					context.stroke()
				}
			}
		}
	})
}

function buildSkyline(look: TSceneLook, width: number, height: number): { readonly canvas: TSurface['canvas']; readonly outline: TSurface['canvas']; readonly windows: readonly TWindow[] } {
	const palette = look.palette
	const random = new Random(1925)
	const windows: TWindow[] = []
	const unit = Math.min(width, height)
	const outline = painted(width, height, () => {})
	const outlineContext = outline.getContext('2d') as TCanvasContext
	const canvas = painted(width, height, (context) => {
		for (const tower of [...TOWERS].reverse()) {
			const towerHeight = tower.height * height
			const baseWidth = tower.width * unit * 1.6
			const centerX = width / 2 + (tower.x - 0.5) * unit * 1.75
			const silhouette = new Path2D()
			const left: [number, number][] = []
			for (let tier = 0; tier < tower.tiers; tier++) {
				const progress = tier / tower.tiers
				const half = (baseWidth / 2) * (1 - progress ** 1.25 * 0.86)
				const bottom = height - towerHeight * progress ** 0.72
				const top = height - towerHeight * ((tier + 1) / tower.tiers) ** 0.72
				left.push([half, bottom], [half, top])
				const columns = Math.max(1, Math.round((half * 2) / (unit * 0.024)))
				const cell = (half * 2) / columns
				for (let column = 0; column < columns; column++) {
					for (let y = top + cell * 0.7; y < bottom - cell * 0.6; y += cell * 1.25) windows.push({ x: centerX - half + cell * (column + 0.34), y, width: cell * 0.32, height: cell * 0.68, phase: random.uniform() * TURN, lit: random.chance(0.42) })
				}
			}
			const spireTop = height - towerHeight - tower.spire * height
			silhouette.moveTo(centerX - left[0][0], left[0][1])
			left.forEach(([half, level]) => silhouette.lineTo(centerX - half, level))
			silhouette.lineTo(centerX - unit * 0.004, height - towerHeight - tower.spire * height * 0.35)
			silhouette.lineTo(centerX, spireTop)
			silhouette.lineTo(centerX + unit * 0.004, height - towerHeight - tower.spire * height * 0.35)
			;[...left].reverse().forEach(([half, level]) => silhouette.lineTo(centerX + half, level))
			silhouette.closePath()
			const body = context.createLinearGradient(centerX - baseWidth / 2, 0, centerX + baseWidth / 2, 0)
			body.addColorStop(0, palette.tower[0])
			body.addColorStop(0.5, palette.tower[1])
			body.addColorStop(1, palette.tower[0])
			context.fillStyle = body
			context.fill(silhouette)
			outlineContext.save()
			outlineContext.globalCompositeOperation = 'destination-out'
			outlineContext.fill(silhouette)
			outlineContext.restore()
			outlineContext.strokeStyle = goldGradient(outlineContext, look, centerX - baseWidth / 2, height - towerHeight, centerX + baseWidth / 2, height)
			outlineContext.lineWidth = Math.max(1.2, unit * 0.0022)
			outlineContext.lineJoin = 'miter'
			outlineContext.stroke(silhouette)
			outlineContext.lineWidth = Math.max(0.8, unit * 0.0011)
			left.forEach(([half, level], index) => {
				if (index % 2 === 0) return
				for (const offset of [unit * 0.006, unit * 0.011]) {
					outlineContext.beginPath()
					outlineContext.moveTo(centerX - half, level + offset)
					outlineContext.lineTo(centerX + half, level + offset)
					outlineContext.stroke()
				}
			})
			const crownLevel = height - towerHeight * ((tower.tiers - 1) / tower.tiers) ** 0.72
			for (let arch = 1; arch <= 4; arch++) {
				outlineContext.beginPath()
				outlineContext.arc(centerX, crownLevel, (baseWidth * 0.1 * arch) / 3, Math.PI, TURN)
				outlineContext.stroke()
			}
		}
	})
	return { canvas, outline, windows }
}

export const deco: TCanvasProgram = {
	scale: 1,
	create: ({ width, height }, emit) => {
		const random = new Random(29)
		const unit = Math.min(width, height)
		const sparks = Array.from({ length: SPARK_COUNT }, () => ({ x: random.uniform(), offset: random.uniform(), speed: 0.012 + random.uniform() * 0.024, size: unit * (0.006 + random.uniform() ** 2 * 0.02), phase: random.uniform() * TURN }))
		const raySide = Math.hypot(width / 2, height) * 2
		const bursts: { readonly x: number; readonly y: number; age: number }[] = []
		let aim = 0
		const scene = byLook(PALETTES, ANCHORS, (look) => ({
			palette: look.palette,
			sky: paintSky(look, width, height),
			rays: paintRays(look, Math.min(1400, raySide)),
			scales: paintScales(look, width, height),
			skyline: buildSkyline(look, width, height),
			spark: glowSprite(48, look.palette.spark, look.palette.sparkCore, 0.1),
			gleam: painted(width, height, () => {}),
		}))
		type TScene = ReturnType<typeof scene>

		const drawBeam = (context: TCanvasContext, originX: number, angle: number, current: TScene) => {
			const length = Math.hypot(width, height)
			context.save()
			context.translate(originX, height * 1.02)
			context.rotate(angle)
			const light = context.createLinearGradient(0, 0, 0, -length)
			light.addColorStop(0, current.palette.beam)
			light.addColorStop(1, withAlpha(current.palette.beam, 0))
			context.fillStyle = light
			context.beginPath()
			context.moveTo(-unit * 0.008, 0)
			context.lineTo(-unit * 0.12, -length)
			context.lineTo(unit * 0.12, -length)
			context.lineTo(unit * 0.008, 0)
			context.closePath()
			context.fill()
			context.restore()
		}

		const drawGleam = (context: TCanvasContext, seconds: number, current: TScene) => {
			const progress = (seconds % GLEAM_SECONDS) / GLEAM_SECONDS
			if (progress > 0.4) return
			const layer = current.gleam.getContext('2d') as TCanvasContext
			const center = (progress / 0.4) * (width + unit) - unit / 2
			layer.globalCompositeOperation = 'copy'
			layer.drawImage(current.skyline.outline, 0, 0)
			layer.globalCompositeOperation = 'source-in'
			const light = layer.createLinearGradient(center - unit * 0.22, 0, center + unit * 0.22, unit * 0.16)
			light.addColorStop(0, 'rgba(255, 255, 255, 0)')
			light.addColorStop(0.5, 'rgba(255, 255, 255, 1)')
			light.addColorStop(1, 'rgba(255, 255, 255, 0)')
			layer.fillStyle = light
			layer.fillRect(0, 0, width, height)
			context.drawImage(current.gleam, 0, 0)
		}

		const drawBursts = (context: TCanvasContext, deltaSeconds: number, current: TScene) => {
			for (let index = bursts.length - 1; index >= 0; index--) {
				const burst = bursts[index]
				burst.age += deltaSeconds
				const progress = burst.age / 1.1
				if (progress >= 1) {
					bursts.splice(index, 1)
					continue
				}
				context.strokeStyle = `rgba(${current.palette.goldRgb}, ${1 - progress})`
				context.lineWidth = Math.max(1, unit * 0.002)
				context.beginPath()
				for (let ray = 0; ray < 16; ray++) {
					const angle = (ray / 16) * TURN
					const reach = unit * (ray % 2 === 0 ? 0.11 : 0.075) * (1 - (1 - progress) ** 3)
					context.moveTo(burst.x + Math.cos(angle) * reach * 0.45, burst.y + Math.sin(angle) * reach * 0.45)
					context.lineTo(burst.x + Math.cos(angle) * reach, burst.y + Math.sin(angle) * reach)
				}
				context.stroke()
			}
		}

		return {
			pointerDown: (point) => {
				emit?.('burst', { pan: panAt(point.x, width) })
				bursts.push({ ...point, age: 0 })
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings }) => {
				const current = scene(settings)
				const target = pointer === undefined ? 0 : (pointer.x / width - 0.5) * 0.5
				aim += (target - aim) * Math.min(1, deltaSeconds * 1.8)
				context.drawImage(current.sky, 0, 0)
				context.save()
				context.translate(width / 2, height)
				context.rotate(seconds * 0.012)
				context.drawImage(current.rays, -raySide / 2, -raySide / 2, raySide, raySide)
				context.restore()
				context.drawImage(current.scales, 0, 0)
				drawBeam(context, width * 0.24, 0.32 + Math.sin(seconds * 0.21) * 0.34 + aim, current)
				drawBeam(context, width * 0.76, -0.32 + Math.sin(seconds * 0.17 + 2) * 0.34 + aim, current)
				context.drawImage(current.skyline.canvas, 0, 0)
				context.fillStyle = `rgba(${current.palette.windowRgb}, 1)`
				current.skyline.windows.forEach((pane) => {
					const shimmer = Math.sin(seconds * 0.35 + pane.phase)
					context.globalAlpha = pane.lit ? 0.5 + 0.22 * shimmer : 0.07 + clamp(shimmer - 0.94) * 8
					context.fillRect(pane.x, pane.y, pane.width, pane.height)
				})
				context.globalAlpha = 1
				context.drawImage(current.skyline.outline, 0, 0)
				drawGleam(context, seconds, current)
				sparks.forEach((spark) => {
					const progress = (spark.offset + seconds * spark.speed) % 1
					context.globalAlpha = Math.sin(progress * Math.PI) * (0.55 + 0.45 * Math.sin(seconds * 2 + spark.phase))
					context.drawImage(current.spark, spark.x * width + Math.sin(seconds * 0.4 + spark.phase) * unit * 0.02 - spark.size, height * (1 - progress) - spark.size, spark.size * 2, spark.size * 2)
				})
				context.globalAlpha = 1
				drawBursts(context, deltaSeconds, current)
			},
		}
	},
}
