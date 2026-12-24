import { EasingUtils, Random } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { byLook, clamp, glowSprite, mix, painted, panAt, smoothstep, withAlpha } from './surface'
import type { TLook, TSurface } from './surface'
import { createScattered, hitPiece, movePiece } from './scatter'
import type { TScattered } from './scatter'

const TURN = Math.PI * 2
const NUMERALS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const MINUTES = 60
const ASSEMBLE_SECONDS = 4.6
const LONGEST_DELAY = 0.5
const WAVE_SECONDS = 1.5
const BLAST_SPEED = 6.5
const BLAST_LONGEST_SECONDS = 0.8
const BLAST_FALLOFF = 2.4
const BLAST_SPREAD = 0.4
const FAINTEST_FORCE = 0.04
const SHAKE_SECONDS = 0.9
const HAND_STEP_SECONDS = 0.14
const EMBER_COUNT = 90
const SPARK_COUNT = 70
const SHARD_COUNT = 30
const COLLAPSE_SECONDS = 38
const COLLAPSE_FORCE = 0.62
const FRACTURE = { angle: -0.72, reach: 0.62, scatter: 0.62 } as const
const PALETTES = {
	dark: {
		sky: ['#1b0406', '#32080a', '#120203'],
		shadeRgb: '6, 0, 2',
		halo: 'rgba(255, 120, 40, 0.34)',
		vein: 'rgba(255, 96, 40, 0.16)',
		gold: ['#5c3410', '#c8862a', '#ffe9a6', '#d99a36', '#6d3f12'],
		edge: '#2a1204',
		shine: 'rgba(255, 238, 180, 0.9)',
		glow: 'rgba(255, 170, 60, 0.9)',
		numeral: '#ffe6a0',
		ember: 'rgba(255, 146, 52, 0.95)',
		emberCore: '#fff3cf',
		beam: 'rgba(255, 214, 120, 0.95)',
		beamCore: '#fffbe6',
		hand: '#fffbe6',
	},
	light: {
		sky: ['#fbf0dc', '#f6dfc0', '#eccba4'],
		shadeRgb: '150, 84, 40',
		halo: 'rgba(255, 250, 226, 0.95)',
		vein: 'rgba(190, 96, 40, 0.13)',
		gold: ['#7a4a14', '#c08a34', '#f3d88e', '#b67c28', '#6b3f10'],
		edge: '#5a340f',
		shine: 'rgba(255, 252, 232, 0.95)',
		glow: 'rgba(255, 196, 92, 0.7)',
		numeral: '#6a3a0c',
		ember: 'rgba(214, 120, 34, 0.8)',
		emberCore: '#fff6df',
		beam: 'rgba(214, 112, 20, 0.85)',
		beamCore: '#fff2c8',
		hand: '#96380a',
	},
} as const
const ANCHORS = { dark: '#d99a36', light: '#c08a34' } as const

type TSceneLook = TLook<typeof PALETTES>

type TArc = { readonly inner: number; readonly outer: number; readonly start: number; readonly sweep: number }

type TPiece = {
	readonly kind: 'arc' | 'numeral' | 'gear' | 'shard'
	readonly arc?: TArc
	readonly numeral?: number
	readonly gear?: number
	readonly x: number
	readonly y: number
	readonly angle: number
	readonly depth: number
	readonly missing: number
	readonly delay: number
	readonly fromAngle: number
	readonly fromDistance: number
	readonly spin: number
	readonly phase: number
	readonly orbit: number
	readonly motion: TScattered
}

type TBlast = { readonly x: number; readonly y: number; readonly strength: number; readonly struck: Set<TPiece>; age: number }

type TEmber = { x: number; y: number; readonly size: number; readonly speed: number; readonly phase: number; readonly depth: number }

type TSpark = { x: number; y: number; speedX: number; speedY: number; life: number }

type TWave = { readonly x: number; readonly y: number; age: number }

type TSprite = { readonly canvas: TSurface['canvas']; readonly width: number; readonly height: number }

type TScene = { readonly look: TSceneLook; readonly back: TSurface['canvas']; readonly pieces: readonly TSprite[]; readonly halo: TSurface['canvas']; readonly ember: TSurface['canvas']; readonly hub: TSurface['canvas']; readonly runes: TSurface['canvas'] }

