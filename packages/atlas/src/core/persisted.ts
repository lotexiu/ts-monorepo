import './pending-reset'
import { storedSignal } from '@lotexiu/typescript'
import { StorageUtils } from '@lotexiu/dom'

const hasStorage = typeof window !== 'undefined' && typeof localStorage !== 'undefined'

const ownStorage = hasStorage ? StorageUtils.observed(localStorage, { followTabs: false }) : undefined
const sharedStorage = hasStorage ? StorageUtils.observed(localStorage) : undefined

export type TPersistedOptions = { readonly followOtherTabs?: boolean }

const kept = new Set<{ readonly forget: () => void }>()

export function persistedSignal<Value>(key: string, initial: Value, accept: (stored: unknown) => boolean, { followOtherTabs = false }: TPersistedOptions = {}) {
	const state = storedSignal<Value>(key, initial, { accept, storage: followOtherTabs ? sharedStorage : ownStorage })
	kept.add(state)
	return state
}

export function forgetPersisted(): void {
	kept.forEach((state) => state.forget())
}

export const isBoolean = (stored: unknown): boolean => typeof stored === 'boolean'

export const isOneOf = (choices: readonly string[]) => (stored: unknown): boolean => typeof stored === 'string' && choices.includes(stored)

export const isBetween = (minimum: number, maximum: number) => (stored: unknown): boolean => typeof stored === 'number' && stored >= minimum && stored <= maximum
