import { ValueNoise } from '@lotexiu/typescript'
import type { TCanvasProgram } from '@lotexiu/dom'
import { byLook } from './surface'

const BLOB_SPEED = 0.05
const BLOB_COLORS = ['124, 92, 255', '0, 198, 255', '255, 92, 168', '64, 255, 180'] as const
const PALETTES = {
	dark: { blobs: BLOB_COLORS, sky: 'rgb(8, 10, 24)', blend: 'screen', blobAlpha: 0.6 },
	light: { blobs: BLOB_COLORS, sky: 'rgb(242, 244, 252)', blend: 'multiply', blobAlpha: 0.35 },
} as const
const ANCHORS = { dark: '#4f8dff', light: '#4f8dff' } as const

export const aurora: TCanvasProgram = {
	scale: 0.25,
	create: () => {
		const noise = new ValueNoise(7)
		const paletteOf = byLook(PALETTES, ANCHORS, ({ palette }) => palette)
		return {
			frame: ({ context, width, height, seconds, settings }) => {
				const palette = paletteOf(settings)
				context.fillStyle = palette.sky
				context.fillRect(0, 0, width, height)
				context.globalCompositeOperation = palette.blend
				palette.blobs.forEach((color, index) => {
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
