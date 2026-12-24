const RENDER_WAIT_MILLISECONDS = 70

const origin = { x: 0, y: 0 }

export function followRevealOrigin(): () => void {
	origin.x = window.innerWidth / 2
	origin.y = window.innerHeight / 2
	const remember = (event: PointerEvent) => {
		if (!event.isTrusted) return
		origin.x = event.clientX
		origin.y = event.clientY
	}
	window.addEventListener('pointerdown', remember, { capture: true, passive: true })
	return () => window.removeEventListener('pointerdown', remember, { capture: true })
}

export function revealLook(change: () => void): void {
	if (typeof document === 'undefined' || !('startViewTransition' in document) || document.visibilityState === 'hidden' || document.documentElement.dataset.animated === 'false') {
		change()
		return
	}
	const root = document.documentElement
	const reach = Math.hypot(Math.max(origin.x, window.innerWidth - origin.x), Math.max(origin.y, window.innerHeight - origin.y))
	root.style.setProperty('--reveal-x', `${origin.x}px`)
	root.style.setProperty('--reveal-y', `${origin.y}px`)
	root.style.setProperty('--reveal-reach', `${Math.ceil(reach)}px`)
	const transition = document.startViewTransition(async () => {
		change()
		await new Promise((resolve) => setTimeout(resolve, RENDER_WAIT_MILLISECONDS))
	})
	transition.ready.catch(() => undefined)
	transition.finished.catch(() => undefined)
}
