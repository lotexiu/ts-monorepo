import { EasingUtils, Random, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TCanvasContext, TCanvasProgram } from '@lotexiu/dom'
import { CONSTELLATIONS } from './constellations'
import type { TConstellation } from './constellations'
import { byLook, clamp, glowSprite, mix, painted, panAt, shaded, smoothstep, withAlpha } from './surface'
import type { TLook, TSurface } from './surface'

const TURN = Math.PI * 2
const DUST_COUNT = 900
const BRIGHT_COUNT = 110
const SKY_TURNS_PER_SECOND = 1 / 1500
const NEBULA_SIZE = { width: 240, height: 150 }
const SPRITE_SIZE = 64
const FIGURE_SECONDS = 26
const FIGURE_SLOTS = [
	{ delay: 0, places: [{ x: 0.72, y: 0.3 }, { x: 0.78, y: 0.48 }, { x: 0.66, y: 0.36 }] },
	{ delay: FIGURE_SECONDS / 2, places: [{ x: 0.26, y: 0.3 }, { x: 0.32, y: 0.62 }, { x: 0.22, y: 0.46 }] },
]
const FIGURE_STAGES = { starsIn: 2.2, linesStart: 1.4, linesEnd: 8.5, nameIn: 8, fadeStart: 21, fadeEnd: 25 }
const STILL_MOMENT = 11
const METEOR_GAP = { minimum: 2.6, maximum: 7 }
const SHOWER_EVERY_SECONDS = 50
const SHOWER_METEORS = 9
const POINTER_REACH = 0.2
const POINTER_LINKS = 9
const POINTER_FOLLOW_SECONDS = 0.4
const PARALLAX = 0.022

type TStar = { readonly angle: number; readonly distance: number; readonly size: number; readonly phase: number; readonly speed: number; readonly tint: number; readonly depth: number }
type TMeteor = { readonly origin: TPoint; readonly direction: TPoint; readonly length: number; readonly travel: number; readonly duration: number; readonly width: number; age: number }

const PALETTES = {
	dark: {
		skyTop: '#02030d', skyMiddle: '#070a24', skyBottom: '#160f35',
		nebula: [[70, 60, 190], [190, 60, 150], [30, 130, 170]], nebulaAlpha: 0.62, band: [150, 160, 230],
		dust: ['rgba(200, 212, 255, 0.35)', 'rgba(210, 222, 255, 0.55)', 'rgba(255, 244, 226, 0.75)'],
		tints: [['rgba(150, 185, 255, 0.85)', '#ffffff'], ['rgba(255, 236, 205, 0.85)', '#ffffff'], ['rgba(255, 176, 140, 0.8)', '#fff4ea']],
		line: '170, 196, 255', name: 'rgba(214, 224, 255, 0.72)', meteor: '255, 255, 255', chart: 'rgba(150, 170, 255, 0.07)',
		planet: ['#1a1440', '#0a0820'], atmosphere: '150, 140, 255', additive: true,
	},
	light: {
		skyTop: '#dfe5fb', skyMiddle: '#ecebfb', skyBottom: '#fbeef1',
		nebula: [[150, 160, 245], [245, 170, 205], [150, 210, 235]], nebulaAlpha: 0.55, band: [130, 140, 215],
		dust: ['rgba(60, 60, 140, 0.25)', 'rgba(60, 60, 140, 0.4)', 'rgba(120, 70, 130, 0.5)'],
		tints: [['rgba(70, 84, 190, 0.55)', '#2c3590'], ['rgba(150, 96, 60, 0.5)', '#7a4a1c'], ['rgba(190, 70, 90, 0.5)', '#962c48']],
		line: '66, 76, 170', name: 'rgba(48, 54, 130, 0.75)', meteor: '74, 70, 180', chart: 'rgba(60, 70, 160, 0.13)',
		planet: ['#cfd0f2', '#f4e3ee'], atmosphere: '255, 255, 255', additive: false,
	},
} as const
const ANCHORS = { dark: '#463cbe', light: '#8290d7' } as const

type TSceneLook = TLook<typeof PALETTES>

