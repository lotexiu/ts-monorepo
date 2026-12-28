import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, clamp, glowSprite, mix, painted, panAt, withAlpha } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const HORIZON = 0.6
const TILE_ROWS = 26
const TILE_REACH = 22
const TILE_SPEED = 0.22
const CAMERA_HEIGHT = 0.92
const WARP_SECONDS = 1.5
const WARP_BANDS = 54
const ECHOES = 5
const SUN_STRIPES = 7
const PALETTES = {
	dark: {
		sky: ['#160a33', '#4a1f78', '#c04f9d', '#ff9ab8'], floor: ['#ff9ab8', '#c65fb4', '#5a2a8c'], tile: '#1a0c38', haze: 'rgba(255, 154, 184, 1)', stone: ['#6a4c92', '#e9c9ea', '#fff2f6', '#c79bcf', '#573d80'], stoneShade: 'rgba(48, 20, 84, 0.42)', groove: 'rgba(74, 38, 112, 0.5)',
		scene: ['#2b1160', '#c23a94', '#ff8a6b', '#ffd27a'], sea: ['#ff8fa0', '#7a35a8', '#2a1460'], sun: ['#fff0a0', '#ff5fa2'], palm: '#1a0838', panel: '#efd9f4', panelLight: '#ffffff', panelShade: '#6d4b93', bar: ['#ff6ec7', '#8f7bff', '#38e8d0'], barText: '#ffffff',
		mint: ['#0f8f83', '#37dcc0', '#c9fff2'], rose: ['#a02c86', '#ff7ac6', '#ffe0f2'], glyph: '#5ff5d8', glyphShade: 'rgba(24, 8, 56, 0.55)', star: 'rgba(255, 232, 250, 1)', cloud: 'rgba(255, 170, 214, 0.2)',
	},
	light: {
		sky: ['#f79ab0', '#f9adba', '#fcc3c6', '#ffdcd4'], floor: ['#ffdcd4', '#f8adba', '#f38fa9'], tile: '#2b1a35', haze: 'rgba(255, 220, 212, 1)', stone: ['#b79fae', '#f6ebe6', '#ffffff', '#ddcace', '#a58da0'], stoneShade: 'rgba(120, 60, 92, 0.3)', groove: 'rgba(140, 104, 126, 0.42)',
		scene: ['#6b3fa0', '#e8609c', '#ff9d6e', '#ffdf92'], sea: ['#ffb0a0', '#c06cc4', '#6b46a8'], sun: ['#fff3b0', '#ff7a96'], palm: '#35184a', panel: '#f6e6ea', panelLight: '#ffffff', panelShade: '#8d6a86', bar: ['#f0559f', '#9a78e8', '#2fc9ae'], barText: '#ffffff',
		mint: ['#1c9d84', '#52dcb6', '#d6fff0'], rose: ['#c24a86', '#ff8fbf', '#fff0f6'], glyph: '#3fd3a8', glyphShade: 'rgba(150, 50, 90, 0.38)', star: 'rgba(255, 255, 255, 1)', cloud: 'rgba(255, 255, 255, 0.34)',
	},
} as const
const ANCHORS = { dark: '#ff7ac6', light: '#f79ab0' } as const
const KATAKANA: readonly (readonly (readonly [number, number])[])[][] = [
	[[[0.1, 0.16], [0.9, 0.16], [0.82, 0.32], [0.6, 0.46]], [[0.5, 0.36], [0.47, 0.62], [0.2, 0.92]]],
	[[[0.36, 0.06], [0.36, 0.94]], [[0.36, 0.38], [0.8, 0.6]]],
	[[[0.2, 0.12], [0.8, 0.12]], [[0.1, 0.38], [0.88, 0.38], [0.76, 0.66], [0.36, 0.93]]],
	[[[0.14, 0.16], [0.8, 0.16], [0.6, 0.52], [0.1, 0.92]], [[0.56, 0.58], [0.92, 0.92]]],
]

type TSceneLook = TLook<typeof PALETTES>
type TVector = readonly [number, number, number]
type TSolid = { readonly corners: readonly TVector[]; readonly faces: readonly (readonly number[])[] }

