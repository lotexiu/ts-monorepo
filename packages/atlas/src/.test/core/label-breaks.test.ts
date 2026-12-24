import { describe, expect, it } from 'vitest'
import { breakableLabel } from '../../core/label-breaks'

const shown = (label: string) => breakableLabel(label).replaceAll('\u00AD', '·')

describe('breakableLabel', () => {
	it('marca onde uma palavra longa pode quebrar', () => {
		expect(shown('Configurações')).toBe('Con·fi·gu·ra·ções')
		expect(shown('Desenvolvimento')).toBe('Desen·vol·vi·mento')
	})

	it('não separa encontros como nh e pr', () => {
		expect(shown('Compartilhados')).toBe('Com·par·ti·lha·dos')
		expect(shown('Apresentações')).toBe('Apre·sen·ta·ções')
	})

	it('deixa palavras curtas e o texto original intactos', () => {
		expect(breakableLabel('Monitor de recursos')).toBe('Monitor de recursos')
		expect(breakableLabel('Configurações.txt').replaceAll('\u00AD', '')).toBe('Configurações.txt')
	})
})