function paintNebula(look: TSceneLook): TSurface['canvas'] {
	const palette = look.palette
	const noise = new ValueNoise(41)
	return shaded(NEBULA_SIZE.width, NEBULA_SIZE.height, (horizontal, vertical) => {
		const warpHorizontal = noise.fractal(horizontal * 3, vertical * 3, { octaves: 3 }) - 0.5
		const warpVertical = noise.fractal(horizontal * 3 + 40, vertical * 3 + 40, { octaves: 3 }) - 0.5
		const cloud = noise.fractal(horizontal * 4 + warpHorizontal * 2.4, vertical * 3 + warpVertical * 2.4, { octaves: 5 })
		const hue = noise.fractal(horizontal * 2 + 80, vertical * 2 + 80, { octaves: 2 })
		const across = Math.abs(vertical - (0.82 - horizontal * 0.62) + warpVertical * 0.22)
		const band = Math.exp(-(across * across) / 0.022)
		const lane = smoothstep(0.42, 0.62, noise.fractal(horizontal * 9 + 7, vertical * 9 + 7, { octaves: 4 }))
		const strength = clamp(smoothstep(0.42, 0.82, cloud) * 0.85 + band * (0.2 + 0.55 * cloud) * (1 - lane * 0.7))
		const first = palette.nebula[hue < 0.5 ? 0 : 1]
		const second = palette.nebula[hue < 0.5 ? 1 : 2]
		const blend = hue < 0.5 ? hue * 2 : hue * 2 - 1
		const milky = band * 0.6
		const channel = (index: 0 | 1 | 2) => mix(mix(first[index], second[index], blend), palette.band[index], milky)
		return [channel(0), channel(1), channel(2), strength * palette.nebulaAlpha * 255]
	})
}

function paintPlanet(context: TCanvasContext, look: TSceneLook, width: number, height: number): void {
	const palette = look.palette
	const radius = Math.max(width, height) * 0.72
	const centerX = width * 0.8
	const centerY = height * 0.875 + radius
	const halo = context.createRadialGradient(centerX, centerY, radius * 0.97, centerX, centerY, radius * 1.14)
	halo.addColorStop(0, `rgba(${palette.atmosphere}, 0.6)`)
	halo.addColorStop(0.25, `rgba(${palette.atmosphere}, 0.2)`)
	halo.addColorStop(1, `rgba(${palette.atmosphere}, 0)`)
	context.fillStyle = halo
	context.fillRect(0, 0, width, height)
	const body = context.createLinearGradient(0, centerY - radius, 0, height)
	body.addColorStop(0, palette.planet[0])
	body.addColorStop(1, palette.planet[1])
	context.fillStyle = body
	context.beginPath()
	context.arc(centerX, centerY, radius, 0, TURN)
	context.fill()
	const rim = context.createLinearGradient(width * 0.25, 0, width, 0)
	rim.addColorStop(0, `rgba(${palette.atmosphere}, 0)`)
	rim.addColorStop(0.55, `rgba(${palette.atmosphere}, 0.95)`)
	rim.addColorStop(1, `rgba(${palette.atmosphere}, 0.25)`)
	context.strokeStyle = rim
	context.lineWidth = Math.max(1, height * 0.0022)
	context.stroke()
}

function paintSpikes(tint: readonly [string, string]): TSurface['canvas'] {
	const size = SPRITE_SIZE * 2
	const middle = size / 2
	return painted(size, size, (context) => {
		context.drawImage(glowSprite(size, tint[0], tint[1], 0.07), 0, 0)
		for (const vertical of [false, true]) {
			const beam = context.createLinearGradient(vertical ? middle : 0, vertical ? 0 : middle, vertical ? middle : size, vertical ? size : middle)
			beam.addColorStop(0, withAlpha(tint[0], 0))
			beam.addColorStop(0.5, tint[1])
			beam.addColorStop(1, withAlpha(tint[0], 0))
			context.fillStyle = beam
			if (vertical) context.fillRect(middle - 0.8, 0, 1.6, size)
			else context.fillRect(0, middle - 0.8, size, 1.6)
		}
	})
}

function figureTimeline(age: number): { readonly stars: number; readonly lines: number; readonly name: number; readonly fade: number } {
	return {
		stars: smoothstep(0, FIGURE_STAGES.starsIn, age),
		lines: clamp((age - FIGURE_STAGES.linesStart) / (FIGURE_STAGES.linesEnd - FIGURE_STAGES.linesStart)),
		name: smoothstep(FIGURE_STAGES.nameIn, FIGURE_STAGES.nameIn + 1.6, age),
		fade: 1 - smoothstep(FIGURE_STAGES.fadeStart, FIGURE_STAGES.fadeEnd, age),
	}
}

