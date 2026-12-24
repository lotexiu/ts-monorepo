import { Random, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byMode, clamp, mix, painted, shaded } from './surface'
import type { TSceneMode, TSurface } from './surface'

const TURN = Math.PI * 2
const JEWELS = [[214, 32, 58], [24, 74, 196], [246, 176, 30], [16, 142, 96], [122, 44, 178], [18, 150, 196], [236, 106, 34]] as const
const LATTICE = { width: 0.098, height: 0.15 }
const PALETTES = {
	dark: { lead: '#07070b', leadShine: 'rgba(210, 214, 235, 0.22)', base: 0.3, light: 0.95, wash: [18, 18, 38], washing: 0.22, sun: 'rgba(255, 236, 190, 0.2)', latticeWash: 0.5 },
	light: { lead: '#33333d', leadShine: 'rgba(255, 255, 255, 0.45)', base: 0.72, light: 0.5, wash: [255, 252, 244], washing: 0.34, sun: 'rgba(255, 255, 255, 0.4)', latticeWash: 0.66 },
} as const

type TPane = { readonly path: Path2D; readonly center: TPoint; readonly color: readonly [number, number, number]; readonly seed: number; flash: number }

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
	const add = (path: Path2D, distance: number, angle: number, color: readonly [number, number, number]) => panes.push({ path, center: { x: center.x + Math.cos(angle) * distance, y: center.y + Math.sin(angle) * distance }, color, seed: random.uniform() * 100, flash: 0 })
	const sectors = 12
	const step = TURN / sectors
	for (let sector = 0; sector < sectors * 2; sector++) add(ringPane(center, radius * 0.9, radius, (sector * step) / 2, ((sector + 1) * step) / 2), radius * 0.95, ((sector + 0.5) * step) / 2, sector % 2 === 0 ? JEWELS[1] : JEWELS[0])
	for (let sector = 0; sector < sectors; sector++) add(ringPane(center, radius * 0.18, radius * 0.9, sector * step, (sector + 1) * step), radius * 0.6, (sector + 0.5) * step, sector % 2 === 0 ? JEWELS[1] : JEWELS[4])
	for (let sector = 0; sector < sectors; sector++) add(circlePane({ x: center.x + Math.cos(sector * step) * radius * 0.79, y: center.y + Math.sin(sector * step) * radius * 0.79 }, radius * 0.085), radius * 0.79, sector * step, sector % 2 === 0 ? JEWELS[2] : JEWELS[3])
	for (let sector = 0; sector < sectors; sector++) {
		const angle = (sector + 0.5) * step
		add(petalPane(center, radius * 0.2, radius * 0.86, angle, step * 0.42), radius * 0.6, angle, sector % 3 === 0 ? JEWELS[0] : sector % 3 === 1 ? JEWELS[5] : JEWELS[6])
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
			const accent = random.chance(0.2)
			const jewel = JEWELS[random.int(0, JEWELS.length - 1)]
			panes.push({ path, center: { x, y }, color: accent ? jewel : ([mix(jewel[0], 78, 0.62), mix(jewel[1], 128, 0.62), mix(jewel[2], 158, 0.62)] as const), seed: random.uniform() * 100, flash: 0 })
		}
	}
	return panes
}

function paintLead(mode: TSceneMode, width: number, height: number, groups: readonly { readonly panes: readonly TPane[]; readonly thickness: number }[], center: TPoint, radius: number): TSurface['canvas'] {
	const palette = PALETTES[mode]
	return painted(width, height, (context) => {
		context.lineJoin = 'round'
		groups.forEach((group, index) => {
			if (index > 0) {
				context.globalCompositeOperation = 'destination-out'
				context.fill(circlePane(center, radius))
				context.globalCompositeOperation = 'source-over'
			}
			context.strokeStyle = palette.lead
			context.lineWidth = group.thickness
			group.panes.forEach((pane) => context.stroke(pane.path))
			context.strokeStyle = palette.leadShine
			context.lineWidth = Math.max(0.6, group.thickness * 0.16)
			context.save()
			context.translate(-group.thickness * 0.14, -group.thickness * 0.14)
			group.panes.forEach((pane) => context.stroke(pane.path))
			context.restore()
		})
		context.strokeStyle = palette.lead
		context.lineWidth = Math.min(width, height) * 0.017
		context.stroke(circlePane(center, radius))
	})
}