const GOLDEN = (1 + Math.sqrt(5)) / 2
const ICOSAHEDRON: TSolid = {
	corners: [[-1, GOLDEN, 0], [1, GOLDEN, 0], [-1, -GOLDEN, 0], [1, -GOLDEN, 0], [0, -1, GOLDEN], [0, 1, GOLDEN], [0, -1, -GOLDEN], [0, 1, -GOLDEN], [GOLDEN, 0, -1], [GOLDEN, 0, 1], [-GOLDEN, 0, -1], [-GOLDEN, 0, 1]].map(([across, up, forward]) => [across / 1.902, up / 1.902, forward / 1.902] as const),
	faces: [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]],
}
const PYRAMID: TSolid = { corners: [[0, 1, 0], [0.85, -0.6, 0.85], [-0.85, -0.6, 0.85], [-0.85, -0.6, -0.85], [0.85, -0.6, -0.85]], faces: [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [1, 2, 3, 4]] }

function fillDown(context: TCanvasContext, colors: readonly string[], top: number, bottom: number): void {
	const gradient = context.createLinearGradient(0, top, 0, bottom)
	colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color))
	context.fillStyle = gradient
}

function paintSky(look: TSceneLook, width: number, height: number): TSurface['canvas'] {
	const { palette, mode } = look
	const horizon = height * HORIZON
	return painted(width, height, (context) => {
		fillDown(context, palette.sky, 0, horizon)
		context.fillRect(0, 0, width, horizon + 1)
		fillDown(context, palette.floor, horizon, height)
		context.fillRect(0, horizon, width, height - horizon)
		const unit = Math.min(width, height)
		if (mode === 'dark') {
			for (let index = 0; index < 130; index++) {
				const [across, down] = [((index * 0.6180339) % 1) * width, ((index * 0.7548776) % 1) ** 1.4 * horizon * 0.8]
				context.fillStyle = withAlpha(palette.star, (1 - down / horizon) * (0.25 + ((index * 0.37) % 1) * 0.6))
				context.beginPath()
				context.arc(across, down, unit * (0.0007 + ((index * 0.83) % 1) * 0.0012), 0, TURN)
				context.fill()
			}
		}
		context.fillStyle = palette.cloud
		for (const [across, down, size] of [[0.12, 0.45, 1], [0.44, 0.53, 0.8], [0.93, 0.5, 1.15], [0.62, 0.12, 0.6]] as const) {
			for (let layer = 0; layer < 4; layer++) {
				const breadth = unit * size * (0.34 - layer * 0.062)
				context.beginPath()
				context.roundRect(across * width - breadth + layer * unit * 0.03, down * height - layer * unit * 0.018 * size, breadth * 2, unit * 0.014 * size, unit)
				context.fill()
			}
		}
	})
}

function paintHaze(look: TSceneLook, height: number): TSurface['canvas'] {
	return painted(8, height, (context) => {
		const horizon = height * HORIZON
		const gradient = context.createLinearGradient(0, horizon, 0, height)
		for (const [stop, alpha] of [[0, 1], [0.06, 0.9], [0.2, 0.42], [0.5, 0.1], [1, 0]] as const) gradient.addColorStop(stop, withAlpha(look.palette.haze, alpha))
		context.fillStyle = gradient
		context.fillRect(0, horizon, 8, height - horizon)
	})
}

