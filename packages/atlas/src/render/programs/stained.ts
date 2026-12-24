import { Random, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, clamp, createSurface, mix, painted, panAt, shaded } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const JEWELS = [[214, 32, 58], [24, 74, 196], [246, 176, 30], [16, 142, 96], [122, 44, 178], [18, 150, 196], [236, 106, 34]] as const
const LATTICE = { width: 0.098, height: 0.15 }
const PALETTES = {
	dark: {
		lead: ['#050508', '#1d1e26', 'rgba(170, 178, 205, 0.5)'],
		sky: ['#0e1a3c', '#223a66', '#4a4a6a', '#16211f'],
		cloud: 'rgba(150, 170, 220, 0.16)',
		foliage: 'rgba(6, 18, 20, 0.5)',
		moon: { color: 'rgba(222, 232, 255, 0.75)', x: 0.8, y: 0.2, size: 0.3 },
		base: 0.34, reach: 0.72, glow: 'rgba(255, 214, 150, 0.34)', core: 0.24, rim: 0.62, clear: 0.66, texture: 0.75,
	},
	light: {
		lead: ['#17181d', '#50525c', 'rgba(255, 255, 255, 0.75)'],
		sky: ['#5fa9e6', '#a5d3f1', '#e3e9d6', '#7fae76'],
		cloud: 'rgba(255, 255, 255, 0.8)',
		foliage: 'rgba(66, 122, 74, 0.55)',
		moon: { color: 'rgba(255, 247, 214, 0.95)', x: 0.22, y: 0.16, size: 0.42 },
		base: 0.7, reach: 0.46, glow: 'rgba(255, 246, 214, 0.42)', core: 0.4, rim: 0.72, clear: 0.42, texture: 0.85,
	},
} as const
const ANCHORS = { dark: '#184ac4', light: '#184ac4' } as const

type TSceneLook = TLook<typeof PALETTES>
const TEXTURE = { width: 420, height: 300 }
const OUTSIDE = { width: 220, height: 130 }
const REFRACTION = 0.09
const SHADE_SCALE = 0.5
const NEUTRAL_TONE = 128

type TColor = readonly [number, number, number]
type TPane = { readonly path: Path2D; readonly center: TPoint; readonly reach: number; readonly color: TColor; readonly clear: boolean; readonly seed: number; flash: number }

function ringPane(center: TPoint, innerRadius: number, outerRadius: number, startAngle: number, endAngle: number): Path2D {
	const path = new Path2D()
	path.arc(center.x, center.y, outerRadius, startAngle, endAngle)
	path.arc(center.x, center.y, innerRadius, endAngle, startAngle, true)
	path.closePath()
	return path
}

function petalPane(center: TPoint, innerRadius: number, outerRadius: number, angle: number, half: number): Path2D {
	const at = (radius: number, direction: number) => ({ x: center.x + Math.cos(direction) * radius, y: center.y + Math.sin(direction) * radius })
	const path = new Path2D()
	const base = at(innerRadius, angle)
	const left = at(mix(innerRadius, outerRadius, 0.68), angle - half)
	const right = at(mix(innerRadius, outerRadius, 0.68), angle + half)
	const tip = at(outerRadius, angle)
	const leftTip = at(outerRadius * 0.985, angle - half * 0.6)
	const rightTip = at(outerRadius * 0.985, angle + half * 0.6)
	path.moveTo(base.x, base.y)
	path.lineTo(left.x, left.y)
	path.quadraticCurveTo(leftTip.x, leftTip.y, tip.x, tip.y)
	path.quadraticCurveTo(rightTip.x, rightTip.y, right.x, right.y)
	path.closePath()
	return path
}

function circlePane(center: TPoint, radius: number): Path2D {
	const path = new Path2D()
	path.arc(center.x, center.y, radius, 0, TURN)
	return path
}

