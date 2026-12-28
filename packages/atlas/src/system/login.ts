import { computed, signal } from '@lotexiu/typescript'
import { notify } from '../core/notifications'
import { isBoolean, persistedSignal } from '../core/persisted'
import { playTune } from '../core/sounds'
import { account, checkPassword, definePassword, hasPassword } from './account'
import { enterPhase, systemPhase } from './phase'

export type TLoginStage = 'cover' | 'form' | 'forgot'

const ATTEMPTS_BEFORE_HINT = 2
const TYPED_CHARACTER_LENGTH = 1

const greeted = persistedSignal('atlas.greeted', false, isBoolean)

export const loginStage = signal<TLoginStage>(systemPhase() === 'locked' ? 'cover' : 'form')
export const loginText = signal('')
export const loginProblem = signal<string | undefined>(undefined)
export const loginAttempts = signal(0)
export const loginBusy = signal(false)

export const hintIsVisible = computed(() => loginAttempts() >= ATTEMPTS_BEFORE_HINT && account().hint !== '')

function reset(stage: TLoginStage): void {
	loginStage.set(stage)
	loginText.set('')
	loginProblem.set(undefined)
}

systemPhase.subscribe(() => {
	if (systemPhase() === 'locked') reset('cover')
	if (systemPhase() === 'login') reset('form')
})

function enterDesktop(): void {
	reset('form')
	loginAttempts.set(0)
	playTune([523, 659, 784, 1046], 'melodia de entrada')
	enterPhase('desktop')
	if (greeted()) return
	greeted.set(true)
	notify(`Boas-vindas, ${account().name}!`, 'Mude seu nome, foto e senha em Configurações. Ctrl + K procura qualquer coisa.')
}

export function openLoginForm(): void {
	reset('form')
}

export function openRecovery(): void {
	reset('forgot')
}

export async function submitLogin(): Promise<boolean> {
	if (loginBusy()) return false
	loginBusy.set(true)
	const accepted = await checkPassword(loginText())
	loginBusy.set(false)
	if (accepted) {
		enterDesktop()
		return true
	}
	loginAttempts.set(loginAttempts() + 1)
	loginProblem.set(loginText() === '' ? 'Digite a senha.' : 'Senha incorreta.')
	loginText.set('')
	return false
}

export async function submitRecovery(hint: string): Promise<boolean> {
	if (loginBusy()) return false
	loginBusy.set(true)
	const defined = await definePassword(loginText(), hint)
	loginBusy.set(false)
	if (defined) enterDesktop()
	else loginProblem.set('Este navegador só guarda senha em páginas seguras (https).')
	return defined
}

export function recoverLoginFocus(): void {
	const screen = document.querySelector('.login-screen')
	const focused = document.activeElement
	if (screen === null || (focused !== null && focused !== screen && screen.contains(focused))) return
	screen.querySelector<HTMLElement>('.login-form input, .login-form button')?.focus()
}

export function handleLoginKey(event: KeyboardEvent): void {
	if (systemPhase() !== 'locked' && systemPhase() !== 'login') return
	if (loginStage() === 'cover') {
		if (event.key === 'Tab' || event.ctrlKey || event.altKey || event.metaKey || ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return
		event.preventDefault()
		openLoginForm()
		if (hasPassword() && event.key.length === TYPED_CHARACTER_LENGTH && event.key !== ' ') loginText.set(event.key)
		return
	}
	if (event.key !== 'Escape') {
		if (event.key !== 'Tab') recoverLoginFocus()
		return
	}
	event.preventDefault()
	reset(loginStage() === 'forgot' || systemPhase() === 'login' ? 'form' : 'cover')
}
