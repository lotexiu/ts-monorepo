import { computeTerrainPixels } from './terrain'

type TTerrainRequest = { readonly seed: number; readonly resolve: (pixels: Uint8ClampedArray<ArrayBuffer> | null) => void }

let worker: Worker | undefined
let running: TTerrainRequest | undefined
let waiting: TTerrainRequest | undefined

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
	if (running !== undefined || waiting === undefined) return
	running = waiting
	waiting = undefined
	if (typeof Worker === 'undefined') {
		setTimeout(() => finishRunning(computeTerrainPixels(running!.seed)))
		return
	}
	worker ??= createWorker()
	worker.postMessage(running.seed)
}

export function generateTerrain(seed: number): Promise<Uint8ClampedArray<ArrayBuffer> | null> {
	return new Promise((resolve) => {
		waiting?.resolve(null)
		waiting = { seed, resolve }
		dispatchWaiting()
	})
}
