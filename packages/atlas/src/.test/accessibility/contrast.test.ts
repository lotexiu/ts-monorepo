import { Color, ColorUtils } from '@lotexiu/typescript'
import { describe, expect, it } from 'vitest'
import { layOver } from '../../accessibility/audit'
import { readableInk } from '../../apps/acessibilidade/contrast'

describe('contraste', () => {
	it('mede a cor que aparece de fato quando há transparência', () => {
		expect(ColorUtils.toHex(layOver(new Color('rgb(0 0 0 / 0.5)'), new Color('#ffffff')))).toBe('#808080')
	})

	it('sugere a cor mais próxima que dá para ler', () => {
		for (const [ink, paper] of [['#8a8a8a', '#ffffff'], ['#3366ff', '#10131a'], ['#ffd84d', '#ffffff']]) {
			const suggestion = readableInk(ink, paper)!
			expect(ColorUtils.contrast(new Color(suggestion), new Color(paper))).toBeGreaterThanOrEqual(4.5)
			expect(ColorUtils.contrast(new Color(suggestion), new Color(paper))).toBeLessThan(5)
		}
	})
})
