export function createOverlay(className: string): HTMLElement {
	const layer = document.createElement('div')
	layer.className = className
	layer.setAttribute('aria-hidden', 'true')
	document.body.append(layer)
	return layer
}

export function whileOn(isOn: { (): boolean; subscribe(listener: () => void): () => void }, start: () => () => void): () => void {
	let stop: (() => void) | undefined
	const apply = () => {
		if (isOn() === (stop !== undefined)) return
		stop?.()
		stop = isOn() ? start() : undefined
	}
	apply()
	const stopFollowing = isOn.subscribe(apply)
	return () => {
		stopFollowing()
		stop?.()
	}
}