const RINGS: readonly { readonly inner: number; readonly outer: number; readonly cuts: number; readonly turn: number; readonly gap: number }[] = [
	{ inner: 0.93, outer: 1.08, cuts: 13, turn: 0, gap: 0.03 },
	{ inner: 0.6, outer: 0.645, cuts: 7, turn: 0.018, gap: 0.05 },
	{ inner: 0.33, outer: 0.385, cuts: 5, turn: -0.03, gap: 0.08 },
]
const GEARS = [
	{ radius: 0.235, teeth: 16, x: 0, y: 0, turn: 0.22 },
	{ radius: 0.15, teeth: 10, x: 0.34, y: -0.17, turn: -0.35 },
	{ radius: 0.115, teeth: 8, x: -0.29, y: 0.24, turn: -0.46 },
	{ radius: 0.19, teeth: 13, x: 1.32, y: 0.62, turn: 0.18 },
	{ radius: 0.13, teeth: 9, x: -1.36, y: -0.5, turn: -0.27 },
] as const

function goldOf(context: TCanvasContext, look: TSceneLook, reach: number): CanvasGradient {
	const gradient = context.createLinearGradient(-reach, -reach, reach, reach)
	look.palette.gold.forEach((color, index, all) => gradient.addColorStop(index / (all.length - 1), color))
	return gradient
}

function forge(context: TCanvasContext, look: TSceneLook, path: Path2D, reach: number, unit: number): void {
	const palette = look.palette
	context.shadowColor = palette.glow
	context.shadowBlur = unit * 0.05
	context.fillStyle = goldOf(context, look, reach)
	context.fill(path, 'evenodd')
	context.shadowBlur = 0
	context.save()
	context.clip(path, 'evenodd')
	context.lineWidth = unit * 0.026
	context.strokeStyle = palette.shine
	context.translate(unit * 0.008, unit * 0.008)
	context.globalAlpha = 0.55
	context.stroke(path)
	context.translate(unit * -0.018, unit * -0.018)
	context.strokeStyle = palette.edge
	context.globalAlpha = 0.6
	context.stroke(path)
	context.restore()
	context.lineWidth = Math.max(1, unit * 0.005)
	context.strokeStyle = palette.edge
	context.stroke(path)
}

function arcPath({ inner, outer, sweep }: TArc, radius: number, random: Random): Path2D {
	const path = new Path2D()
	const middle = ((inner + outer) / 2) * radius
	const steps = Math.max(6, Math.ceil(sweep * 26))
	const crack = 0.035
	const [startCrack, endCrack] = [random.range(-crack, crack), random.range(-crack, crack)]
	const place = (distance: number, angle: number) => [Math.cos(angle) * distance - middle, Math.sin(angle) * distance] as const
	const half = sweep / 2
	for (let step = 0; step <= steps; step++) path.lineTo(...place(outer * radius, mix(-half, half, step / steps)))
	path.lineTo(...place(mix(inner, outer, 0.6) * radius, half + endCrack))
	path.lineTo(...place(mix(inner, outer, 0.3) * radius, half - endCrack * 0.6))
	for (let step = steps; step >= 0; step--) path.lineTo(...place(inner * radius, mix(-half, half, step / steps)))
	path.lineTo(...place(mix(inner, outer, 0.35) * radius, -half + startCrack))
	path.lineTo(...place(mix(inner, outer, 0.7) * radius, -half - startCrack * 0.6))
	path.closePath()
	return path
}

function gearPath(radius: number, teeth: number): Path2D {
	const path = new Path2D()
	const step = TURN / teeth
	for (let tooth = 0; tooth < teeth; tooth++) {
		const angle = tooth * step
		for (const [offset, distance] of [[-0.27, 0.82], [-0.17, 1], [0.17, 1], [0.27, 0.82]] as const) path.lineTo(Math.cos(angle + offset * step) * radius * distance, Math.sin(angle + offset * step) * radius * distance)
	}
	path.closePath()
	path.moveTo(radius * 0.6, 0)
	path.arc(0, 0, radius * 0.6, 0, TURN)
	const spokes = new Path2D()
	for (let spoke = 0; spoke < 5; spoke++) {
		const angle = (spoke / 5) * TURN
		const [side, reach] = [radius * 0.055, radius * 0.66]
		spokes.moveTo(Math.cos(angle) * reach - Math.sin(angle) * side, Math.sin(angle) * reach + Math.cos(angle) * side)
		spokes.lineTo(Math.cos(angle) * reach + Math.sin(angle) * side, Math.sin(angle) * reach - Math.cos(angle) * side)
		spokes.lineTo(Math.sin(angle) * side, -Math.cos(angle) * side)
		spokes.lineTo(-Math.sin(angle) * side, Math.cos(angle) * side)
		spokes.closePath()
	}
	path.addPath(spokes)
	return path
}

