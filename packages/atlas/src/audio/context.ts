let shared: AudioContext | undefined

const pageWasTouched = (): boolean => navigator.userActivation?.hasBeenActive ?? true

export function audioContext(): AudioContext | undefined {
	if (typeof AudioContext === 'undefined' || !pageWasTouched()) return undefined
	shared ??= new AudioContext()
	if (shared.state === 'suspended' && document.visibilityState === 'visible') void shared.resume()
	return shared
}
