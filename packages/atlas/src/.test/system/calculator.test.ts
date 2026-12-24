import { describe, expect, it } from 'vitest'
import { evaluate, formatResult, isCalculation, plainResult } from '../../apps/calculadora/evaluate'

const solve = (text: string) => formatResult(evaluate(text))

describe('calculadora', () => {
	it.each([
		['0,1 + 0,2', '0,3'],
		['2 + 3 × 4', '14'],
		['(2 + 3) * 4', '20'],
		['10 ÷ 4', '2,5'],
		['200 + 10%', '220'],
		['200 - 10%', '180'],
		['50% * 80', '40'],
		['2 ^ 10', '1.024'],
		['-3 ^ 2', '-9'],
		['2 ^ -2', '0,25'],
		['√16 + 1', '5'],
		['raiz(2) ^ 2', '2'],
		['1 / 3', '0,333333333333'],
		['1000000 * 3', '3.000.000'],
		['.5 + ,5', '1'],
		['2(', undefined],
	])('%s', (text, expected) => {
		if (expected === undefined) expect(() => solve(text)).toThrow()
		else expect(solve(text)).toBe(expected)
	})

	it('explica o erro', () => {
		expect(() => solve('1 / 0')).toThrow('dividir por zero')
		expect(() => solve('1 +')).toThrow('incompleta')
		expect(() => solve('2 ^ 99999')).toThrow('expoente')
		expect(() => solve('abc')).toThrow('Não entendi')
	})

	it('só trata como conta o que parece conta', () => {
		expect(isCalculation('12 * 3')).toBe(true)
		expect(isCalculation('temas')).toBe(false)
		expect(isCalculation('2026')).toBe(false)
		expect(isCalculation('-5')).toBe(false)
	})

	it('devolve texto que pode voltar para a conta', () => {
		expect(plainResult(evaluate('1000 * 1,5'))).toBe('1500')
		expect(plainResult(evaluate('1 / 8'))).toBe('0,125')
	})
})
