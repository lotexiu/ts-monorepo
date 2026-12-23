import { recordRender } from './profiles'

const OBSERVED_CHANGES: MutationObserverInit = { subtree: true, childList: true, attributes: true, characterData: true }

export function observeWindowUpdates(element: HTMLElement, appIdentifier: string): () => void {
	const measure = () => {
		const start = performance.now()
		element.getBoundingClientRect()
		recordRender(appIdentifier, performance.now() - start)
	}
	const observer = new MutationObserver(measure)
	measure()
	observer.observe(element, OBSERVED_CHANGES)
	return () => observer.disconnect()
}
