import { Random } from '@lotexiu/typescript'
import type { TCanvasProgram } from '@lotexiu/dom'
import { isLightMode } from './mode'

const STAR_COUNT = 260
const SHOOTING_PERIOD = 7
const SHOOTING_DURATION = 1.1
const TURN = Math.PI * 2
const PALETTES = {
	dark: { sky: '#03030c', glow: 'rgba(90, 70, 190, 0.28)', starSaturation: 80, starLightness: 85, starAlpha: 1, trail: '255, 255, 255' },
	light: { sky: '#e4e8fb', glow: 'rgba(150, 130, 255, 0.3)', starSaturation: 60, starLightness: 42, starAlpha: 0.7, trail: '70, 60, 170' },
}

export const space: TCanvasProgram = {
	scale: 0.75,
	framesPerSecond: 30,
	create: () => {
		const random = new Random(77)
		const stars = Array.from({ length: STAR_COUNT }, () => ({ angle: random.uniform() * TURN, distance: Math.sqrt(random.uniform()), size: 0.4 + random.uniform() * 1.6, phase: random.uniform() * TURN, hue: random.int(190, 280) }))
		return {
			frame: ({ context, width, height, seconds, settings }) => {
				const palette = isLightMode(settings) ? PALETTES.light : PALETTES.dark
				context.fillStyle = palette.sky
				context.fillRect(0, 0, width, height)
				const glow = context.createRadialGradient(width * 0.6, height * 0.4, 0, width * 0.6, height * 0.4, Math.max(width, height) * 0.6)
				glow.addColorStop(0, palette.glow)
				glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
				context.fillStyle = glow
				context.fillRect(0, 0, width, height)
				const reach = Math.hypot(width, height) / 2
				stars.forEach((star) => {
					const angle = star.angle + seconds * 0.01 * (1.4 - star.distance)
					const x = width / 2 + Math.cos(angle) * star.distance * reach
					const y = height / 2 + Math.sin(angle) * star.distance * reach
					const twinkle = 0.55 + 0.45 * Math.sin(seconds * 1.6 + star.phase)
					context.fillStyle = `hsla(${star.hue}, ${palette.starSaturation}%, ${palette.starLightness}%, ${twinkle * palette.starAlpha})`
					context.beginPath()
					context.arc(x, y, star.size, 0, TURN)
					context.fill()
				})
				const progress = (seconds % SHOOTING_PERIOD) / SHOOTING_DURATION
				if (progress < 1) {
					const headX = width * (0.2 + progress * 0.5)
					const headY = height * (0.1 + progress * 0.3)
					const tail = context.createLinearGradient(headX, headY, headX - 120, headY - 48)
					tail.addColorStop(0, `rgba(${palette.trail}, 0.9)`)
					tail.addColorStop(1, `rgba(${palette.trail}, 0)`)
					context.strokeStyle = tail
					context.lineWidth = 2
					context.beginPath()
					context.moveTo(headX, headY)
					context.lineTo(headX - 120, headY - 48)
					context.stroke()
				}
			},
		}
	},
}