function sprite(width: number, height: number, paint: (context: TCanvasContext) => void): TSprite {
	return {
		width,
		height,
		canvas: painted(width, height, (context) => {
			context.translate(width / 2, height / 2)
			paint(context)
		}),
	}
}

function paintArc(look: TSceneLook, arc: TArc, radius: number, random: Random, withTicks: boolean): TSprite {
	const margin = radius * 0.12
	const chord = 2 * Math.sin(Math.min(arc.sweep / 2, Math.PI / 2)) * arc.outer * radius
	const middle = ((arc.inner + arc.outer) / 2) * radius
	const sagitta = arc.outer * radius - Math.cos(arc.sweep / 2) * arc.inner * radius
	return sprite(Math.max(sagitta, (arc.outer - arc.inner) * radius) * 2 + margin * 2, chord + margin * 2, (context) => {
		forge(context, look, arcPath(arc, radius, random), radius * 0.4, radius)
		if (!withTicks) return
		context.strokeStyle = look.palette.edge
		const first = Math.ceil(((arc.start) / TURN) * MINUTES)
		const last = Math.floor(((arc.start + arc.sweep) / TURN) * MINUTES)
		for (let minute = first; minute <= last; minute++) {
			const angle = (minute / MINUTES) * TURN - arc.start - arc.sweep / 2
			const [near, far] = [arc.inner + 0.03, arc.outer - (minute % 5 === 0 ? 0.022 : 0.05)]
			context.lineWidth = radius * (minute % 5 === 0 ? 0.012 : 0.006)
			context.beginPath()
			context.moveTo(Math.cos(angle) * near * radius - middle, Math.sin(angle) * near * radius)
			context.lineTo(Math.cos(angle) * far * radius - middle, Math.sin(angle) * far * radius)
			context.stroke()
		}
	})
}

function paintNumeral(look: TSceneLook, text: string, radius: number): TSprite {
	const side = radius * 0.5
	return sprite(side, side, (context) => {
		const palette = look.palette
		context.font = `700 ${radius * 0.205}px 'Cinzel', 'Trajan Pro', 'Times New Roman', serif`
		context.textAlign = 'center'
		context.textBaseline = 'middle'
		context.shadowColor = palette.glow
		context.shadowBlur = radius * 0.07
		context.fillStyle = look.mode === 'dark' ? palette.numeral : goldOf(context, look, radius * 0.12)
		context.fillText(text, 0, 0)
		context.shadowBlur = 0
		context.lineWidth = radius * 0.006
		context.strokeStyle = palette.edge
		context.strokeText(text, 0, 0)
	})
}

function paintBack(look: TSceneLook, width: number, height: number, random: Random): TSurface['canvas'] {
	const palette = look.palette
	return painted(width, height, (context) => {
		const sky = context.createLinearGradient(0, 0, width * 0.4, height)
		palette.sky.forEach((color, index) => sky.addColorStop(index / 2, color))
		context.fillStyle = sky
		context.fillRect(0, 0, width, height)
		const reach = Math.hypot(width, height)
		for (let vein = 0; vein < 26; vein++) {
			let angle = random.range(0, TURN)
			let [x, y] = [width / 2 + Math.cos(angle) * reach * 0.18, height / 2 + Math.sin(angle) * reach * 0.18]
			context.beginPath()
			context.moveTo(x, y)
			for (let step = 0; step < 12; step++) {
				angle += random.range(-0.5, 0.5)
				x += Math.cos(angle) * reach * 0.045
				y += Math.sin(angle) * reach * 0.045
				context.lineTo(x, y)
			}
			context.lineWidth = random.range(0.6, 2.2)
			context.strokeStyle = palette.vein
			context.stroke()
		}
		const shade = context.createRadialGradient(width / 2, height / 2, reach * 0.2, width / 2, height / 2, reach * 0.56)
		const edge = palette.shadeRgb
		shade.addColorStop(0, `rgba(${edge}, 0)`)
		shade.addColorStop(1, `rgba(${edge}, ${look.mode === 'dark' ? 0.82 : 0.3})`)
		context.fillStyle = shade
		context.fillRect(0, 0, width, height)
	})
}

