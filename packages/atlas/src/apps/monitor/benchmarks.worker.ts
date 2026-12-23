import { BENCHMARKS, measureOperationsPerSecond } from './benchmarks'

export type TBenchmarkMessage = { readonly kind: 'result'; readonly id: string; readonly rate: number } | { readonly kind: 'done' }

addEventListener('message', () => {
	for (const benchmark of BENCHMARKS) postMessage({ kind: 'result', id: benchmark.id, rate: measureOperationsPerSecond(benchmark) } satisfies TBenchmarkMessage)
	postMessage({ kind: 'done' } satisfies TBenchmarkMessage)
})
