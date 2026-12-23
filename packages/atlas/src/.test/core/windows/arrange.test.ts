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
	it('todas do mesmo tamanho, deslocadas e dentro da área', () => {
		const rects = cascadeRects(40, area)
		expect(new Set(rects.map((rect) => `${rect.width} ${rect.height}`)).size).toBe(1)
		expect(rects[1].x - rects[0].x).toBe(rects[1].y - rects[0].y)
		for (const rect of rects) {
			expect(rect.x).toBeGreaterThanOrEqual(area.x)
			expect(rect.y).toBeGreaterThanOrEqual(area.y)
			expect(rect.x + rect.width).toBeLessThanOrEqual(area.x + area.width)
			expect(rect.y + rect.height).toBeLessThanOrEqual(area.y + area.height)
		}
	})
})