function buildRose(center: TPoint, radius: number, random: Random): TPane[] {
	const panes: TPane[] = []
	const add = (path: Path2D, distance: number, angle: number, color: TColor, reach = 0.2) => panes.push({ path, center: { x: center.x + Math.cos(angle) * distance, y: center.y + Math.sin(angle) * distance }, reach: radius * reach, color, clear: false, seed: random.uniform() * 100, flash: 0 })
	const sectors = 12
	const step = TURN / sectors
	for (let sector = 0; sector < sectors * 2; sector++) add(ringPane(center, radius * 0.9, radius, (sector * step) / 2, ((sector + 1) * step) / 2), radius * 0.95, ((sector + 0.5) * step) / 2, sector % 2 === 0 ? JEWELS[1] : JEWELS[0])
	for (let sector = 0; sector < sectors; sector++) add(ringPane(center, radius * 0.18, radius * 0.9, sector * step, (sector + 1) * step), radius * 0.6, (sector + 0.5) * step, sector % 2 === 0 ? JEWELS[1] : JEWELS[4], 0.42)
	for (let sector = 0; sector < sectors; sector++) add(circlePane({ x: center.x + Math.cos(sector * step) * radius * 0.79, y: center.y + Math.sin(sector * step) * radius * 0.79 }, radius * 0.085), radius * 0.79, sector * step, sector % 2 === 0 ? JEWELS[2] : JEWELS[3], 0.1)
	for (let sector = 0; sector < sectors; sector++) {
		const angle = (sector + 0.5) * step
		add(petalPane(center, radius * 0.2, radius * 0.86, angle, step * 0.42), radius * 0.6, angle, sector % 3 === 0 ? JEWELS[0] : sector % 3 === 1 ? JEWELS[5] : JEWELS[6], 0.34)
		add(petalPane(center, radius * 0.34, radius * 0.7, angle, step * 0.24), radius * 0.54, angle, JEWELS[2])
	}
	add(circlePane(center, radius * 0.2), 0, 0, JEWELS[1])
	for (let sector = 0; sector < 8; sector++) add(petalPane(center, 0, radius * 0.18, (sector / 8) * TURN, TURN / 22), radius * 0.1, (sector / 8) * TURN, sector % 2 === 0 ? JEWELS[2] : JEWELS[0])
	add(circlePane(center, radius * 0.05), 0, 0, JEWELS[6])
	return panes
}

function buildLattice(width: number, height: number, center: TPoint, radius: number, random: Random): TPane[] {
	const unit = Math.min(width, height)
	const cellWidth = unit * LATTICE.width
	const cellHeight = unit * LATTICE.height
	const panes: TPane[] = []
	for (let row = -1; row < (height / cellHeight) * 2 + 1; row++) {
		for (let column = -1; column < width / cellWidth + 1; column++) {
			const x = column * cellWidth + (row % 2 === 0 ? 0 : cellWidth / 2)
			const y = (row * cellHeight) / 2
			if (Math.hypot(x - center.x, y - center.y) < radius - unit * 0.09) continue
			const path = new Path2D()
			path.moveTo(x, y - cellHeight / 2)
			path.lineTo(x + cellWidth / 2, y)
			path.lineTo(x, y + cellHeight / 2)
			path.lineTo(x - cellWidth / 2, y)
			path.closePath()
			const accent = random.chance(0.16)
			const jewel = JEWELS[random.int(0, JEWELS.length - 1)]
			panes.push({ path, center: { x, y }, reach: cellHeight / 2, color: jewel, clear: !accent, seed: random.uniform() * 100, flash: 0 })
		}
	}
	return panes
}

function paintOutside(look: TSceneLook, noise: ValueNoise): TSurface['canvas'] {
	const palette = look.palette
	const { width, height } = OUTSIDE
	return painted(width, height, (context) => {
		const sky = context.createLinearGradient(0, 0, 0, height)
		palette.sky.forEach((color, index) => sky.addColorStop([0, 0.5, 0.72, 1][index], color))
		context.fillStyle = sky
		context.fillRect(0, 0, width, height)
		const orb = context.createRadialGradient(palette.moon.x * width, palette.moon.y * height, 0, palette.moon.x * width, palette.moon.y * height, palette.moon.size * height)
		orb.addColorStop(0, palette.moon.color)
		orb.addColorStop(1, 'rgba(255, 255, 255, 0)')
		context.fillStyle = orb
		context.fillRect(0, 0, width, height)
		const blob = (color: string, x: number, y: number, size: number) => {
			const softness = context.createRadialGradient(x, y, 0, x, y, size)
			softness.addColorStop(0, color)
			softness.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
			context.fillStyle = softness
			context.fillRect(x - size, y - size, size * 2, size * 2)
		}
		for (let index = 0; index < 26; index++) blob(palette.cloud, noise.at(index * 3.1, 4) * width * 1.4 - width * 0.2, height * (0.08 + noise.at(index * 2.3, 40) * 0.5), 9 + noise.at(index * 1.7, 80) * 20)
		for (let index = 0; index < 34; index++) blob(palette.foliage, (index / 33) * width, height * (0.8 + noise.at(index * 1.9, 120) * 0.24), 10 + noise.at(index * 2.9, 160) * 17)
	})
}

function paintRipples(noise: ValueNoise): TSurface['canvas'] {
	const heightAt = (horizontal: number, vertical: number) => noise.fractal(horizontal * 17, vertical * 7, { octaves: 3 }) + 0.35 * noise.at(horizontal * 52 + 9, vertical * 44)
	const step = 1 / TEXTURE.width
	return shaded(TEXTURE.width, TEXTURE.height, (horizontal, vertical) => {
		const level = heightAt(horizontal, vertical)
		const slope = (level - heightAt(horizontal + step, vertical + step)) * 9
		const crest = Math.max(0, 1 - Math.abs(noise.at(horizontal * 13 + level * 2, vertical * 6 + level * 2) - 0.5) * 15)
		const tone = Math.round(clamp(0.5 + slope + crest * 0.26, 0.1, 1) * 255)
		return [tone, tone, tone, 255]
	})
}

