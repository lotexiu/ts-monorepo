import { signal } from '@lotexiu/typescript'
import type { TRect } from '@lotexiu/typescript'
import type { TDeskWindow } from '../core/desk'

export type TKeyboardGesture = { readonly id: string; readonly kind: 'move' | 'resize' }

type TRunningGesture = TKeyboardGesture & { readonly managed: TDeskWindow; readonly before: TRect; readonly stop: AbortController }

let running: TRunningGesture | undefined

export const keyboardGesture = signal<TKeyboardGesture | undefined>(undefined)

export function finishKeyboardGesture(keep = true): void {
	if (running === undefined) return
	const { managed, before, stop } = running
	running = undefined
	stop.abort()
	if (!keep) managed.frame.set(before)
	keyboardGesture.set(undefined)
}

export function startKeyboardGesture(managed: TDeskWindow, kind: TKeyboardGesture['kind']): void {
	finishKeyboardGesture()
	if (managed.frame.state() !== 'normal') managed.frame.restore()
	const stop = new AbortController()
	running = { id: managed.id, kind, managed, before: managed.frame.frame(), stop }
	keyboardGesture.set({ id: managed.id, kind })
	setTimeout(() => {
		if (!stop.signal.aborted) window.addEventListener('pointerdown', () => finishKeyboardGesture(), { capture: true, signal: stop.signal })
	})
}

export function handleGestureKey(event: KeyboardEvent): boolean {
	if (running === undefined) return false
	if (event.key === 'Enter' || event.key === 'Tab') finishKeyboardGesture()
	else if (event.key === 'Escape') finishKeyboardGesture(false)
	else running.managed.frame.keydown({ key: event.key, shiftKey: event.shiftKey, ctrlKey: running.kind === 'resize' })
	return true
}
