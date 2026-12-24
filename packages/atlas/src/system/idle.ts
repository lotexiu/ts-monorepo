import { signal } from '@lotexiu/typescript'
import { isBetween, isBoolean, persistedSignal } from '../core/persisted'
import { hasPassword } from './account'
import { enterPhase, systemPhase } from './phase'

export const REST_MINUTES = { MINIMUM: 0, MAXIMUM: 30, DEFAULT: 10 } as const

const CHECK_MILLISECONDS = 5000
const MINUTE_MILLISECONDS = 60_000
const WAKE_DISTANCE = 12
const ACTIVITY_EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const

export const restMinutes = persistedSignal<number>('atlas.rest.minutes', REST_MINUTES.DEFAULT, isBetween(REST_MINUTES.MINIMUM, REST_MINUTES.MAXIMUM))
export const lockAfterRest = persistedSignal('atlas.rest.lock', true, isBoolean)
export const keepAwake = signal(false)

let lastActivity = 0
let restingFrom: { readonly x: number; readonly y: number } | undefined
let screenLock: WakeLockSentinel | undefined

async function holdScreen(): Promise<void> {
	if (!keepAwake()) {
		await screenLock?.release()
		screenLock = undefined
		return
	}
	if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
	screenLock = await navigator.wakeLock.request('screen').catch(() => undefined)
}

export function rest(): void {
	if (systemPhase() !== 'desktop') return
	restingFrom = undefined
	enterPhase('resting')
}

function wakeFromRest(event: Event): void {
	if (event instanceof PointerEvent && event.type === 'pointermove') {
		restingFrom ??= { x: event.clientX, y: event.clientY }
		if (Math.hypot(event.clientX - restingFrom.x, event.clientY - restingFrom.y) < WAKE_DISTANCE) return
	}
	event.preventDefault()
	enterPhase(lockAfterRest() && hasPassword() ? 'locked' : 'desktop')
}

export function followIdleness(): () => void {
	lastActivity = Date.now()
	const noteActivity = (event: Event) => {
		lastActivity = Date.now()
		if (systemPhase() === 'resting') wakeFromRest(event)
	}
	const check = () => {
		if (restMinutes() === 0 || keepAwake() || document.visibilityState === 'hidden') return
		if (Date.now() - lastActivity > restMinutes() * MINUTE_MILLISECONDS) rest()
	}
	const timer = setInterval(check, CHECK_MILLISECONDS)
	ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, noteActivity, { capture: true, passive: name !== 'keydown' }))
	const holdAgain = () => void holdScreen()
	document.addEventListener('visibilitychange', holdAgain)
	const stopHolding = keepAwake.subscribe(holdAgain)
	return () => {
		clearInterval(timer)
		ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, noteActivity, { capture: true }))
		document.removeEventListener('visibilitychange', holdAgain)
		stopHolding()
	}
}
