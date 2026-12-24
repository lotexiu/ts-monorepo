import { describe, expect, it } from 'vitest'
import { createScattered, hitPiece, isHome, movePiece } from '../../../render/programs/scatter'

const FRAME = 1 / 60

function follow(piece: ReturnType<typeof createScattered>, seconds: number): number[] {
	const offsets: number[] = []
	for (let elapsed = 0; elapsed < seconds; elapsed += FRAME) {
		movePiece(piece, FRAME)
		offsets.push(piece.offsetX)
	}
	return offsets
}

describe('peças do relógio', () => {
	it('vão longe em pouco tempo sem pular de lugar', () => {
		const piece = createScattered(1)
		hitPiece(piece, 0, 1, 1)
		expect(piece.offsetX).toBe(0)
		const offsets = follow(piece, 0.5)
		const steps = offsets.map((offset, index) => Math.abs(offset - (offsets[index - 1] ?? 0)))
		expect(offsets.at(-1)).toBeGreaterThan(1.2)
		expect(Math.max(...steps)).toBeLessThan(0.13)
	})

	it('voltam aos poucos até a posição exata', () => {
		const piece = createScattered(1)
		hitPiece(piece, 0.4, 1, -1)
		follow(piece, 2)
		expect(piece.offsetX).toBeGreaterThan(0.5)
		follow(piece, 8)
		expect(isHome(piece)).toBe(true)
	})

	it('um segundo golpe soma velocidade em vez de trocar a posição', () => {
		const piece = createScattered(1)
		hitPiece(piece, 0, 1, 1)
		const before = follow(piece, 1).at(-1)!
		hitPiece(piece, Math.PI, 1, 1)
		const [next] = follow(piece, FRAME)
		expect(Math.abs(next - before)).toBeLessThan(0.13)
	})

	it('avisa uma única vez que chegou', () => {
		const piece = createScattered(1.2)
		hitPiece(piece, 1, 0.8, 1)
		let arrivals = 0
		for (let index = 0; index < 900; index++) if (movePiece(piece, FRAME)) arrivals++
		expect(arrivals).toBe(1)
	})
})
