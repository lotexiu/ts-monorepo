import { ValueNoise } from '@lotexiu/typescript'
import type { TCanvasProgram } from '@lotexiu/dom'
import { isLightMode } from './mode'

const BLOB_COLORS = ['124, 92, 255', '0, 198, 255', '255, 92, 168', '64, 255, 180']
const BLOB_SPEED = 0.05
const PALETTES = {
	dark: { sky: 'rgb(8, 10, 24)', blend: 'screen', blobAlpha: 0.6 },
	light: { sky: 'rgb(242, 244, 252)', blend: 'multiply', blobAlpha: 0.35 },
} as const

export const aurora: TCanvasProgram = {
	scale: 0.25,
	framesPerSecond: 30,
	create: () => {
		const noise = new ValueNoise(7)
		return {
			frame: ({ context, width, height, seconds, settings }) => {
				const palette = isLightMode(settings) ? PALETTES.light : PALETTES.dark
				context.fillStyle = palette.sky
				context.fillRect(0, 0, width, height)
				context.globalCompositeOperation = palette.blend
				BLOB_COLORS.forEach((color, index) => {
					const x = noise.at(index * 10 + seconds * BLOB_SPEED, 0.5) * width
					const y = noise.at(0.5, index * 10 + seconds * BLOB_SPEED + 100) * height
					const radius = Math.max(width, height) * (0.32 + noise.at(index, seconds * 0.03) * 0.2)
					const gradient = context.createRadialGradient(x, y, 0, x, y, radius)
					gradient.addColorStop(0, `rgba(${color}, ${palette.blobAlpha})`)
					gradient.addColorStop(1, `rgba(${color}, 0)`)
					context.fillStyle = gradient
					context.fillRect(0, 0, width, height)
				})
				context.globalCompositeOperation = 'source-over'
			},
		}
	},
}
