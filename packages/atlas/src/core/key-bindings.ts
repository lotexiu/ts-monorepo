import { persistedSignal } from './persisted'

const SEPARATOR = ' '
const MODIFIER_KEYS: readonly string[] = ['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Dead', 'Unidentified', 'Process']
const isApple = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac OS X')
const KEY_LABELS: Readonly<Record<string, string>> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Espaço', Escape: 'Esc', PageUp: 'Page Up', PageDown: 'Page Down', ...(isApple ? { Ctrl: '⌘', Alt: '⌥' } : {}) }

const DEFAULT_BINDINGS: Readonly<Record<string, string>> = {
	launcher: 'Ctrl K',
	keys: 'Ctrl /',
	overview: 'Alt W',
	desktop: 'Alt M',
	'close-window': 'Alt X',
	lock: 'Alt L',
	screenshot: 'Alt P',
	mode: 'Alt N',
	'app-arquivos': 'Alt A',
	'app-terminal': 'Alt T',
	'app-configuracoes': 'Alt I',
	'workspace-1': 'Alt 1',
	'workspace-2': 'Alt 2',
	'workspace-3': 'Alt 3',
}

const isBindings = (stored: unknown): boolean => typeof stored === 'object' && stored !== null && Object.values(stored).every((value) => typeof value === 'string')

export const customBindings = persistedSignal<Readonly<Record<string, string>>>('atlas.keys', {}, isBindings, { followOtherTabs: true })

export const bindingOf = (actionId: string): string => customBindings()[actionId] ?? DEFAULT_BINDINGS[actionId] ?? ''

export const isCustomBinding = (actionId: string): boolean => customBindings()[actionId] !== undefined

export const partsOf = (combination: string): readonly string[] => (combination === '' ? [] : combination.split(SEPARATOR))

export const keyLabels = (combination: string): readonly string[] => partsOf(combination).map((part) => KEY_LABELS[part] ?? part)

export function setBinding(actionId: string, combination: string): void {
	const { [actionId]: _replaced, ...others } = customBindings()
	customBindings.set(combination === (DEFAULT_BINDINGS[actionId] ?? '') ? others : { ...others, [actionId]: combination })
}

export function restoreBindings(): void {
	customBindings.set({})
}

function keyNameOf({ code, key, shiftKey }: KeyboardEvent): string {
	const physical = (shiftKey ? /^Key(.)$/ : /^(?:Key|Digit)(.)$/).exec(code)?.[1]
	if (physical !== undefined) return physical
	if (key === ' ') return 'Space'
	return key.length === 1 ? key.toUpperCase() : key
}

export function combinationOf(event: KeyboardEvent): string | undefined {
	if (MODIFIER_KEYS.includes(event.key) || event.getModifierState('AltGraph')) return undefined
	const name = keyNameOf(event)
	const isSymbol = name.length === 1 && !/[A-Z0-9]/.test(name)
	return [event.ctrlKey || event.metaKey ? 'Ctrl' : '', event.altKey ? 'Alt' : '', event.shiftKey && !isSymbol ? 'Shift' : '', name].filter((part) => part !== '').join(SEPARATOR)
}
