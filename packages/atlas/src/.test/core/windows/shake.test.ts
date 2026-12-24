import { describe, expect, it } from 'vitest'
import { ShakeDetector } from '../../../core/windows/shake'

function detect(positions: readonly number[], interval: number): number {
	const detector = new ShakeDetector()
	return positions.filter((position, index) => detector.move(position, index * interval)).length
}

describe('ShakeDetector', () => {
	it('reconhece idas e voltas rápidas', () => {
		expect(detect([0, 50, 100, 40, 0, 60, 110, 30, 0], 40)).toBe(1)
	})

	it('ignora um arrasto comum, mesmo com uma volta', () => {
		expect(detect([0, 100, 300, 600, 500, 400], 40)).toBe(0)
	})

	it('ignora tremidas pequenas', () => {
		expect(detect([0, 20, 0, 20, 0, 20, 0, 20], 30)).toBe(0)
	})

	it('ignora idas e voltas lentas', () => {
		expect(detect([0, 100, 0, 100, 0, 100, 0], 600)).toBe(0)
	})

	it('recomeça a contar depois de reconhecer', () => {
		expect(detect([0, 100, 0, 100, 0, 100, 0, 100, 0, 100], 40)).toBe(2)
	})
})
