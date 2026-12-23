import { describe, expect, it } from 'vitest'
import { cascadeRects, tileRects } from '../../../core/windows/arrange'

const area = { x: 40, y: 10, width: 1001, height: 601 }

describe('tileRects', () => {
	it.each([1, 2, 3, 5, 7])('%i janelas preenchem a área', (count) => {
		const rects = tileRects(count, area)
		expect(rects).toHaveLength(count)
		expect(rects.reduce((sum, rect) => sum + rect.width * rect.height, 0)).toBeCloseTo(area.width * area.height)
	})
	it('nenhuma janela', () => {
		expect(tileRects(0, area)).toEqual([])
	})
})

describe('cascadeRects', () => {
	it('mantém todas dentro da área, inclusive a que é maior que ela', () => {
		const rects = cascadeRects([...Array.from({ length: 40 }, () => ({ width: 700, height: 500 })), { width: 5000, height: 5000 }], area)
		for (const rect of rects) {
			expect(rect.x).toBeGreaterThanOrEqual(area.x)
			expect(rect.y).toBeGreaterThanOrEqual(area.y)
			expect(rect.x + rect.width).toBeLessThanOrEqual(area.x + area.width)
			expect(rect.y + rect.height).toBeLessThanOrEqual(area.y + area.height)
		}
	})
})
