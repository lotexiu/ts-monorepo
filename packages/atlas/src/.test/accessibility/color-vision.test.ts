import { describe, expect, it } from 'vitest'
import { colorMatrix } from '../../accessibility/color-vision'
import { COLOR_FILTERS } from '../../accessibility/preferences'

const see = (matrix: readonly (readonly number[])[], color: readonly number[]) => matrix.map((row) => row.reduce((total, value, index) => total + value * color[index], 0))
const distance = (first: readonly number[], second: readonly number[]) => Math.hypot(...first.map((value, index) => value - second[index]))

describe('colorMatrix', () => {
	it('não muda branco, cinza nem preto em nenhum filtro', () => {
		for (const filter of COLOR_FILTERS.filter((name) => name !== 'inverted')) {
			for (const mode of ['correct', 'simulate'] as const) {
				for (const gray of [0, 0.4, 1]) see(colorMatrix(filter, mode, 1), [gray, gray, gray]).forEach((channel) => expect(channel).toBeCloseTo(gray, 4))
			}
		}
	})

	it('a correção separa cores que a pessoa confundiria', () => {
		const pairs = { protanopia: [[0.6, 0.1, 0.1], [0.1, 0.24, 0.1]], deuteranopia: [[0.6, 0.2, 0.1], [0.2, 0.42, 0.1]], tritanopia: [[0.1, 0.5, 0.6], [0.1, 0.6, 0.3]] } as const
		for (const [filter, [first, second]] of Object.entries(pairs)) {
			const name = filter as keyof typeof pairs
			const [eye, help] = [colorMatrix(name, 'simulate', 1), colorMatrix(name, 'correct', 1)]
			expect(distance(see(eye, see(help, first)), see(eye, see(help, second)))).toBeGreaterThan(distance(see(eye, first), see(eye, second)) * 1.1)
		}
	})

	it('com força zero não faz nada', () => {
		expect(see(colorMatrix('grayscale', 'correct', 0), [0.2, 0.5, 0.9])).toEqual([0.2, 0.5, 0.9])
	})
})
