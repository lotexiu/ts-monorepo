import { describe, expect, it } from 'vitest'
import { createCredential, matchesCredential } from '../../system/credential'
import { parseCommand } from '../../apps/terminal/parse'
import { tintOf } from '../../system/screen'

const FEW_ITERATIONS = 1000

describe('senha', () => {
	it('confere só o texto certo e nunca guarda o texto', async () => {
		const credential = await createCredential('ação de teste', FEW_ITERATIONS)
		expect(await matchesCredential('ação de teste', credential)).toBe(true)
		expect(await matchesCredential('acao de teste', credential)).toBe(false)
		expect(await matchesCredential('', credential)).toBe(false)
		expect(JSON.stringify(credential)).not.toContain('teste')
	})

	it('usa um sal novo a cada vez', async () => {
		const [first, second] = await Promise.all([createCredential('igual', FEW_ITERATIONS), createCredential('igual', FEW_ITERATIONS)])
		expect(first.hash).not.toBe(second.hash)
	})
})

describe('linha de comando', () => {
	it('separa aspas e destino', () => {
		expect(parseCommand('cat "Minhas notas.txt"')).toEqual({ name: 'cat', words: ['Minhas notas.txt'], target: undefined })
		expect(parseCommand("echo 'oi mundo' de novo >> a.txt")).toEqual({ name: 'echo', words: ['oi mundo', 'de', 'novo'], target: { path: 'a.txt', append: true } })
		expect(parseCommand('LS')?.name).toBe('ls')
		expect(parseCommand('   ')).toBeUndefined()
	})
})

describe('cor da tela', () => {
	it('não cria camada quando nada muda', () => {
		expect(tintOf(0, 1)).toBeUndefined()
		expect(tintOf(1, 1)).toBe('rgb(255 163 79)')
		expect(tintOf(0, 0.5)).toBe('rgb(128 128 128)')
	})
})
