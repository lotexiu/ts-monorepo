import { beforeEach, describe, expect, it } from 'vitest'
import { bindingOf, combinationOf, isCustomBinding, keyLabels, restoreBindings, setBinding } from '../../core/key-bindings'

type TPressed = Partial<Pick<KeyboardEvent, 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>> & { readonly alternateGraph?: boolean }

const pressed = (key: string, code: string, { alternateGraph = false, ...modifiers }: TPressed = {}) =>
	({ key, code, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...modifiers, getModifierState: () => alternateGraph }) as unknown as KeyboardEvent

describe('combinações de teclas', () => {
	beforeEach(restoreBindings)

	it('usa a tecla física para letras e números', () => {
		expect(combinationOf(pressed('å', 'KeyA', { altKey: true }))).toBe('Alt A')
		expect(combinationOf(pressed('&', 'Digit1', { altKey: true }))).toBe('Alt 1')
		expect(combinationOf(pressed('A', 'KeyA', { ctrlKey: true, shiftKey: true }))).toBe('Ctrl Shift A')
	})

	it('não exige Shift em símbolos, que mudam de lugar conforme o teclado', () => {
		expect(combinationOf(pressed('/', 'Digit7', { ctrlKey: true, shiftKey: true }))).toBe('Ctrl /')
	})

	it('ignora modificador sozinho e AltGr', () => {
		expect(combinationOf(pressed('Control', 'ControlLeft', { ctrlKey: true }))).toBeUndefined()
		expect(combinationOf(pressed('q', 'KeyQ', { ctrlKey: true, altKey: true, alternateGraph: true }))).toBeUndefined()
	})

	it('troca, remove e restaura uma combinação', () => {
		setBinding('lock', 'Ctrl Alt B')
		expect(bindingOf('lock')).toBe('Ctrl Alt B')
		expect(isCustomBinding('lock')).toBe(true)
		setBinding('lock', '')
		expect(bindingOf('lock')).toBe('')
		setBinding('lock', 'Alt L')
		expect(isCustomBinding('lock')).toBe(false)
	})

	it('mostra as setas como desenho', () => {
		expect(keyLabels('Alt ArrowLeft')).toEqual(['Alt', '←'])
	})
})
