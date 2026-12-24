import * as brazil from '@lotexiu/br'
import * as library from '@lotexiu/typescript'
import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../../../apps/biblioteca/examples'
import { runCode } from '../../../apps/biblioteca/run-code'
import type { TRunLine } from '../../../apps/biblioteca/run-code'

describe('exemplos da Biblioteca', () => {
	it.each(EXAMPLES.map((example) => [example.name, example] as const))('%s roda sem erro e mostra resultado', async (name, { code }) => {
		expect({ ...brazil, ...library }).toHaveProperty(name)
		expect(code).toContain(name)
		const lines: TRunLine[] = []
		await runCode(code, (line) => lines.push(line))
		if (process.env.MOSTRAR !== undefined) console.log(`## ${name}\n${lines.map((line) => line.text).join('\n')}`)
		expect(lines.filter((line) => line.kind === 'problem')).toEqual([])
		expect(lines.length).toBeGreaterThan(0)
		expect(lines.some((line) => line.text.includes('undefined') || line.text.includes('NaN'))).toBe(false)
	})

	it('mostra o erro em vez de lançar', async () => {
		const lines: TRunLine[] = []
		await runCode('naoExiste()', (line) => lines.push(line))
		await runCode('isto não é código', (line) => lines.push(line))
		expect(lines.map((line) => line.kind)).toEqual(['problem', 'problem'])
	})
})