function paintColumn(look: TSceneLook, breadth: number, height: number, isBroken: boolean): TSurface['canvas'] {
	const { palette } = look
	const middle = breadth / 2
	const slab = (context: TCanvasContext, top: number, thickness: number, reach: number, corner = 0, isShaded = true) => {
		const gradient = context.createLinearGradient(middle - reach, 0, middle + reach, 0)
		palette.stone.forEach((color, index) => gradient.addColorStop([0, 0.22, 0.42, 0.74, 1][index], color))
		context.fillStyle = gradient
		context.beginPath()
		context.roundRect(middle - reach, top, reach * 2, thickness, corner)
		context.fill()
		if (!isShaded) return
		context.fillStyle = palette.stoneShade
		context.fillRect(middle - reach + corner, top + thickness * 0.86, (reach - corner) * 2, thickness * 0.14)
	}
	return painted(breadth, height, (context) => {
		const shaftTop = isBroken ? height * 0.04 : breadth * 0.42
		const shaftBottom = height - breadth * 0.34
		context.save()
		context.beginPath()
		context.moveTo(middle - breadth * 0.33, shaftBottom)
		if (isBroken) for (const [across, down] of [[-0.31, 0.3], [-0.21, 0.13], [-0.12, 0.24], [0.01, 0.02], [0.12, 0.17], [0.2, 0.1], [0.31, 0.42]] as const) context.lineTo(middle + across * breadth, shaftTop + down * breadth)
		else for (const side of [-0.29, 0.29]) context.lineTo(middle + side * breadth, shaftTop)
		context.lineTo(middle + breadth * 0.33, shaftBottom)
		context.closePath()
		context.clip()
		slab(context, 0, height, breadth * 0.33, 0, false)
		for (let flute = 0; flute <= 9; flute++) {
			const angle = (flute / 9 - 0.5) * Math.PI
			const across = Math.sin(angle)
			const thickness = Math.max(1, breadth * 0.034 * Math.cos(angle))
			context.fillStyle = palette.groove
			context.beginPath()
			context.moveTo(middle + across * breadth * 0.285, shaftTop)
			context.lineTo(middle + across * breadth * 0.285 + thickness, shaftTop)
			context.lineTo(middle + across * breadth * 0.325 + thickness, shaftBottom)
			context.lineTo(middle + across * breadth * 0.325, shaftBottom)
			context.fill()
		}
		context.restore()
		slab(context, shaftBottom - breadth * 0.02, breadth * 0.1, breadth * 0.39, breadth * 0.05)
		slab(context, shaftBottom + breadth * 0.08, breadth * 0.09, breadth * 0.43, breadth * 0.045)
		slab(context, shaftBottom + breadth * 0.17, breadth * 0.17, breadth * 0.49)
		if (isBroken) return
		slab(context, breadth * 0.35, breadth * 0.08, breadth * 0.33, breadth * 0.04)
		slab(context, breadth * 0.13, breadth * 0.24, breadth * 0.3, 0, false)
		slab(context, breadth * 0.13, breadth * 0.16, breadth * 0.4)
		for (const side of [-1, 1]) {
			const [across, down, reach] = [middle + side * breadth * 0.355, breadth * 0.25, breadth * 0.135]
			const volute = context.createRadialGradient(across - reach * 0.3, down - reach * 0.3, 0, across, down, reach)
			volute.addColorStop(0, palette.stone[2])
			volute.addColorStop(0.7, palette.stone[1])
			volute.addColorStop(1, palette.stone[3])
			context.fillStyle = volute
			context.beginPath()
			context.arc(across, down, reach, 0, TURN)
			context.fill()
			context.strokeStyle = palette.groove
			context.lineWidth = Math.max(1, breadth * 0.018)
			context.beginPath()
			for (let step = 0; step <= 60; step++) {
				const angle = (step / 60) * TURN * 2.2
				const spiral = reach * 0.86 * (1 - step / 66)
				context.lineTo(across + Math.cos(-Math.PI / 2 + angle * side) * spiral, down + Math.sin(-Math.PI / 2 + angle * side) * spiral)
			}
			context.stroke()
		}
		slab(context, 0, breadth * 0.14, breadth * 0.49)
	})
}

function paintGlyphs(look: TSceneLook, size: number): TSurface['canvas'] {
	return painted(size * 1.2, size * KATAKANA.length * 1.12, (context) => {
		context.lineJoin = 'miter'
		context.lineCap = 'butt'
		context.lineWidth = size * 0.135
		for (const [offset, color] of [[0.05, look.palette.glyphShade], [0, look.palette.glyph]] as const) {
			context.strokeStyle = color
			KATAKANA.forEach((strokes, index) => strokes.forEach((stroke) => {
				context.beginPath()
				stroke.forEach(([across, down]) => context.lineTo((across + 0.08 + offset) * size, (down + index * 1.1 + 0.02 + offset) * size))
				context.stroke()
			}))
		}
	})
}

