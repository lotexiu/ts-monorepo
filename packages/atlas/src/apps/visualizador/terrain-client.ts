import { computeTerrainPixels } from './terrain'

type TTerrainRequester = (seed: number) => Promise<Uint8ClampedArray<ArrayBuffer> | null>
type TTerrainRequest = { readonly seed: number; readonly resolve: (pixels: Uint8ClampedArray<ArrayBuffer> | null) => void }

let worker: Worker | undefined
let running: TTerrainRequest | undefined
const waiting = new Map<TTerrainRequester, TTerrainRequest>()

function finishRunning(pixels: Uint8ClampedArray<ArrayBuffer>): void {
	const finished = running!
	running = undefined
	finished.resolve(pixels)
	dispatchWaiting()
}

function createWorker(): Worker {
	const created = new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' })
	created.onmessage = (event: MessageEvent<ArrayBuffer>) => finishRunning(new Uint8ClampedArray(event.data))
	created.onerror = () => {
		created.terminate()
		worker = undefined
		finishRunning(computeTerrainPixels(running!.seed))
	}
	return created
}

function dispatchWaiting(): void {
	const next = waiting.entries().next().value
	if (running !== undefined || next === undefined) return
	running = next[1]
	waiting.delete(next[0])
	if (typeof Worker === 'undefined') {
		setTimeout(() => finishRunning(computeTerrainPixels(running!.seed)))
		return
	}
	worker ??= createWorker()
	worker.postMessage(running.seed)
}

export function createTerrainRequester(): TTerrainRequester {
	const requester: TTerrainRequester = (seed) =>
		new Promise((resolve) => {
			waiting.get(requester)?.resolve(null)
			waiting.set(requester, { seed, resolve })
			dispatchWaiting()
		})
	return requester
}
