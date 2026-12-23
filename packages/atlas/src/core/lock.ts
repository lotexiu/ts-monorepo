import { signal } from '@lotexiu/typescript'

export const locked = signal(false)

export function lockScreen(): void {
	locked.set(true)
}

export function unlockScreen(): void {
	locked.set(false)
}