function paintBubbles(context: TCanvasContext, pane: TPane, random: Random, unit: number): void {
	for (let index = random.int(0, 4); index > 0; index--) {
		const x = pane.center.x + (random.uniform() - 0.5) * pane.reach
		const y = pane.center.y + (random.uniform() - 0.5) * pane.reach
		const size = unit * (0.0012 + random.uniform() ** 2 * 0.003)
		context.lineWidth = Math.max(0.6, size * 0.4)
		context.strokeStyle = 'rgba(0, 0, 0, 0.28)'
		context.stroke(circlePane({ x, y }, size))
		context.fillStyle = 'rgba(255, 255, 255, 0.6)'
		context.fill(circlePane({ x: x - size * 0.3, y: y - size * 0.35 }, size * 0.42))
	}
}

function paintGlass(look: TSceneLook, width: number, height: number, panes: readonly TPane[], noise: ValueNoise): TSurface['canvas'] {
	const palette = look.palette
	const random = new Random(77)
	const unit = Math.min(width, height)
	const outside = paintOutside(look, noise)
	const ripples = paintRipples(noise)
	return painted(width, height, (context) => {
		context.imageSmoothingQuality = 'high'
		context.lineJoin = 'round'
		panes.forEach((pane) => {
			const { center, reach } = pane
			const color = look.recolor(pane.color)
			const tint = (level: number, white: number, alpha: number) => `rgba(${color.map((channel) => Math.round(mix(channel * level, 255, white))).join(', ')}, ${alpha})`
			context.save()
			context.clip(pane.path)
			const shift = () => (random.uniform() - 0.5) * REFRACTION
			context.drawImage(outside, (shift() - REFRACTION / 2) * width, (shift() - REFRACTION / 2) * height, width * (1 + REFRACTION * 2), height * (1 + REFRACTION * 2))
			const body = context.createRadialGradient(center.x - reach * 0.18, center.y - reach * 0.24, 0, center.x, center.y, reach * 1.15)
			const strength = pane.clear ? 1 - palette.clear : 1
			body.addColorStop(0, tint(1, palette.core, (pane.clear ? 0.26 : 0.86) * strength))
			body.addColorStop(0.55, tint(1, palette.core * 0.35, (pane.clear ? 0.4 : 0.94) * strength))
			body.addColorStop(1, tint(palette.rim, 0, (pane.clear ? 0.62 : 0.98) * strength))
			context.fillStyle = body
			context.fill(pane.path)
			context.globalCompositeOperation = 'overlay'
			context.globalAlpha = palette.texture * (pane.clear ? 1 : 0.8)
			context.translate(center.x, center.y)
			context.rotate((random.uniform() - 0.5) * 1.1 + (random.chance() ? 0 : Math.PI / 2))
			const span = unit * (0.62 + random.uniform() * 0.4)
			context.drawImage(ripples, -span * (0.25 + random.uniform() * 0.5), -span * (0.25 + random.uniform() * 0.4), span * 1.4, span)
			context.restore()
			context.save()
			context.clip(pane.path)
			paintBubbles(context, pane, random, unit)
			for (const [thickness, alpha] of [[0.026, 0.1], [0.017, 0.13], [0.01, 0.2]] as const) {
				context.strokeStyle = `rgba(0, 0, 0, ${alpha})`
				context.lineWidth = unit * thickness
				context.stroke(pane.path)
			}
			context.translate(unit * 0.0032, unit * 0.0038)
			context.strokeStyle = 'rgba(255, 255, 255, 0.42)'
			context.lineWidth = Math.max(0.8, unit * 0.0014)
			context.stroke(pane.path)
			context.restore()
		})
	})
}

type TLeadGroup = { readonly panes: readonly TPane[]; readonly thickness: number; readonly joints: readonly TPoint[] }

