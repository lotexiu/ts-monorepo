import { EasingUtils, ParticleSystem } from '@lotexiu/typescript'
import type { TEffectDefinition } from './types'

const RING_SECONDS = 1.3
const RING_REACH = 190
const MOVE_SPACING = 42
const CLICK_RINGS = 3
const CLICK_DELAY = 0.12
const TURN = Math.PI * 2

export const ripples: TEffectDefinition = {
	id: 'ripples',
	label: 'Ondas',
	description: 'Anéis que se expandem e somem ao mover o cursor e ao clicar, com a curva de easing da lib.',
	libraries: ['ParticleSystem (vida útil)', 'EasingUtils.easeOut'],
	create: () => {
		const system = new ParticleSystem({ friction: 1 })
		let lastRing: { x: number; y: number } | undefined
		const ring = (x: number, y: number, delay = 0) => system.add({ x, y, life: RING_SECONDS + delay, age: -delay })
		return {
			pointerMove: (point) => {
				if (lastRing !== undefined && Math.hypot(point.x - lastRing.x, point.y - lastRing.y) < MOVE_SPACING) return
				lastRing = { ...point }
				ring(point.x, point.y)
			},
			pointerDown: (point) => {
				for (let index = 0; index < CLICK_RINGS; index++) ring(point.x, point.y, index * CLICK_DELAY)
			},
			frame: ({ context, deltaSeconds, color }) => {
				system.step(deltaSeconds)
				context.strokeStyle = color
				for (const particle of system.particles) {
					if (particle.age < 0) continue
					const progress = EasingUtils.easeOut(particle.age / RING_SECONDS)
					context.globalAlpha = Math.max(0, 1 - progress) * 0.8
					context.lineWidth = 3 - progress * 2
					context.beginPath()
					context.arc(particle.x, particle.y, progress * RING_REACH, 0, TURN)
					context.stroke()
				}
				context.globalAlpha = 1
			},
		}
	},
}