export const stained: TCanvasProgram = {
	scale: 0.8,
	framesPerSecond: 20,
	create: ({ width, height }) => {
		const random = new Random(1163)
		const noise = new ValueNoise(48)
		const unit = Math.min(width, height)
		const center = { x: width * 0.5, y: height * 0.48 }
		const radius = unit * 0.44
		const lattice = buildLattice(width, height, center, radius, random)
		const rose = buildRose(center, radius, random)
		const texture = shaded(260, 160, (horizontal, vertical) => {
			const ripple = noise.fractal(horizontal * 34, vertical * 14, { octaves: 3 })
			return [ripple > 0.5 ? 255 : 0, ripple > 0.5 ? 255 : 0, ripple > 0.5 ? 255 : 0, Math.abs(ripple - 0.5) * 120]
		})
		const scene = byMode((mode) => ({ palette: PALETTES[mode], lead: paintLead(mode, width, height, [{ panes: lattice, thickness: unit * 0.0055 }, { panes: rose, thickness: unit * 0.0085 }], center, radius) }))
		type TScene = ReturnType<typeof scene>
		const sun = { x: width * 0.3, y: height * 0.2 }

		const drawPanes = (context: TCanvasContext, panes: readonly TPane[], seconds: number, deltaSeconds: number, washing: number, current: TScene) => {
			const { palette } = current
			panes.forEach((pane) => {
				const passing = noise.at(pane.center.x / (unit * 0.42) - seconds * 0.11, pane.center.y / (unit * 0.42) + seconds * 0.05)
				const near = Math.exp(-(((pane.center.x - sun.x) ** 2 + (pane.center.y - sun.y) ** 2) / (unit * 0.42) ** 2))
				pane.flash = Math.max(0, pane.flash - deltaSeconds * 0.8)
				const light = clamp(palette.base + passing * palette.light * 0.62 + near * 0.42 + Math.sin(seconds * 0.7 + pane.seed) * 0.03 + pane.flash * 0.6, 0, 1.45)
				const channel = (index: 0 | 1 | 2) => {
					const washed = mix(pane.color[index], palette.wash[index], washing)
					return Math.round(light <= 1 ? washed * light : mix(washed, 255, (light - 1) * 0.9))
				}
				context.fillStyle = `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`
				context.fill(pane.path)
			})
		}

		return {
			pointerDown: (point) => {
				for (const pane of [...rose, ...lattice]) pane.flash = Math.max(pane.flash, clamp(1 - Math.hypot(pane.center.x - point.x, pane.center.y - point.y) / (unit * 0.3)))
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings }) => {
				const current = scene(settings)
				const targetX = pointer?.x ?? width * (0.5 + Math.cos(seconds * 0.09) * 0.4)
				const targetY = pointer?.y ?? height * (0.36 + Math.sin(seconds * 0.13) * 0.26)
				const follow = Math.min(1, deltaSeconds * 1.6)
				sun.x += (targetX - sun.x) * follow
				sun.y += (targetY - sun.y) * follow
				drawPanes(context, lattice, seconds, deltaSeconds, current.palette.latticeWash, current)
				drawPanes(context, rose, seconds, deltaSeconds, current.palette.washing, current)
				context.globalAlpha = 0.5
				context.drawImage(texture, 0, 0, width, height)
				context.globalAlpha = 1
				const halo = context.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, unit * 0.55)
				halo.addColorStop(0, current.palette.sun)
				halo.addColorStop(1, 'rgba(255, 240, 210, 0)')
				context.fillStyle = halo
				context.fillRect(0, 0, width, height)
				context.drawImage(current.lead, 0, 0)
			},
		}
	},
}
