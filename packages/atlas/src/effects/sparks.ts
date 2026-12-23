import { ParticleSystem, Random } from '@lotexiu/typescript'
import type { TEffectDefinition } from './types'

const GRAVITY = 700
const SPARKS_PER_MOVE = 2
const CLICK_COUNT = 46
const STREAK_SECONDS = 0.03
const TURN = Math.PI * 2

export const sparks: TEffectDefinition = {
	id: 'sparks',
	label: 'Faíscas',
	description: 'O cursor solta faíscas que caem com gravidade e atrito. Um clique solta uma explosão.',
	libraries: ['ParticleSystem.burst', 'Random', 'gravidade e atrito'],
	create: () => {
		const random = new Random(12)
		const system = new ParticleSystem({ gravity: { x: 0, y: GRAVITY }, friction: 0.6, capacity: 500 })
		return {
			pointerMove: (point, previous) => {
				const driftX = previous === undefined ? 0 : (point.x - previous.x) * 6
				const driftY = previous === undefined ? 0 : (point.y - previous.y) * 6
				const created = system.burst(point, { count: SPARKS_PER_MOVE, speed: [40, 180], life: 0.9, radius: 1.6, angle: [Math.PI, TURN], random })
				for (const particle of created) {
					particle.vx += driftX * 0.3
					particle.vy += driftY * 0.3
				}
			},
			pointerDown: (point) => system.burst(point, { count: CLICK_COUNT, speed: [120, 520], life: 1.5, radius: 2, random }),
			frame: ({ context, deltaSeconds, color }) => {
				system.step(deltaSeconds)
				context.globalCompositeOperation = 'lighter'
				context.strokeStyle = color
				context.lineCap = 'round'
				for (const particle of system.particles) {
					context.globalAlpha = Math.max(0, Math.min(1, particle.life))
					context.lineWidth = particle.radius
					context.beginPath()
					context.moveTo(particle.x - particle.vx * STREAK_SECONDS, particle.y - particle.vy * STREAK_SECONDS)
					context.lineTo(particle.x, particle.y)
					context.stroke()
				}
				context.globalAlpha = 1
				context.globalCompositeOperation = 'source-over'
			},
		}
	},
}
