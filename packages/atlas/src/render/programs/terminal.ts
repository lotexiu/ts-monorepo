import { Random } from '@lotexiu/typescript'
import type { TCanvasProgram } from '@lotexiu/dom'
import { byLook, clamp, painted } from './surface'
import type { TLook } from './surface'

const GLYPHS = 'ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789ABCDEF<>/\\{}[]=+*'
const CELL = 16
const SHEET_SCALE = 2
const SHADES = 12
const SPEED = { SLOWEST: 11, FASTEST: 26 } as const
const TRAIL = { SHORTEST: 14, LONGEST: 34 } as const
const CHANGES_PER_SECOND = 5
const PALETTES = {
	dark: { back: '#010903', head: '#d9ffe0', trail: '#27d65a', glow: 'rgba(80, 255, 130, 0.5)' },
	light: { back: '#eaf5ec', head: '#03401a', trail: '#13893c', glow: 'rgba(20, 140, 60, 0.18)' },
}
const ANCHORS = { dark: '#27d65a', light: '#13893c' } as const

type TSceneLook = TLook<typeof PALETTES>

type TDrop = { head: number; speed: number; trail: number }

const glyphSheet = (look: TSceneLook) => {
	const palette = look.palette
	return painted(GLYPHS.length * CELL * SHEET_SCALE, (SHADES + 1) * CELL * SHEET_SCALE, (context) => {
		context.scale(SHEET_SCALE, SHEET_SCALE)
		context.font = `${CELL - 1}px monospace`
		context.textBaseline = 'middle'
		context.textAlign = 'center'
		for (let shade = 0; shade <= SHADES; shade++) {
			const isHead = shade === SHADES
			context.globalAlpha = isHead ? 1 : ((shade + 1) / SHADES) ** 1.5 * 0.9
			context.fillStyle = isHead ? palette.head : palette.trail
			context.shadowColor = palette.glow
			context.shadowBlur = isHead ? CELL : 0
			for (let index = 0; index < GLYPHS.length; index++) context.fillText(GLYPHS[index], (index + 0.5) * CELL, (shade + 0.5) * CELL)
		}
	})
}

export const terminal: TCanvasProgram = {
	create: ({ width, height }) => {
		const random = new Random(21)
		const columns = Math.ceil(width / CELL)
		const rows = Math.ceil(height / CELL) + 1
		const glyphs = Uint8Array.from({ length: columns * rows }, () => random.int(0, GLYPHS.length - 1))
		const renew = (drop: TDrop, head: number): TDrop => Object.assign(drop, { head, speed: random.range(SPEED.SLOWEST, SPEED.FASTEST), trail: random.range(TRAIL.SHORTEST, TRAIL.LONGEST) })
		const drops = Array.from({ length: columns }, () => renew({ head: 0, speed: 0, trail: 0 }, random.range(-rows, rows)))
		const sheet = byLook(PALETTES, ANCHORS, (look) => ({ glyphs: glyphSheet(look), back: look.palette.back }))
		const side = CELL * SHEET_SCALE
		let owedChanges = 0
		return {
			frame: ({ context, deltaSeconds, settings }) => {
				const scene = sheet(settings)
				context.fillStyle = scene.back
				context.fillRect(0, 0, width, height)
				owedChanges += columns * CHANGES_PER_SECOND * deltaSeconds
				for (; owedChanges >= 1; owedChanges--) glyphs[random.int(0, glyphs.length - 1)] = random.int(0, GLYPHS.length - 1)
				drops.forEach((drop, column) => {
					drop.head += drop.speed * deltaSeconds
					if (drop.head - drop.trail > rows) renew(drop, random.range(-rows * 0.5, 0))
					const lead = Math.floor(drop.head)
					for (let row = Math.max(0, Math.ceil(drop.head - drop.trail)); row <= Math.min(rows - 1, lead); row++) {
						const shade = row === lead ? SHADES : Math.floor(clamp(1 - (drop.head - row) / drop.trail, 0, 0.999) * SHADES)
						context.drawImage(scene.glyphs, glyphs[row * columns + column] * side, shade * side, side, side, column * CELL, row * CELL, CELL, CELL)
					}
				})
			},
		}
	},
}
