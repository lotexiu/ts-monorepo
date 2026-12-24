import { describe, expect, it } from 'vitest'
import { describeHex, shiftColors, strengthOf } from '../../render/color-shift'

const KEEP = { turn: 0, strength: 1 }

describe('shiftColors', () => {
	it('sem giro devolve as mesmas cores em todos os formatos', () => {
		const palette = { sky: ['#1b0406', '#ffe9a6'], glow: 'rgba(255, 170, 60, 0.9)', bare: '232, 190, 104', fog: [150, 200, 190], solid: 'rgb(150, 178, 214)' }
		expect(shiftColors(palette, KEEP)).toEqual(palette)
	})

	it('leva a âncora para o matiz da cor escolhida', () => {
		const accent = describeHex('#2f7bff')
		const turned = shiftColors('#d99a36', { turn: accent.hue - describeHex('#d99a36').hue, strength: strengthOf(accent) })
		expect(Math.abs(describeHex(turned).hue - accent.hue)).toBeLessThan(3)
		expect(Math.abs(describeHex(turned).lightness - describeHex('#d99a36').lightness)).toBeLessThan(0.02)
	})

	it('um destaque cinza tira a saturação', () => {
		const [red, green, blue] = shiftColors([200, 40, 60], { turn: 90, strength: strengthOf(describeHex('#8a8a8a')) })
		expect(Math.max(red, green, blue) - Math.min(red, green, blue)).toBeLessThanOrEqual(2)
	})

	it('não mexe no que não é cor', () => {
		const settings = { blend: 'lighter', alpha: 0.4, place: { x: 0.2, y: 0.3 }, fibre: [-16, -18, -24], additive: true }
		expect(shiftColors(settings, { turn: 120, strength: 1 })).toEqual(settings)
	})
})
