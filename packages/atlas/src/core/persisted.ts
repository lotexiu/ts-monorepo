import { FunctionUtils, signal } from '@lotexiu/typescript'

const WRITE_DELAY = 300

const pendingWrites = new Set<() => void>()

const flushWrites = () => pendingWrites.forEach((flush) => flush())

if (typeof window !== 'undefined') {
	window.addEventListener('pagehide', flushWrites)
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden') flushWrites()
	})
}

export type TPersistedOptions = { readonly followOtherTabs?: boolean }

export function persistedSignal<Value>(key: string, initial: Value, accept: (stored: unknown) => boolean, { followOtherTabs = false }: TPersistedOptions = {}) {
	const state = signal<Value>(read(key, initial, accept))
	const write = FunctionUtils.debounce(() => {
		try {
			localStorage.setItem(key, JSON.stringify(state()))
		} catch {
			return
		}
	}, WRITE_DELAY)
	pendingWrites.add(write.flush)
	state.subscribe(() => write())
	if (followOtherTabs && typeof window !== 'undefined') {
		window.addEventListener('storage', (event) => {
			if (event.key === key) state.set(read(key, initial, accept))
		})
	}
	return state
}

function read<Value>(key: string, initial: Value, accept: (stored: unknown) => boolean): Value {
	try {
		const stored = localStorage.getItem(key)
		if (stored === null) return initial
		const parsed: unknown = JSON.parse(stored)
		return accept(parsed) ? (parsed as Value) : initial
	} catch {
		return initial
	}
}

export const isBoolean = (stored: unknown): boolean => typeof stored === 'boolean'

export const isOneOf = (choices: readonly string[]) => (stored: unknown): boolean => typeof stored === 'string' && choices.includes(stored)

export const isBetween = (minimum: number, maximum: number) => (stored: unknown): boolean => typeof stored === 'number' && stored >= minimum && stored <= maximum
