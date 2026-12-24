import type { TCanvasProgram } from '@lotexiu/dom'
import { byLook } from './surface'

const ORBS = [
	{ color: '255, 79, 139', size: 0.46, x: 0.12, y: 0.1, shiftX: 80, shiftY: 80, period: 28, alpha: 0.8 },
	{ color: '58, 160, 255', size: 0.4, x: 0.9, y: 0.22, shiftX: -120, shiftY: 60, period: 34, alpha: 0.8 },
	{ color: '124, 255, 155', size: 0.34, x: 0.5, y: 0.95, shiftX: 140, shiftY: -100, period: 31, alpha: 0.6 },
	{ color: '255, 179, 71', size: 0.26, x: 0.1, y: 0.88, shiftX: -60, shiftY: -60, period: 25, alpha: 0.55 },
	{ color: '182, 108, 255', size: 0.22, x: 0.78, y: 0.78, shiftX: 100, shiftY: 100, period: 22, alpha: 0.65 },
]
const STREAKS = [
	{ x: 0.2, y: 0.3, angle: -0.5, length: 0.55, period: 19, alpha: 0.09 },
	{ x: 0.7, y: 0.65, angle: -0.35, length: 0.7, period: 23, alpha: 0.08 },
	{ x: 0.45, y: 0.1, angle: -0.6, length: 0.45, period: 27, alpha: 0.07 },
]
const TURN = Math.PI * 2
const PALETTES = { dark: ORBS.map((orb) => orb.color), light: ORBS.map((orb) => orb.color) }
const ANCHORS = { dark: '#0a84ff', light: '#0a84ff' } as const
const FOLLOW_SECONDS = 0.35

export const glass: TCanvasProgram = {
	scale: 0.3,
	create: () => {
		const colorsOf = byLook(PALETTES, ANCHORS, ({ palette }) => palette)
		let parallaxX = 0
		let parallaxY = 0
		return {
			frame: ({ context, width, height, seconds, deltaSeconds, pointer, settings }) => {
				const colors = colorsOf(settings)
				const targetX = pointer === undefined ? 0 : pointer.x / width - 0.5
				const targetY = pointer === undefined ? 0 : pointer.y / height - 0.5
				const follow = Math.min(1, deltaSeconds / FOLLOW_SECONDS)
				parallaxX += (targetX - parallaxX) * follow
				parallaxY += (targetY - parallaxY) * follow
				const reach = Math.max(width, height)
				ORBS.forEach((orb, index) => {
					const phase = (seconds / orb.period) * TURN + index
					const centerX = orb.x * width + Math.sin(phase) * width * 0.06 + parallaxX * orb.shiftX * (width / 1400) * 3
					const centerY = orb.y * height + Math.cos(phase * 0.8) * height * 0.05 + parallaxY * orb.shiftY * (height / 900) * 3
					const radius = orb.size * reach
					const gradient = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius)
					gradient.addColorStop(0, `rgba(${colors[index]}, ${orb.alpha})`)
					gradient.addColorStop(0.45, `rgba(${colors[index]}, ${orb.alpha * 0.35})`)
					gradient.addColorStop(1, `rgba(${colors[index]}, 0)`)
					context.fillStyle = gradient
					context.fillRect(0, 0, width, height)
				})
				STREAKS.forEach((streak, index) => {
					const phase = (seconds / streak.period) * TURN + index * 2
					const centerX = (streak.x + Math.sin(phase) * 0.08 + parallaxX * 0.06) * width
					const centerY = (streak.y + Math.cos(phase * 0.7) * 0.06 + parallaxY * 0.06) * height
					const half = (streak.length * reach) / 2
					context.save()
					context.translate(centerX, centerY)
					context.rotate(streak.angle)
					const light = context.createLinearGradient(-half, 0, half, 0)
					light.addColorStop(0, 'rgba(255, 255, 255, 0)')
					light.addColorStop(0.5, `rgba(255, 255, 255, ${streak.alpha})`)
					light.addColorStop(1, 'rgba(255, 255, 255, 0)')
					context.fillStyle = light
					context.fillRect(-half, -height * 0.045, half * 2, height * 0.09)
					context.restore()
				})
			},
		}
	},
}