function paintLead(look: TSceneLook, width: number, height: number, groups: readonly TLeadGroup[], center: TPoint, radius: number): TSurface['canvas'] {
	const [shadow, metal, shine] = look.palette.lead
	return painted(width, height, (context) => {
		context.lineJoin = 'round'
		const came = (paths: readonly Path2D[], thickness: number) => {
			const layers = [{ color: shadow, size: 1, offset: 0 }, { color: metal, size: 0.56, offset: -0.06 }, { color: shine, size: 0.15, offset: -0.18 }]
			layers.forEach(({ color, size, offset }) => {
				context.save()
				context.translate(thickness * offset, thickness * offset)
				context.strokeStyle = color
				context.lineWidth = Math.max(0.6, thickness * size)
				paths.forEach((path) => context.stroke(path))
				context.restore()
			})
		}
		groups.forEach((group, index) => {
			if (index > 0) {
				context.globalCompositeOperation = 'destination-out'
				context.fill(circlePane(center, radius))
				context.globalCompositeOperation = 'source-over'
			}
			came(group.panes.map((pane) => pane.path), group.thickness)
			group.joints.forEach((joint) => {
				const size = group.thickness * 0.95
				const solder = context.createRadialGradient(joint.x - size * 0.35, joint.y - size * 0.4, 0, joint.x, joint.y, size)
				solder.addColorStop(0, shine)
				solder.addColorStop(0.4, metal)
				solder.addColorStop(1, shadow)
				context.fillStyle = solder
				context.fill(circlePane(joint, size))
			})
		})
		came([circlePane(center, radius)], Math.min(width, height) * 0.019)
	})
}

export const stained: TCanvasProgram = {
	scale: 0.8,
	create: ({ width, height }, emit) => {
		const random = new Random(1163)
		const noise = new ValueNoise(48)
		const unit = Math.min(width, height)
		const center = { x: width * 0.5, y: height * 0.48 }
		const radius = unit * 0.44
		const lattice = buildLattice(width, height, center, radius, random)
		const rose = buildRose(center, radius, random)
		const joints = lattice.flatMap(({ center: middle }) => [{ x: middle.x, y: middle.y - (unit * LATTICE.height) / 2 }, { x: middle.x + (unit * LATTICE.width) / 2, y: middle.y }])
		const scene = byLook(PALETTES, ANCHORS, (look) => ({
			palette: look.palette,
			glass: paintGlass(look, width, height, [...lattice, ...rose], noise),
			lead: paintLead(look, width, height, [{ panes: lattice, thickness: unit * 0.0066, joints }, { panes: rose, thickness: unit * 0.0088, joints: [] }], center, radius),
		}))
		type TScene = ReturnType<typeof scene>
		const shades = createSurface(width * SHADE_SCALE, height * SHADE_SCALE)
		shades.context.scale(SHADE_SCALE, SHADE_SCALE)
		const sun = { x: width * 0.3, y: height * 0.2 }

		const shadePanes = (context: TCanvasContext, panes: readonly TPane[], seconds: number, deltaSeconds: number, { palette }: TScene) => {
			for (const pane of panes) {
				const passing = noise.at(pane.center.x / (unit * 0.42) - seconds * 0.11, pane.center.y / (unit * 0.42) + seconds * 0.05)
				const near = Math.exp(-(((pane.center.x - sun.x) ** 2 + (pane.center.y - sun.y) ** 2) / (unit * 0.42) ** 2))
				pane.flash = Math.max(0, pane.flash - deltaSeconds * 0.8)
				const light = palette.base + passing * palette.reach * 0.62 + near * 0.36 + Math.sin(seconds * 0.7 + pane.seed) * 0.03 + pane.flash * 0.6
				const tone = Math.round(light <= 1 ? NEUTRAL_TONE * Math.max(0, light) : mix(NEUTRAL_TONE, 255, Math.min(1, light - 1)))
				context.fillStyle = `rgb(${tone}, ${tone}, ${tone})`
				context.fill(pane.path)
			}
		}

		return {
			pointerDown: (point) => {
				emit?.('ring', { pan: panAt(point.x, width) })
				for (const pane of [...rose, ...lattice]) pane.flash = Math.max(pane.flash, clamp(1 - Math.hypot(pane.center.x - point.x, pane.center.y - point.y) / (unit * 0.3)))
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings }) => {
				const current = scene(settings)
				const targetX = pointer?.x ?? width * (0.5 + Math.cos(seconds * 0.09) * 0.4)
				const targetY = pointer?.y ?? height * (0.36 + Math.sin(seconds * 0.13) * 0.26)
				const follow = Math.min(1, deltaSeconds * 1.6)
				sun.x += (targetX - sun.x) * follow
				sun.y += (targetY - sun.y) * follow
				context.drawImage(current.glass, 0, 0)
				shadePanes(shades.context, lattice, seconds, deltaSeconds, current)
				shadePanes(shades.context, rose, seconds, deltaSeconds, current)
				context.globalCompositeOperation = 'hard-light'
				context.drawImage(shades.canvas, 0, 0, width, height)
				const halo = context.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, unit * 0.55)
				halo.addColorStop(0, current.palette.glow)
				halo.addColorStop(1, 'rgba(255, 240, 210, 0)')
				context.globalCompositeOperation = 'overlay'
				context.fillStyle = halo
				context.fillRect(0, 0, width, height)
				context.globalCompositeOperation = 'source-over'
				context.drawImage(current.lead, 0, 0)
			},
		}
	},
}
