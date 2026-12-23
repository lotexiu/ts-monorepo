import { ParticleSystem, Random } from '@lotexiu/typescript'
import type { TEffectDefinition } from './types'

const INITIAL_BALLS = 14
const GRAVITY = 900
const REPEL_STRENGTH = -5200
const REPEL_RADIUS = 150
const TURN = Math.PI * 2

export const bounce: TEffectDefinition = {
	id: 'bounce',
	label: 'Bolas quicando',
	description: 'Bolas com massa diferente caem e quicam nas bordas da tela. O cursor empurra e um clique cria mais uma.',
	libraries: ['ParticleSystem', 'massa e restituição', 'attract (repulsão)'],
	create: (size) => {
		const random = new Random(5)
		const system = new ParticleSystem({ bounds: size, gravity: { x: 0, y: GRAVITY }, friction: 0.08, restitution: 0.78, capacity: 60 })
		const addBall = (x: number, y: number) => {
			const radius = 9 + random.uniform() * 14
			system.add({ x, y, vx: (random.uniform() - 0.5) * 500, vy: -random.uniform() * 400, radius, mass: (radius * radius) / 120, tag: random.int(0, 3) })
		}
		for (let index = 0; index < INITIAL_BALLS; index++) addBall(random.uniform() * size.width, random.uniform() * size.height * 0.5)
		return {
			pointerMove: () => {},
			pointerDown: (point) => addBall(point.x, point.y),
			frame: ({ context, width, height, deltaSeconds, pointer, color }) => {
				system.bounds = { width, height }
				if (pointer !== undefined) system.attract(pointer, REPEL_STRENGTH, REPEL_RADIUS, deltaSeconds)
				system.step(deltaSeconds)
				context.fillStyle = color
				context.strokeStyle = 'rgba(255, 255, 255, 0.55)'
				context.lineWidth = 1.5
				for (const particle of system.particles) {
					context.globalAlpha = 0.5 + particle.tag * 0.12
					context.beginPath()
					context.arc(particle.x, particle.y, particle.radius, 0, TURN)
					context.fill()
					context.stroke()
				}
				context.globalAlpha = 1
			},
		}
	},
}
