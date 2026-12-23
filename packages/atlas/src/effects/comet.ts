import { ParticleSystem, Random } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'
import type { TEffectDefinition } from './types'

const TRAIL_LENGTH = 46
const FOLLOW_RATE = 14
const CLICK_COUNT = 36
const TURN = Math.PI * 2

export const comet: TEffectDefinition = {
	id: 'comet',
	label: 'Cometa',
	description: 'Um cometa persegue o cursor deixando uma cauda de luz que afina e some. Um clique solta uma chuva de fagulhas.',
	libraries: ['ParticleSystem.burst', 'Random', 'suavização exponencial'],
	create: () => {
		const random = new Random(31)
		const sparks = new ParticleSystem({ gravity: { x: 0, y: 360 }, friction: 0.5, capacity: 300 })
		const trail: TPoint[] = []
		let head: TPoint | undefined
		return {
			pointerMove: () => {},
			pointerDown: (point) => {
				sparks.burst(point, { count: CLICK_COUNT, speed: [80, 420], life: 1.2, radius: 1.8, random })
			},
			frame: ({ context, deltaSeconds, pointer, color }) => {
				if (pointer !== undefined) {
					head ??= { ...pointer }
					const follow = 1 - Math.exp(-FOLLOW_RATE * deltaSeconds)
					head = { x: head.x + (pointer.x - head.x) * follow, y: head.y + (pointer.y - head.y) * follow }
					trail.push(head)
				} else if (trail.length > 0) trail.shift()
				if (trail.length > TRAIL_LENGTH) trail.shift()
				context.globalCompositeOperation = 'lighter'
				context.lineCap = 'round'
				context.strokeStyle = color
				for (let index = 1; index < trail.length; index++) {
					const strength = index / trail.length
					context.globalAlpha = strength * 0.35
					context.lineWidth = 3 + strength * 14
					context.beginPath()
					context.moveTo(trail[index - 1].x, trail[index - 1].y)
					context.lineTo(trail[index].x, trail[index].y)
					context.stroke()
					context.globalAlpha = strength * 0.9
					context.lineWidth = 1 + strength * 4
					context.stroke()
				}
				const tip = trail.at(-1)
				if (tip !== undefined) {
					context.globalAlpha = 1
					context.fillStyle = 'white'
					context.beginPath()
					context.arc(tip.x, tip.y, 4, 0, TURN)
					context.fill()
				}
				sparks.step(deltaSeconds)
				context.fillStyle = color
				for (const particle of sparks.particles) {
					context.globalAlpha = Math.max(0, Math.min(1, particle.life))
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
