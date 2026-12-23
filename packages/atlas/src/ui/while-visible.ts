export function whileElementVisible(element: Element, start: () => () => void): () => void {
	let stop: (() => void) | undefined
	const observer = new IntersectionObserver((entries) => {
		const visible = entries.at(-1)!.isIntersecting
		if (visible === (stop !== undefined)) return
		if (visible) {
			stop = start()
			return
		}
		stop?.()
		stop = undefined
	})
	observer.observe(element)
	return () => {
		observer.disconnect()
		stop?.()
		stop = undefined
	}
}

export function whenElementFirstVisible(element: Element, run: () => void): () => void {
	const observer = new IntersectionObserver((entries) => {
		if (!entries.at(-1)!.isIntersecting) return
		observer.disconnect()
		run()
	})
	observer.observe(element)
	return () => observer.disconnect()
}