function paintRunes(look: TSceneLook, radius: number, random: Random): TSurface['canvas'] {
	const side = radius * 3.1
	return painted(side, side, (context) => {
		const palette = look.palette
		context.translate(side / 2, side / 2)
		context.strokeStyle = withAlpha(palette.beam, look.mode === 'dark' ? 0.34 : 0.42)
		context.lineWidth = Math.max(1, radius * 0.005)
		for (const distance of [1.26, 1.42]) {
			context.beginPath()
			context.arc(0, 0, distance * radius, 0, TURN)
			context.stroke()
		}
		for (let mark = 0; mark < 36; mark++) {
			context.save()
			context.rotate((mark / 36) * TURN)
			context.translate(1.34 * radius, 0)
			context.beginPath()
			for (let stroke = 0; stroke < 3; stroke++) {
				context.moveTo(random.range(-0.04, 0.04) * radius, random.range(-0.045, 0.045) * radius)
				context.lineTo(random.range(-0.04, 0.04) * radius, random.range(-0.045, 0.045) * radius)
			}
			context.stroke()
			context.restore()
		}
		context.beginPath()
		for (let corner = 0; corner <= 7; corner++) context.lineTo(Math.cos((corner * 3 * TURN) / 7) * 1.26 * radius, Math.sin((corner * 3 * TURN) / 7) * 1.26 * radius)
		context.globalAlpha = 0.45
		context.stroke()
	})
}

function shardPath(size: number, random: Random): Path2D {
	const path = new Path2D()
	const corners = random.int(3, 5)
	for (let corner = 0; corner < corners; corner++) {
		const angle = ((corner + random.range(-0.25, 0.25)) / corners) * TURN
		const distance = size * random.range(0.45, 1)
		path.lineTo(Math.cos(angle) * distance * 1.5, Math.sin(angle) * distance)
	}
	path.closePath()
	return path
}

function fractureAt(angle: number, random: Random): number {
	const away = Math.abs(Math.atan2(Math.sin(angle - FRACTURE.angle), Math.cos(angle - FRACTURE.angle)))
	return random.range(0, 0.03) + Math.exp(-((away / FRACTURE.reach) ** 2)) * FRACTURE.scatter * random.range(0.45, 1)
}

function createPieces(random: Random): TPiece[] {
	const loose = (depth: number) => ({ depth, delay: random.range(0, LONGEST_DELAY), fromAngle: random.range(0, TURN), fromDistance: random.range(1.6, 3.2), spin: random.range(-2.4, 2.4), phase: random.range(0, TURN), motion: createScattered(random.range(0.8, 1.25)) })
	const arcs = RINGS.flatMap((ring, ringIndex) => {
		const cuts = Array.from({ length: ring.cuts }, (_unused, index) => (index + random.range(-0.24, 0.24)) / ring.cuts)
		return cuts.map((cut, index): TPiece => {
			const next = index === ring.cuts - 1 ? cuts[0] + 1 : cuts[index + 1]
			const arc = { inner: ring.inner, outer: ring.outer, start: (cut + ring.gap / ring.cuts) * TURN, sweep: (next - cut - (2 * ring.gap) / ring.cuts) * TURN }
			const angle = arc.start + arc.sweep / 2
			const distance = (arc.inner + arc.outer) / 2
			return { kind: 'arc', arc, x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, angle, missing: fractureAt(angle, random) * (ringIndex === 0 ? 1 : 0.7), orbit: ring.turn, ...loose(random.range(0.7, 1.3)) }
		})
	})
	const numerals = NUMERALS.map((_text, numeral): TPiece => {
		const angle = (numeral / 12) * TURN - Math.PI / 2
		return { kind: 'numeral', numeral, x: Math.cos(angle) * 0.775, y: Math.sin(angle) * 0.775, angle: 0, missing: fractureAt(angle, random) * 0.9, orbit: 0, ...loose(1.15) }
	})
	const gears = GEARS.map((gear, index): TPiece => ({ kind: 'gear', gear: index, x: gear.x, y: gear.y, angle: 0, missing: 0.02, orbit: 0, ...loose(index < 3 ? 0.85 : 1.6) }))
	const shards = Array.from({ length: SHARD_COUNT }, (): TPiece => {
		const angle = FRACTURE.angle + random.normal(0, 0.42)
		const distance = random.range(0.95, 2)
		return { kind: 'shard', x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, angle, missing: random.range(0.04, 0.12), orbit: random.range(-0.004, 0.004), ...loose(random.range(0.8, 2)) }
	})
	return [...shards, ...gears, ...arcs, ...numerals]
}

