import '../core/pending-reset'
import { computed, signal } from '@lotexiu/typescript'
import { isBoolean, persistedSignal } from '../core/persisted'
import { hasPassword } from './account'

export type TSystemPhase = 'login' | 'desktop' | 'locked' | 'resting' | 'stopping' | 'off' | 'suspended' | 'starting'

const SIGNED_IN_KEY = 'atlas.signed-in'

export const askOnOpen = persistedSignal('atlas.login.on-open', true, isBoolean)

function remembersSignIn(): boolean {
	try {
		return sessionStorage.getItem(SIGNED_IN_KEY) === 'true'
	} catch {
		return false
	}
}

function rememberSignIn(signedIn: boolean): void {
	try {
		if (signedIn) sessionStorage.setItem(SIGNED_IN_KEY, 'true')
		else sessionStorage.removeItem(SIGNED_IN_KEY)
	} catch {
		return
	}
}

export const systemPhase = signal<TSystemPhase>(remembersSignIn() || (!askOnOpen() && !hasPassword()) ? 'desktop' : 'login')

export const locked = computed(() => systemPhase() !== 'desktop')

export function enterPhase(phase: TSystemPhase): void {
	if (phase === 'desktop') rememberSignIn(true)
	else if (phase !== 'resting') rememberSignIn(false)
	systemPhase.set(phase)
}

export function lockScreen(): void {
	if (systemPhase() === 'desktop' || systemPhase() === 'resting') enterPhase('locked')
}
