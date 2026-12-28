import { KeymapUtils } from '@lotexiu/typescript'
import type { TKeymapBindings } from '@lotexiu/typescript'
import { persistedSignal } from './persisted'

const KEY_NAMES: Readonly<Record<string, string>> = { Space: 'Espaço' }
const isApple = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac OS X')

export const STANDARD_KEYS: Readonly<Record<string, string>> = {
	launcher: 'Ctrl+K',
	keys: 'Ctrl+/',
	overview: 'Alt+W',
	desktop: 'Alt+M',
	'close-window': 'Alt+X',
	'move-window': 'Alt+F7',
	'resize-window': 'Alt+F8',
	lock: 'Alt+L',
	screenshot: 'Alt+P',
	mode: 'Alt+N',
	'app-arquivos': 'Alt+A',
	'app-terminal': 'Alt+T',
	'app-configuracoes': 'Alt+I',
	'app-acessibilidade': 'Alt+U',
	'high-contrast': 'Alt+H',
	narrator: 'Alt+R',
	'next-region': 'F6',
	'previous-region': 'Shift+F6',
	'workspace-1': 'Alt+1',
	'workspace-2': 'Alt+2',
	'workspace-3': 'Alt+3',
}

const isBindings = (stored: unknown): boolean => typeof stored === 'object' && stored !== null && Object.values(stored).every((value) => typeof value === 'string')

export const customBindings = persistedSignal<TKeymapBindings>('atlas.keys', {}, isBindings, { followOtherTabs: true })

export const keyLabels = (combination: string): readonly string[] => KeymapUtils.labels(KeymapUtils.normalize(combination), { apple: isApple, names: KEY_NAMES })

export const labelsOfAction = (actionId: string): readonly string[] => keyLabels(customBindings()[actionId] ?? STANDARD_KEYS[actionId] ?? '')