export const space: TCanvasProgram = {
	scale: 1,
	create: ({ width, height }, emit) => {
		const random = new Random(77)
		const unit = Math.min(width, height)
		const reach = Math.hypot(width, height) * 0.62
		const starOf = (size: number, depth: number): TStar => ({ angle: random.uniform() * TURN, distance: Math.sqrt(random.uniform()) * reach, size, phase: random.uniform() * TURN, speed: 0.6 + random.uniform() * 2.2, tint: random.chance(0.6) ? 0 : random.chance(0.65) ? 1 : 2, depth })
		const dust = Array.from({ length: DUST_COUNT }, () => starOf(random.chance(0.8) ? 1 : 1.6, 0.25))
		const bright = Array.from({ length: BRIGHT_COUNT }, () => starOf(5 + random.uniform() ** 3 * 20, 0.4 + random.uniform() * 0.6))
		const positions = bright.map(() => ({ x: 0, y: 0 }))
		const meteors: TMeteor[] = []
		const view = { x: 0, y: 0 }
		let nextMeteor = 1.5
		let nextShower = SHOWER_EVERY_SECONDS
		let pointerStrength = 0
		let lastPointer: TPoint | undefined

		const scene = byLook(PALETTES, ANCHORS, (look) => ({
			palette: look.palette,
			sky: painted(width, height, (context) => {
				const gradient = context.createLinearGradient(0, 0, width * 0.2, height)
				gradient.addColorStop(0, look.palette.skyTop)
				gradient.addColorStop(0.55, look.palette.skyMiddle)
				gradient.addColorStop(1, look.palette.skyBottom)
				context.fillStyle = gradient
				context.fillRect(0, 0, width, height)
				context.imageSmoothingEnabled = true
				context.imageSmoothingQuality = 'high'
				context.drawImage(paintNebula(look), 0, 0, width, height)
			}),
			planet: painted(width, height, (context) => paintPlanet(context, look, width, height)),
			glows: look.palette.tints.map(([color, core]) => glowSprite(SPRITE_SIZE, color, core)),
			spikes: look.palette.tints.map((tint) => paintSpikes(tint)),
		}))
		type TScene = ReturnType<typeof scene>

		const launch = (origin: TPoint, angle: number, power = 1) => {
			meteors.push({ origin, direction: { x: Math.cos(angle), y: Math.sin(angle) }, length: unit * (0.14 + random.uniform() * 0.2) * power, travel: unit * (0.45 + random.uniform() * 0.5) * power, duration: 0.7 + random.uniform() * 0.7, width: 1.2 + random.uniform() * 1.4, age: 0 })
		}

		const scheduleMeteors = (seconds: number) => {
			if (seconds >= nextMeteor) {
				launch({ x: width * random.uniform(), y: height * random.uniform() * 0.45 }, Math.PI * (random.chance() ? 0.14 + random.uniform() * 0.16 : 0.7 + random.uniform() * 0.16))
				nextMeteor = seconds + mix(METEOR_GAP.minimum, METEOR_GAP.maximum, random.uniform())
			}
			if (seconds >= nextShower) {
				const radiant = { x: width * (0.2 + random.uniform() * 0.6), y: -height * 0.05 }
				for (let index = 0; index < SHOWER_METEORS; index++) {
					launch({ x: radiant.x + (random.uniform() - 0.5) * width * 0.5, y: radiant.y + random.uniform() * height * 0.3 }, Math.PI * (0.5 + (random.uniform() - 0.5) * 0.5))
					meteors[meteors.length - 1].age = -random.uniform() * 3
				}
				nextShower = seconds + SHOWER_EVERY_SECONDS
			}
		}

		const drawChart = (context: TCanvasContext, turn: number, palette: TScene['palette']) => {
			context.save()
			context.translate(width / 2 + view.x * 0.2, height / 2 + view.y * 0.2)
			context.rotate(turn)
			context.strokeStyle = palette.chart
			context.lineWidth = 1
			context.beginPath()
			for (let ring = 1; ring <= 4; ring++) {
				context.moveTo((reach * ring) / 4, 0)
				context.arc(0, 0, (reach * ring) / 4, 0, TURN)
			}
			for (let ray = 0; ray < 12; ray++) {
				const angle = (ray / 12) * TURN
				context.moveTo(Math.cos(angle) * reach * 0.08, Math.sin(angle) * reach * 0.08)
				context.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach)
			}
			context.stroke()
			context.restore()
		}

		const drawDust = (context: TCanvasContext, turn: number, palette: TScene['palette']) => {
			const cosine = Math.cos(turn)
			const sine = Math.sin(turn)
			palette.dust.forEach((color, tint) => {
				context.fillStyle = color
				for (const grain of dust) {
					if (grain.tint !== tint) continue
					const baseX = Math.cos(grain.angle) * grain.distance
					const baseY = Math.sin(grain.angle) * grain.distance
					context.fillRect(width / 2 + baseX * cosine - baseY * sine + view.x * grain.depth, height / 2 + baseX * sine + baseY * cosine + view.y * grain.depth, grain.size, grain.size)
				}
			})
		}

		const drawBright = (context: TCanvasContext, turn: number, seconds: number, current: TScene) => {
			bright.forEach((item, index) => {
				const position = positions[index]
				position.x = width / 2 + Math.cos(item.angle + turn) * item.distance + view.x * item.depth
				position.y = height / 2 + Math.sin(item.angle + turn) * item.distance + view.y * item.depth
				const twinkle = 0.62 + 0.26 * Math.sin(seconds * item.speed + item.phase) + 0.12 * Math.sin(seconds * item.speed * 2.7 + item.phase * 3)
				const spiked = item.size > 15
				const side = item.size * (spiked ? 2.6 : 1) * (0.86 + twinkle * 0.2)
				context.globalAlpha = twinkle
				context.drawImage(spiked ? current.spikes[item.tint] : current.glows[item.tint], position.x - side / 2, position.y - side / 2, side, side)
			})
			context.globalAlpha = 1
		}

		const drawPointerLinks = (context: TCanvasContext, palette: TScene['palette']) => {
			if (lastPointer === undefined || pointerStrength < 0.02) return
			const { x: pointerX, y: pointerY } = lastPointer
			const limit = unit * POINTER_REACH
			const near = positions
				.map((position) => ({ position, distance: Math.hypot(position.x - pointerX, position.y - pointerY) }))
				.filter((entry) => entry.distance < limit)
				.sort((left, right) => left.distance - right.distance)
				.slice(0, POINTER_LINKS)
				.map((entry) => ({ ...entry, angle: Math.atan2(entry.position.y - pointerY, entry.position.x - pointerX) }))
				.sort((left, right) => left.angle - right.angle)
			context.lineWidth = 1
			near.forEach((entry, index) => {
				const strength = pointerStrength * (1 - entry.distance / limit)
				context.strokeStyle = `rgba(${palette.line}, ${strength * 0.75})`
				context.beginPath()
				context.moveTo(pointerX, pointerY)
				context.lineTo(entry.position.x, entry.position.y)
				const following = near[(index + 1) % near.length]
				if (near.length > 2) context.lineTo(following.position.x, following.position.y)
				context.stroke()
			})
		}

		const drawFigure = (context: TCanvasContext, figure: TConstellation, center: TPoint, tilt: number, age: number, seconds: number, current: TScene) => {
			const { stars, lines, name, fade } = figureTimeline(age)
			if (fade <= 0) return
			const side = unit * 0.36
			const cosine = Math.cos(tilt)
			const sine = Math.sin(tilt)
			const places = figure.stars.map((item) => {
				const offsetX = (item.x - 0.5) * side
				const offsetY = (item.y - 0.5) * side
				return { x: center.x + offsetX * cosine - offsetY * sine + view.x, y: center.y + offsetX * sine + offsetY * cosine + view.y }
			})
			const drawn = lines * figure.links.length
			context.lineCap = 'round'
			context.lineWidth = Math.max(1, unit * 0.0016)
			figure.links.forEach(([from, to], index) => {
				const progress = EasingUtils.easeInOut(clamp(drawn - index))
				if (progress === 0) return
				const start = places[from]
				const end = places[to]
				const distance = Math.hypot(end.x - start.x, end.y - start.y)
				const gap = Math.min(unit * 0.014, distance * 0.2) / distance
				const reachRatio = mix(gap, 1 - gap, progress)
				const headX = mix(start.x, end.x, reachRatio)
				const headY = mix(start.y, end.y, reachRatio)
				context.strokeStyle = `rgba(${current.palette.line}, ${0.62 * fade})`
				context.beginPath()
				context.moveTo(mix(start.x, end.x, gap), mix(start.y, end.y, gap))
				context.lineTo(headX, headY)
				context.stroke()
				if (progress < 1) {
					context.globalAlpha = fade
					context.drawImage(current.glows[0], headX - 13, headY - 13, 26, 26)
					context.globalAlpha = 1
				}
			})
			figure.stars.forEach((item, index) => {
				const pulse = 0.88 + 0.12 * Math.sin(seconds * 1.7 + index * 1.9)
				const spriteSide = unit * (0.034 + item.brightness * 0.05) * pulse * stars
				context.globalAlpha = fade * stars
				context.drawImage(current.spikes[index % 3 === 2 ? 1 : 0], places[index].x - spriteSide / 2, places[index].y - spriteSide / 2, spriteSide, spriteSide)
			})
			if (name > 0) {
				const bottom = Math.max(...places.map((place) => place.y))
				context.globalAlpha = fade * name
				context.fillStyle = current.palette.name
				context.font = `500 ${Math.round(unit * 0.0155)}px 'Exo 2', 'Segoe UI', system-ui, sans-serif`
				context.textAlign = 'center'
				context.fillText([...figure.name.toUpperCase()].join('\u200A\u2009'), center.x + view.x, bottom + unit * 0.05)
			}
			context.globalAlpha = 1
		}

		const drawMeteors = (context: TCanvasContext, deltaSeconds: number, current: TScene) => {
			for (let index = meteors.length - 1; index >= 0; index--) {
				const meteor = meteors[index]
				const isNew = meteor.age <= 0
				meteor.age += deltaSeconds
				if (meteor.age < 0) continue
				if (isNew && meteor.age > 0) emit?.('meteor', { pan: panAt(meteor.origin.x, width), strength: clamp(meteor.travel / unit) })
				const progress = meteor.age / meteor.duration
				if (progress >= 1.35) {
					meteors.splice(index, 1)
					continue
				}
				const headReach = EasingUtils.easeOut(clamp(progress)) * meteor.travel
				const tailReach = Math.max(0, headReach - meteor.length * Math.sin(clamp(progress) * Math.PI) - 4)
				const strength = progress < 1 ? smoothstep(0, 0.15, progress) : 1 - (progress - 1) / 0.35
				const headX = meteor.origin.x + meteor.direction.x * headReach
				const headY = meteor.origin.y + meteor.direction.y * headReach
				const tailX = meteor.origin.x + meteor.direction.x * tailReach
				const tailY = meteor.origin.y + meteor.direction.y * tailReach
				const gradient = context.createLinearGradient(headX, headY, tailX, tailY)
				gradient.addColorStop(0, `rgba(${current.palette.meteor}, ${0.95 * strength})`)
				gradient.addColorStop(0.35, `rgba(${current.palette.line}, ${0.4 * strength})`)
				gradient.addColorStop(1, `rgba(${current.palette.line}, 0)`)
				context.strokeStyle = gradient
				context.lineCap = 'round'
				context.lineWidth = meteor.width
				context.beginPath()
				context.moveTo(headX, headY)
				context.lineTo(tailX, tailY)
				context.stroke()
				context.globalAlpha = strength
				context.drawImage(current.glows[0], headX - 11, headY - 11, 22, 22)
				context.globalAlpha = 1
			}
		}

		return {
			pointerMove: (point) => {
				lastPointer = point
			},
			pointerDown: (point) => launch(point, Math.PI * (random.chance() ? 0.2 : 0.8) + (random.uniform() - 0.5) * 0.4, 0.9),
			frame: ({ context, seconds, deltaSeconds, pointer, settings, animated }) => {
				const current = scene(settings)
				const moment = animated ? seconds : STILL_MOMENT
				const turn = moment * SKY_TURNS_PER_SECOND * TURN
				const follow = Math.min(1, deltaSeconds / POINTER_FOLLOW_SECONDS)
				if (pointer !== undefined) lastPointer = pointer
				view.x += ((pointer === undefined ? 0 : (0.5 - pointer.x / width) * width * PARALLAX) - view.x) * follow
				view.y += ((pointer === undefined ? 0 : (0.5 - pointer.y / height) * height * PARALLAX) - view.y) * follow
				pointerStrength += ((pointer === undefined || !animated ? 0 : 1) - pointerStrength) * follow
				if (animated) scheduleMeteors(seconds)
				context.globalCompositeOperation = 'source-over'
				context.drawImage(current.sky, 0, 0, width, height)
				drawChart(context, turn, current.palette)
				if (current.palette.additive) context.globalCompositeOperation = 'lighter'
				drawDust(context, turn, current.palette)
				drawBright(context, turn, moment, current)
				drawPointerLinks(context, current.palette)
				FIGURE_SLOTS.forEach((slot, index) => {
					const shifted = moment + slot.delay
					const cycle = Math.floor(shifted / FIGURE_SECONDS)
					const place = slot.places[cycle % slot.places.length]
					const figure = CONSTELLATIONS[(cycle * FIGURE_SLOTS.length + index) % CONSTELLATIONS.length]
					drawFigure(context, figure, { x: place.x * width, y: place.y * height }, Math.sin(cycle * 2.3 + index) * 0.16, shifted % FIGURE_SECONDS, moment, current)
				})
				if (animated) drawMeteors(context, deltaSeconds, current)
				context.globalCompositeOperation = 'source-over'
				context.drawImage(current.planet, view.x * 0.6 - width * PARALLAX, view.y * 0.6 - height * PARALLAX * 0.2, width * (1 + PARALLAX * 2), height * (1 + PARALLAX * 2))
			},
		}
	},
}
