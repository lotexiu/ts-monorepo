import { computed, signal } from '@lotexiu/typescript'
import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../../../apps/biblioteca/examples'
import { highlight } from '../../../apps/criador/highlight'

describe('realce de código', () => {
	it('colore todos os exemplos sem perder nem repetir texto, dentro de um computed', () => {
		const source = signal('')
		const segments = computed(() => highlight(source()).segments)
		const plain: string[] = []
		for (const { name, code } of EXAMPLES) {
			source.set(code)
			expect(segments().map((segment) => segment.text).join('')).toBe(code)
			if (segments().length < 2) plain.push(name)
		}
		expect(plain).toEqual([])
	})
})
