import { describe, expect, it } from 'vitest'
import { cascadeRects, tileRects } from '../../../core/windows/arrange'
import { placementAt, placementRect, placementStep, SNAP_ZONES } from '../../../core/windows/snap'

const area = { x: 40, y: 10, width: 1001, height: 601 }

describe('placementRect', () => {
	it('cobre a área inteira sem sobra nem sobreposição, mesmo com medidas ímpares', () => {
		const left = placementRect('left', area)
		const right = placementRect('right', area)
		expect(left.x + left.width).toBe(right.x)
		expect(right.x + right.width).toBe(area.x + area.width)
		const quarters = SNAP_ZONES.slice(2).map((zone) => placementRect(zone, area))
		expect(quarters.reduce((sum, rect) => sum + rect.width * rect.height, 0)).toBe(area.width * area.height)
	})
})

describe('placementAt', () => {
	it.each([
		[{ x: 40, y: 300 }, 'left'],
		[{ x: 1041, y: 300 }, 'right'],
		[{ x: -30, y: 12 }, 'top-left'],
		[{ x: 1041, y: 600 }, 'bottom-right'],
		[{ x: 500, y: 10 }, 'maximize'],
		[{ x: 500, y: 611 }, undefined],
		[{ x: 500, y: 300 }, undefined],
	])('em %o devolve %s', (pointer, expected) => {
		expect(placementAt(pointer, area)).toBe(expected)
	})
})

describe('placementStep', () => {
	it('esquerda e depois direita volta ao lugar', () => {
		expect(placementStep(undefined, 'ArrowLeft')).toBe('left')
		expect(placementStep('left', 'ArrowRight')).toBe('restore')
	})
	it('não faz nada quando já está encostada naquele lado', () => {
		expect(placementStep('left', 'ArrowLeft')).toBeUndefined()
		expect(placementStep('maximize', 'ArrowUp')).toBeUndefined()
	})
})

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
