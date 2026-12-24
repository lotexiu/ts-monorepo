export function createRenderWorker(): Worker {
	return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
}

export function createPictureWorker(): Worker {
	return new Worker(new URL('./picture-worker.ts', import.meta.url), { type: 'module' })
}
