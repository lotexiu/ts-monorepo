import { signal } from '@lotexiu/typescript'

export function createProgressiveCount(total: number, initialCount: number) {
	const count = signal(Math.min(initialCount, total))
	const start = (): (() => void) => {
		let handle = 0
		const scheduleNext = () => {
			if (count() >= total) return
			handle = requestAnimationFrame(() => {
				count.set(count() + 1)
				scheduleNext()
			})
		}
		scheduleNext()
		return () => cancelAnimationFrame(handle)
	}
	return { count, start }
}