function drawPalm(context: TCanvasContext, across: number, base: number, size: number, sway: number): void {
	const [crownAcross, crownDown] = [across + size * (0.16 + sway), base - size]
	context.lineCap = 'round'
	context.lineWidth = size * 0.045
	context.beginPath()
	context.moveTo(across, base)
	context.quadraticCurveTo(across - size * 0.04, base - size * 0.55, crownAcross, crownDown)
	context.stroke()
	for (let frond = 0; frond < 8; frond++) {
		const angle = -Math.PI * (0.02 + (frond / 7) * 0.96) + sway * 0.8
		const [tipAcross, tipDown] = [crownAcross + Math.cos(angle) * size * 0.46, crownDown + Math.sin(angle) * size * 0.2 + size * 0.17]
		const [bendAcross, bendDown] = [crownAcross + Math.cos(angle) * size * 0.26, crownDown + Math.sin(angle) * size * 0.34 - size * 0.05]
		context.beginPath()
		context.moveTo(crownAcross, crownDown)
		context.quadraticCurveTo(bendAcross, bendDown, tipAcross, tipDown)
		context.quadraticCurveTo(bendAcross, bendDown + size * 0.13, crownAcross, crownDown)
		context.fill()
	}
}

export const vaporwave: TCanvasProgram = {
	create: ({ width, height }, emit) => {
		const unit = Math.min(width, height)
		const horizon = height * HORIZON
		const frame = { width: Math.min(width * 0.4, unit * 0.68), height: unit * 0.44, bar: unit * 0.036, edge: Math.max(2, unit * 0.005) }
		const screen = { width: Math.round(frame.width - frame.edge * 4), height: Math.round(frame.height - frame.bar - frame.edge * 5) }
		const columns = [
			{ across: 0.2, breadth: unit * 0.2, height: height * 0.8, base: 0.93, depth: 1, isBroken: false },
			{ across: 0.375, breadth: unit * 0.125, height: height * 0.36, base: 0.79, depth: 0.6, isBroken: true },
			{ across: 0.93, breadth: unit * 0.115, height: height * 0.52, base: 0.745, depth: 0.5, isBroken: false },
		]
		const solids = [
			{ solid: ICOSAHEDRON, tone: 'mint', across: 0.485, down: 0.27, size: unit * 0.085, spin: 0.35, depth: 1.5 },
			{ solid: PYRAMID, tone: 'rose', across: 0.82, down: 0.76, size: unit * 0.07, spin: -0.45, depth: 2.2 },
			{ solid: ICOSAHEDRON, tone: 'rose', across: 0.95, down: 0.15, size: unit * 0.032, spin: -0.7, depth: 0.8 },
			{ solid: PYRAMID, tone: 'mint', across: 0.73, down: 0.09, size: unit * 0.03, spin: 0.8, depth: 0.7 },
		] as const
		const scene = byLook(PALETTES, ANCHORS, (look) => ({
			look,
			sky: paintSky(look, width, height),
			haze: paintHaze(look, height),
			columns: columns.map((column) => paintColumn(look, column.breadth, column.height, column.isBroken)),
			glyphs: paintGlyphs(look, unit * 0.085),
			glow: glowSprite(256, withAlpha(look.palette.haze, 0.8), withAlpha(look.palette.haze, 0.5)),
			screen: painted(screen.width, screen.height, () => undefined),
			copy: painted(width, height, () => undefined),
		}))
		const view = { across: 0, down: 0 }
		const warps: { readonly place: TPoint; age: number }[] = []

		const drawFloor = (context: TCanvasContext, seconds: number, tile: string) => {
			const travel = seconds * TILE_SPEED
			const passed = Math.floor(travel)
			const vanishing = width / 2 + view.across * unit * 0.12
			const downAt = (depth: number) => horizon + ((height - horizon) * CAMERA_HEIGHT) / depth
			context.fillStyle = tile
			context.beginPath()
			for (let row = 0; row < TILE_ROWS; row++) {
				const near = Math.max(0.5, row + 0.5 - (travel - passed))
				const far = row + 1.5 - (travel - passed)
				const [nearDown, farDown] = [downAt(near), downAt(far)]
				const [nearSize, farSize] = [(unit * 0.44) / near, (unit * 0.44) / far]
				for (let column = -TILE_REACH - ((row + passed) % 2); column < TILE_REACH; column += 2) {
					if (vanishing + (column + 1) * farSize < 0 && vanishing + (column + 1) * nearSize < 0) continue
					if (vanishing + column * farSize > width && vanishing + column * nearSize > width) continue
					context.moveTo(vanishing + column * nearSize, nearDown)
					context.lineTo(vanishing + (column + 1) * nearSize, nearDown)
					context.lineTo(vanishing + (column + 1) * farSize, farDown)
					context.lineTo(vanishing + column * farSize, farDown)
					context.closePath()
				}
			}
			context.fill()
		}

		const drawScreen = (seconds: number, current: ReturnType<typeof scene>) => {
			const { palette } = current.look
			const context = current.screen.getContext('2d') as TCanvasContext
			const [across, waterline, radius] = [screen.width * 0.54, screen.height * 0.64, screen.height * 0.3]
			fillDown(context, palette.scene, 0, waterline)
			context.fillRect(0, 0, screen.width, waterline)
			context.save()
			context.beginPath()
			context.rect(0, 0, screen.width, waterline)
			for (let stripe = 0; stripe < SUN_STRIPES; stripe++) {
				const progress = ((stripe + seconds * 0.12) % SUN_STRIPES) / SUN_STRIPES
				const thickness = radius * 0.1 * progress
				context.rect(across - radius, waterline - radius * 1.05 + progress * radius * 1.05, radius * 2, thickness)
			}
			context.clip('evenodd')
			fillDown(context, palette.sun, waterline - radius * 1.45, waterline)
			context.beginPath()
			context.arc(across, waterline - radius * 0.45, radius, 0, TURN)
			context.fill()
			context.restore()
			fillDown(context, palette.sea, waterline, screen.height)
			context.fillRect(0, waterline, screen.width, screen.height - waterline)
			context.fillStyle = palette.sun[0]
			for (let line = 0; line < 13; line++) {
				const progress = line / 13
				const reach = radius * (0.95 - progress * 0.45) * (0.6 + 0.4 * Math.sin(seconds * 1.3 + line * 2.1))
				const drift = Math.sin(seconds * 0.7 + line * 1.7) * radius * 0.12
				context.globalAlpha = 0.75 - progress * 0.5
				context.fillRect(across - reach + drift, waterline + (screen.height - waterline) * progress ** 1.3 + 1, reach * 2, Math.max(1, screen.height * 0.007 * (1 + progress * 2)))
			}
			context.globalAlpha = 1
			context.fillStyle = palette.palm
			context.strokeStyle = palette.palm
			context.beginPath()
			context.ellipse(screen.width * 0.13, waterline + screen.height * 0.03, screen.width * 0.24, screen.height * 0.055, 0, 0, TURN)
			context.fill()
			drawPalm(context, screen.width * 0.1, waterline, screen.height * 0.46, Math.sin(seconds * 0.6) * 0.03)
			drawPalm(context, screen.width * 0.2, waterline, screen.height * 0.31, Math.sin(seconds * 0.6 + 1) * 0.035)
			context.fillStyle = withAlpha(palette.star, 0.05)
			for (let line = 0; line < screen.height; line += 4) context.fillRect(0, line, screen.width, 1)
		}

		const drawFrame = (context: TCanvasContext, left: number, top: number, current: ReturnType<typeof scene>, isEcho: boolean) => {
			const { palette } = current.look
			context.fillStyle = palette.panelShade
			context.fillRect(left, top, frame.width, frame.height)
			context.fillStyle = palette.panelLight
			context.fillRect(left, top, frame.width - frame.edge, frame.height - frame.edge)
			context.fillStyle = palette.panel
			context.fillRect(left + frame.edge, top + frame.edge, frame.width - frame.edge * 2, frame.height - frame.edge * 2)
			const bar = context.createLinearGradient(left, 0, left + frame.width, 0)
			palette.bar.forEach((color, index) => bar.addColorStop(index / 2, color))
			context.fillStyle = bar
			context.fillRect(left + frame.edge * 2, top + frame.edge * 2, frame.width - frame.edge * 4, frame.bar)
			if (isEcho) return
			context.fillStyle = palette.barText
			context.font = `700 ${Math.round(frame.bar * 0.56)}px 'Courier New', monospace`
			context.textBaseline = 'middle'
			context.fillText('paraíso.avi', left + frame.edge * 4, top + frame.edge * 2 + frame.bar * 0.54)
			const button = frame.bar * 0.7
			for (let index = 0; index < 3; index++) {
				const [across, down] = [left + frame.width - frame.edge * 3 - (index + 1) * button * 1.15, top + frame.edge * 2 + (frame.bar - button) / 2]
				context.fillStyle = palette.panel
				context.fillRect(across, down, button, button)
				context.strokeStyle = palette.panelShade
				context.lineWidth = Math.max(1, unit * 0.0018)
				context.beginPath()
				if (index === 0) for (const slope of [-1, 1]) {
					context.moveTo(across + button * 0.28, down + button * (0.5 - slope * 0.22))
					context.lineTo(across + button * 0.72, down + button * (0.5 + slope * 0.22))
				}
				if (index === 1) context.rect(across + button * 0.27, down + button * 0.27, button * 0.46, button * 0.46)
				if (index === 2) {
					context.moveTo(across + button * 0.27, down + button * 0.7)
					context.lineTo(across + button * 0.73, down + button * 0.7)
				}
				context.stroke()
			}
			context.drawImage(current.screen, left + frame.edge * 2, top + frame.edge * 3 + frame.bar)
		}

		const drawSolid = (context: TCanvasContext, { solid, tone, across, down, size, spin, depth }: (typeof solids)[number], seconds: number, current: ReturnType<typeof scene>) => {
			const colors = current.look.palette[tone]
			const [turn, tilt] = [seconds * spin, 0.45 + Math.sin(seconds * 0.4 + across * 9) * 0.25]
			const [left, top] = [across * width + view.across * unit * 0.03 * depth, down * height + view.down * unit * 0.02 * depth + Math.sin(seconds * 0.8 + across * 20) * size * 0.16]
			const placed = solid.corners.map(([cornerAcross, cornerUp, cornerForward]): TVector => {
				const [turnedAcross, turnedForward] = [cornerAcross * Math.cos(turn) + cornerForward * Math.sin(turn), cornerForward * Math.cos(turn) - cornerAcross * Math.sin(turn)]
				return [turnedAcross * size, (cornerUp * Math.cos(tilt) - turnedForward * Math.sin(tilt)) * -size, turnedForward * Math.cos(tilt) + cornerUp * Math.sin(tilt)]
			})
			context.lineJoin = 'round'
			context.lineWidth = Math.max(1, unit * 0.0016)
			for (const face of solid.faces) {
				const [first, second, third] = face.map((corner) => placed[corner])
				const [sideAcross, sideDown, sideForward] = [second[0] - first[0], second[1] - first[1], (second[2] - first[2]) * size]
				const [restAcross, restDown, restForward] = [third[0] - first[0], third[1] - first[1], (third[2] - first[2]) * size]
				const normal = [sideDown * restForward - sideForward * restDown, sideForward * restAcross - sideAcross * restForward, sideAcross * restDown - sideDown * restAcross]
				const length = Math.hypot(...normal) || 1
				if (normal[2] >= 0) continue
				const light = clamp((normal[0] * 0.45 + normal[1] * 0.62 - normal[2] * 0.6) / length)
				context.beginPath()
				face.forEach((corner) => context.lineTo(left + placed[corner][0], top + placed[corner][1]))
				context.closePath()
				context.fillStyle = colors[0]
				context.fill()
				context.globalAlpha = light
				context.fillStyle = colors[light > 0.82 ? 2 : 1]
				context.fill()
				context.globalAlpha = 0.7
				context.strokeStyle = colors[2]
				context.stroke()
				context.globalAlpha = 1
			}
		}

		const drawWarps = (context: TCanvasContext, deltaSeconds: number, current: ReturnType<typeof scene>) => {
			for (let index = warps.length - 1; index >= 0; index--) {
				warps[index].age += deltaSeconds
				if (warps[index].age >= WARP_SECONDS) warps.splice(index, 1)
			}
			if (warps.length === 0) return
			const copy = current.copy.getContext('2d') as TCanvasContext
			copy.drawImage(context.canvas, 0, 0, width, height)
			const band = height / WARP_BANDS
			for (let index = 0; index < WARP_BANDS; index++) {
				const down = index * band
				let shift = 0
				for (const warp of warps) {
					const progress = warp.age / WARP_SECONDS
					const distance = Math.abs(down - warp.place.y) / height - progress * 1.05
					shift += Math.exp(-((distance / 0.09) ** 2)) * Math.sin(warp.age * 17 + down * 0.05) * unit * 0.05 * (1 - progress) ** 1.3 * Math.min(1, warp.age * 12)
				}
				if (Math.abs(shift) < 0.4) continue
				const reach = Math.ceil(band) + 1
				context.drawImage(current.copy, 0, down, width, reach, shift, down, width, reach)
				context.drawImage(current.copy, 0, down, 2, reach, shift > 0 ? 0 : width + shift, down, Math.abs(shift), reach)
				context.globalAlpha = Math.min(0.32, Math.abs(shift) / (unit * 0.09))
				context.fillStyle = current.look.palette[index % 2 === 0 ? 'mint' : 'rose'][1]
				context.fillRect(0, down, width, Math.max(1, band * 0.18))
				context.globalAlpha = 1
			}
		}

		return {
			pointerDown: (point) => {
				emit?.('warp', { pan: panAt(point.x, width) })
				warps.push({ place: point, age: 0 })
			},
			frame: ({ context, seconds, deltaSeconds, pointer, settings }) => {
				const current = scene(settings)
				const ease = Math.min(1, deltaSeconds * 2.2)
				view.across = mix(view.across, pointer === undefined ? 0 : 1 - (pointer.x / width) * 2, ease)
				view.down = mix(view.down, pointer === undefined ? 0 : 1 - (pointer.y / height) * 2, ease)
				context.drawImage(current.sky, 0, 0)
				drawFloor(context, seconds, current.look.palette.tile)
				context.drawImage(current.haze, 0, 0, width, height)
				const drawColumn = (index: number) => {
					const { across, breadth, height: columnHeight, base, depth } = columns[index]
					const [left, bottom] = [across * width - breadth / 2 + view.across * unit * 0.035 * depth, base * height]
					context.save()
					context.beginPath()
					context.rect(left, bottom, breadth, Math.min(height - bottom, breadth * 1.6))
					context.clip()
					context.globalAlpha = 0.2
					context.translate(0, bottom * 2)
					context.scale(1, -1)
					context.drawImage(current.columns[index], left, bottom - columnHeight)
					context.restore()
					context.drawImage(current.columns[index], left, bottom - columnHeight)
				}
				drawColumn(2)
				context.drawImage(current.glyphs, width * 0.345 - unit * 0.05 + view.across * unit * 0.02, height * 0.08 + view.down * unit * 0.01)
				drawColumn(1)
				drawScreen(seconds, current)
				for (let echo = ECHOES; echo >= 0; echo--) {
					const moment = seconds - echo * 0.32
					const left = width * 0.69 - frame.width / 2 + view.across * unit * 0.045 + Math.sin(moment * 0.33) * unit * 0.018 - echo * unit * 0.017
					const top = height * 0.165 + view.down * unit * 0.025 + Math.sin(moment * 0.5) * unit * 0.016 + echo * unit * 0.017
					if (echo === 0) context.drawImage(current.glow, left - frame.width * 0.2, top - frame.height * 0.25, frame.width * 1.4, frame.height * 1.5)
					context.globalAlpha = echo === 0 ? 1 : 0.62 - echo * 0.09
					drawFrame(context, left, top, current, echo > 0)
					context.globalAlpha = 1
				}
				drawColumn(0)
				solids.forEach((solid) => drawSolid(context, solid, seconds, current))
				drawWarps(context, deltaSeconds, current)
			},
		}
	},
}
