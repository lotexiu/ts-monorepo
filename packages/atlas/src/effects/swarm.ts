import { ParticleSystem, Random, ValueNoise } from '@lotexiu/typescript'
import type { TEffectDefinition } from './types'

const PARTICLE_COUNT = 130
const WANDER_FORCE = 320
const PULL_STRENGTH = 900
const PULL_RADIUS = 420
const CLICK_STRENGTH = -9000
const CLICK_RADIUS = 360
const CLICK_SECONDS = 0.12
const TURN = Math.PI * 2

export const swarm: TEffectDefinition = {
	id: 'swarm',
	label: 'Enxame',
	description: 'Partículas passeiam pelo ruído e se juntam em volta do cursor. Um clique afasta todas.',
	libraries: ['ParticleSystem', 'PhysicsUtils.pull', 'ValueNoise', 'Random'],
	create: (size) => {
		const random = new Random(3)
		const noise = new ValueNoise(8)
		const system = new ParticleSystem({ bounds: size, friction: 0.6, restitution: 0.9 })
		for (let index = 0; index < PARTICLE_COUNT; index++) system.add({ x: random.uniform() * size.width, y: random.uniform() * size.height, radius: 2 + random.uniform() * 2.5 })
		return {
			pointerMove: () => {},
			pointerDown: (point) => system.attract(point, CLICK_STRENGTH, CLICK_RADIUS, CLICK_SECONDS),
			frame: ({ context, width, height, seconds, deltaSeconds, pointer, color }) => {
				system.bounds = { width, height }
				for (const particle of system.particles) {
					const angle = noise.at(particle.x * 0.003, particle.y * 0.003 + seconds * 0.15) * TURN * 2
					particle.vx += Math.cos(angle) * WANDER_FORCE * deltaSeconds
					particle.vy += Math.sin(angle) * WANDER_FORCE * deltaSeconds
				}
				if (pointer !== undefined) system.attract(pointer, PULL_STRENGTH, PULL_RADIUS, deltaSeconds)
				system.step(deltaSeconds)
				context.globalCompositeOperation = 'lighter'
				context.fillStyle = color
				for (const particle of system.particles) {
					context.globalAlpha = Math.min(1, 0.35 + Math.hypot(particle.vx, particle.vy) / 400)
					context.beginPath()
					context.arc(particle.x, particle.y, particle.radius, 0, TURN)
					context.fill()
				}
				context.globalAlpha = 1
				context.globalCompositeOperation = 'source-over'
			},
		}
	},
}
