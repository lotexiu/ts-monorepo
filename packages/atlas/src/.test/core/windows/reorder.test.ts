import { describe, expect, it } from 'vitest'
import { dropIndex, moveWithin, neighborOffsets, slotOffset } from '../../../core/windows/reorder'

const spans = [{ start: 0, size: 100 }, { start: 104, size: 60 }, { start: 168, size: 140 }]

describe('reordenar uma fileira', () => {
	it('move o item e prende o índice aos limites', () => {
		expect(moveWithin(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a'])
		expect(moveWithin(['a', 'b', 'c'], 'c', -4)).toEqual(['c', 'a', 'b'])
		expect(moveWithin(['a', 'b', 'c'], 'b', 9)).toEqual(['a', 'c', 'b'])
	})
	it('troca de lugar ao passar do meio do vizinho', () => {
		expect(dropIndex(spans, 0, 30)).toBe(0)
		expect(dropIndex(spans, 0, 40)).toBe(1)
		expect(dropIndex(spans, 0, 208)).toBe(2)
		expect(dropIndex(spans, 2, -30)).toBe(2)
		expect(dropIndex(spans, 2, -168)).toBe(0)
	})
	it('os vizinhos abrem espaço do tamanho do item', () => {
		expect(neighborOffsets(spans, 0, 1)).toEqual([0, -104, 0])
		expect(neighborOffsets(spans, 2, 0)).toEqual([144, 144, 0])
	})
	it('a vaga fica onde o item vai cair', () => {
		expect(slotOffset(spans, 1, 1)).toBe(0)
		expect(slotOffset(spans, 0, 2)).toBe(208)
		expect(slotOffset(spans, 2, 0)).toBe(-168)
	})
})
