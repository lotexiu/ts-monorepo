import { PathBuilder, Random, ValueNoise } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'

const WIDTH = 320
const HEIGHT = 140
const LAYER_COLORS = ['var(--accent)', 'var(--success)', 'var(--warning)']
const POINTS_PER_WAVE = 9

function hashSeed(text: string): number {
	let hash = 2166136261
	for (const character of text) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619)
	return hash >>> 0
}

export function generatedArtMarkup(seed: string): string {
	const numeric = hashSeed(seed)
	const noise = new ValueNoise(numeric)
	const random = new Random(numeric)
	const waves = LAYER_COLORS.map((color, layer) => {
		const baseline = HEIGHT * (0.45 + layer * 0.2)
		const points: TPoint[] = Array.from({ length: POINTS_PER_WAVE }, (_unused, index) => ({
			x: (index / (POINTS_PER_WAVE - 1)) * WIDTH,
			y: baseline + (noise.at(index * 0.7 + layer * 11, layer * 3.1) - 0.5) * HEIGHT * 0.7,
		}))
		const curve = PathBuilder.curve(points)
		return `<path d="${curve} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z" fill="${color}" opacity="${0.55 - layer * 0.12}" />`
	})
	const sun = { x: random.int(40, WIDTH - 40), y: random.int(24, 56), radius: random.int(10, 22) }
	return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice" style="width: 100%; height: 110px; display: block; border-radius: calc(var(--radius) / 1.5); background: color-mix(in srgb, var(--accent) 10%, var(--surface))" aria-hidden="true"><circle cx="${sun.x}" cy="${sun.y}" r="${sun.radius}" fill="var(--accent)" opacity="0.5" />${waves.join('')}</svg>`
}
