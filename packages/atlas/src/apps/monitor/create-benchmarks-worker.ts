export function createBenchmarksWorker(): Worker {
	return new Worker(new URL('./benchmarks.worker.ts', import.meta.url), { type: 'module' })
}