export const clock: TCanvasProgram = {
	create: ({ width, height }, emit) => {
		const random = new Random(1912)
		const radius = Math.min(width * 0.27, height * 0.35)
		const [centerX, centerY] = [width / 2, height * 0.48]
		const pieces = createPieces(random)
		const embers = Array.from({ length: EMBER_COUNT }, (): TEmber => ({ x: random.range(0, width), y: random.range(0, height), size: random.range(3, 13), speed: random.range(8, 34), phase: random.range(0, TURN), depth: random.range(0.3, 1.6) }))
		const sparks: TSpark[] = []
		const waves: TWave[] = []
		const blasts: TBlast[] = []
		const scene = byLook(PALETTES, ANCHORS, (look): TScene => {
			const shape = new Random(77)
			const palette = look.palette
			return {
				look,
				back: paintBack(look, width, height, new Random(5)),
				halo: glowSprite(Math.round(radius * 2), palette.halo, palette.halo, 0.02),
				ember: glowSprite(32, palette.ember, palette.emberCore, 0.2),
				hub: glowSprite(Math.max(16, Math.round(radius * 0.5)), palette.beam, palette.beamCore, 0.16),
				runes: paintRunes(look, radius, new Random(31)),
				pieces: pieces.map((piece) => {
					if (piece.kind === 'arc') return paintArc(look, piece.arc!, radius, shape, piece.arc!.inner > 0.9)
					if (piece.kind === 'numeral') return paintNumeral(look, NUMERALS[piece.numeral!], radius)
					if (piece.kind === 'shard') {
						const size = radius * shape.range(0.014, 0.055)
						return sprite(size * 5, size * 5, (context) => forge(context, look, shardPath(size, shape), size, radius * 0.5))
					}
					const gear = GEARS[piece.gear!]
					const side = gear.radius * radius * 2.6
					return sprite(side, side, (context) => forge(context, look, gearPath(gear.radius * radius, gear.teeth), gear.radius * radius, radius * 0.7))
				}),
			}
		})
		let collapsedAt: number | undefined
		let latest = 0
		let shake = 0
		let lastTick: number | undefined
		let [leanX, leanY] = [0, 0]

		const spreadBlasts = (deltaSeconds: number) => {
			for (let index = blasts.length - 1; index >= 0; index--) {
				const blast = blasts[index]
				blast.age += deltaSeconds
				for (const piece of pieces) {
					if (blast.struck.has(piece)) continue
					const [towardX, towardY] = [centerX + (piece.x + piece.motion.offsetX) * radius - blast.x, centerY + (piece.y + piece.motion.offsetY) * radius - blast.y]
					const distance = Math.hypot(towardX, towardY) / radius
					if (distance > blast.age * BLAST_SPEED) continue
					blast.struck.add(piece)
					const force = clamp(1.2 - distance / BLAST_FALLOFF) * blast.strength * random.range(0.7, 1.2)
					if (force > FAINTEST_FORCE) hitPiece(piece.motion, Math.atan2(towardY, towardX) + random.range(-BLAST_SPREAD, BLAST_SPREAD), force, Math.sign(piece.spin) * random.range(0.3, 1))
				}
				if (blast.age > BLAST_LONGEST_SECONDS) blasts.splice(index, 1)
			}
		}

		const strike = (wave: TWave, strength = 1) => {
			blasts.push({ x: wave.x, y: wave.y, strength, struck: new Set(), age: 0 })
			shake = Math.max(shake, strength)
			emit?.('strike', { strength, pan: panAt(wave.x, width) })
			for (let index = 0; index < SPARK_COUNT; index++) {
				const [angle, speed] = [random.range(0, TURN), random.range(0.3, 1.5) * radius]
				sparks.push({ x: wave.x, y: wave.y, speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed, life: random.range(0.6, 1.3) })
			}
		}

		const drawHand = (context: TCanvasContext, look: TSceneLook, angle: number, length: number, thickness: number, strength: number) => {
			const palette = look.palette
			context.save()
			context.rotate(angle)
			context.globalAlpha = strength * 0.3
			context.fillStyle = palette.beam
			for (const spread of [3.4, 1.9]) {
				context.beginPath()
				context.moveTo(-length * 0.16, 0)
				context.quadraticCurveTo(length * 0.12, -thickness * spread, length * 1.03, 0)
				context.quadraticCurveTo(length * 0.12, thickness * spread, -length * 0.16, 0)
				context.fill()
			}
			context.globalAlpha = strength
			context.fillStyle = palette.hand
			context.beginPath()
			context.moveTo(-length * 0.14, 0)
			context.quadraticCurveTo(length * 0.1, -thickness, length, 0)
			context.quadraticCurveTo(length * 0.1, thickness, -length * 0.14, 0)
			context.fill()
			context.restore()
		}

		return {
			frame: ({ context, seconds, deltaSeconds, pointer, settings, animated }) => {
				const { look, back, halo, ember, hub, runes, pieces: sprites } = scene(settings)
				const { palette } = look
				const age = animated ? seconds : ASSEMBLE_SECONDS * 2
				latest = age
				collapsedAt ??= age
				if (animated && age - collapsedAt > COLLAPSE_SECONDS) {
					collapsedAt = age
					const heart = { x: centerX, y: centerY, age: 0 }
					waves.push(heart)
					strike(heart, COLLAPSE_FORCE)
				}
				spreadBlasts(deltaSeconds)
				shake = Math.max(0, shake - deltaSeconds / SHAKE_SECONDS)
				const settle = clamp(deltaSeconds * 2.4)
				leanX = mix(leanX, pointer === undefined ? 0 : (pointer.x - centerX) / width, settle)
				leanY = mix(leanY, pointer === undefined ? 0 : (pointer.y - centerY) / height, settle)
				const built = smoothstep(0.3, 1, age / ASSEMBLE_SECONDS)
				const beat = 0.5 + 0.5 * Math.sin(seconds * 1.7)
				context.drawImage(back, 0, 0, width, height)
				context.globalCompositeOperation = look.mode === 'dark' ? 'lighter' : 'source-over'
				const haloSide = radius * (4.3 + beat * 0.25)
				context.globalAlpha = 0.45 + built * 0.55
				context.drawImage(halo, centerX - haloSide / 2, centerY - haloSide / 2, haloSide, haloSide)
				context.save()
				context.translate(centerX - leanX * radius * 0.12, centerY - leanY * radius * 0.12)
				context.rotate(seconds * -0.035)
				context.globalAlpha = built * (0.55 + beat * 0.35)
				context.drawImage(runes, -radius * 1.55, -radius * 1.55, radius * 3.1, radius * 3.1)
				context.restore()
				context.globalCompositeOperation = 'source-over'

				pieces.forEach((piece, index) => {
					const { canvas, width: spriteWidth, height: spriteHeight } = sprites[index]
					const arrival = EasingUtils.easeOut(clamp((age / ASSEMBLE_SECONDS - piece.delay) / (1 - LONGEST_DELAY)))
					if (arrival <= 0) return
					const away = 1 - arrival
					const breath = Math.sin(seconds * 0.6 + piece.phase)
					const { motion } = piece
					if (movePiece(motion, deltaSeconds) && animated) emit?.('dock', { weight: piece.kind === 'shard' ? 0.25 : piece.kind === 'numeral' ? 0.6 : 1, pan: panAt(centerX + piece.x * radius, width) })
					const [offsetX, offsetY, turn] = animated ? [motion.offsetX, motion.offsetY, motion.turn] : [0, 0, 0]
					const swing = seconds * piece.orbit
					const [cosine, sine] = [Math.cos(swing), Math.sin(swing)]
					const [turnedX, turnedY] = [piece.x * cosine - piece.y * sine, piece.x * sine + piece.y * cosine]
					const drift = 1 + piece.missing * (0.8 + 0.3 * breath)
					const curl = piece.fromAngle + away * 1.8
					const x = turnedX * drift + Math.cos(curl) * piece.fromDistance * away + offsetX - leanX * 0.16 * piece.depth
					const y = turnedY * drift + Math.sin(curl) * piece.fromDistance * away + offsetY - leanY * 0.16 * piece.depth + breath * 0.012 * piece.depth
					const gearTurn = piece.gear === undefined ? 0 : seconds * GEARS[piece.gear].turn
					context.save()
					context.globalAlpha = clamp(arrival * 1.6)
					context.translate(centerX + x * radius, centerY + y * radius)
					context.rotate(piece.angle + swing + gearTurn + turn + piece.spin * away + piece.missing * (0.9 + breath * 0.35) * Math.sign(piece.spin))
					context.drawImage(canvas, -spriteWidth / 2, -spriteHeight / 2)
					context.restore()
				})

				const now = new Date()
				const wholeSecond = now.getSeconds()
				const second = wholeSecond - 1 + EasingUtils.easeOut(clamp(now.getMilliseconds() / 1000 / HAND_STEP_SECONDS))
				const minute = now.getMinutes() + (wholeSecond + now.getMilliseconds() / 1000) / 60
				const hour = (now.getHours() % 12) + minute / 60
				const strength = smoothstep(0.72, 1.15, age / ASSEMBLE_SECONDS)
				if (animated && strength > 0 && wholeSecond !== lastTick) emit?.('tick', { even: wholeSecond % 2 === 0, strength })
				lastTick = wholeSecond
				const tremble = Math.sin(seconds * 71) * shake ** 2 * 0.09
				context.save()
				context.translate(centerX - leanX * 0.17 * radius, centerY - leanY * 0.17 * radius)
				context.globalCompositeOperation = look.mode === 'dark' ? 'lighter' : 'source-over'
				if (strength > 0) {
					drawHand(context, look, (hour / 12) * TURN - Math.PI / 2 + tremble, radius * 0.52 * strength, radius * 0.03, strength * 0.95)
					drawHand(context, look, (minute / 60) * TURN - Math.PI / 2 + tremble, radius * 0.84 * strength, radius * 0.021, strength * 0.9)
					drawHand(context, look, (second / 60) * TURN - Math.PI / 2 + tremble, radius * 0.92 * strength, radius * 0.006, strength * 0.75)
				}
				const hubSide = radius * (0.36 + beat * 0.06) * (0.4 + strength * 0.6)
				context.globalAlpha = 0.95
				context.drawImage(hub, -hubSide / 2, -hubSide / 2, hubSide, hubSide)
				context.restore()

				context.globalCompositeOperation = look.mode === 'dark' ? 'lighter' : 'source-over'
				for (const mote of embers) {
					mote.y -= mote.speed * deltaSeconds
					mote.x += Math.sin(seconds * 0.7 + mote.phase) * 9 * deltaSeconds
					if (mote.y < -20) {
						mote.y = height + 20
						mote.x = random.range(0, width)
					}
					context.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(seconds * 1.3 + mote.phase))
					context.drawImage(ember, mote.x - leanX * 40 * mote.depth, mote.y - leanY * 40 * mote.depth, mote.size, mote.size)
				}
				for (let index = sparks.length - 1; index >= 0; index--) {
					const spark = sparks[index]
					spark.life -= deltaSeconds
					if (spark.life <= 0) {
						sparks.splice(index, 1)
						continue
					}
					const homeward = clamp(0.75 - spark.life) * 4
					spark.speedX += ((centerX - spark.x) * homeward - spark.speedX * 1.6) * deltaSeconds
					spark.speedY += ((centerY - spark.y) * homeward - spark.speedY * 1.6) * deltaSeconds
					spark.x += spark.speedX * deltaSeconds
					spark.y += spark.speedY * deltaSeconds
					const side = 9 * clamp(spark.life * 1.6)
					context.globalAlpha = clamp(spark.life * 1.8)
					context.drawImage(ember, spark.x - side / 2, spark.y - side / 2, side, side)
				}
				for (let index = waves.length - 1; index >= 0; index--) {
					const wave = waves[index]
					wave.age += deltaSeconds
					const progress = wave.age / WAVE_SECONDS
					if (progress >= 1) {
						waves.splice(index, 1)
						continue
					}
					context.globalAlpha = (1 - progress) ** 2
					context.strokeStyle = palette.beam
					for (const [reach, thickness] of [[2.2, 0.05], [1.7, 0.018]]) {
						context.lineWidth = radius * thickness * (1 - progress)
						context.beginPath()
						context.arc(wave.x, wave.y, radius * reach * EasingUtils.easeOut(progress), 0, TURN)
						context.stroke()
					}
				}
				context.globalAlpha = 1
				context.globalCompositeOperation = 'source-over'
			},
			pointerDown: (point) => {
				const wave = { x: point.x, y: point.y, age: 0 }
				waves.push(wave)
				strike(wave)
				collapsedAt = latest
			},
		}
	},
}
