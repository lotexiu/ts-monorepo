import { Mask, PathBuilder, PositionUtils, Random, ScaleUtils, SeriesUtils, ValueNoise, Virtualizer, WindowFrameUtils, computed, signal } from '@lotexiu/typescript'
import type { TPoint } from '@lotexiu/typescript'

export type TBenchmark = { readonly id: string; readonly library: string; readonly label: string; readonly run: () => void }

const random = new Random(5)
const noise = new ValueNoise(9)
const values = Array.from({ length: 1000 }, () => random.uniform() * 100)
const curvePoints: TPoint[] = Array.from({ length: 100 }, (_, index) => ({ x: index * 4, y: random.uniform() * 100 }))
const anchor = { x: 400, y: 300, width: 80, height: 32 }
const boundary = { x: 0, y: 0, width: 1280, height: 720 }
const windowStart = { x: 100, y: 100, width: 400, height: 300 }
const windowLimits = { bounds: boundary, minimum: { width: 160, height: 96 } }
const source = signal(0)
const doubled = computed(() => source() * 2)
const virtualizer = new Virtualizer({ count: 1_000_000, itemSize: 32, viewportSize: 800 })

export const BENCHMARKS: readonly TBenchmark[] = [
	{ id: 'signal', library: 'signal', label: 'signal.set + computed', run: () => { source.set(source() + 1); doubled() } },
	{ id: 'position', library: 'PositionUtils', label: 'compute (flip + shift)', run: () => { PositionUtils.compute(anchor, { width: 200, height: 300 }, boundary, { placement: 'bottom-start', offset: 4 }) } },
	{ id: 'resize', library: 'WindowFrameUtils', label: 'resize (canto se)', run: () => { WindowFrameUtils.resize(windowStart, 'se', { x: 40, y: 25 }, windowLimits) } },
	{ id: 'virtualizer', library: 'Virtualizer', label: 'range de 1 milhão de linhas', run: () => { virtualizer.scroll(Math.floor(random.uniform() * 31_000_000)); virtualizer.items() } },
	{ id: 'ticks', library: 'ScaleUtils', label: 'ticks de eixo', run: () => { ScaleUtils.ticks(0, 137, 5) } },
	{ id: 'summary', library: 'SeriesUtils', label: 'summary de 1000 amostras', run: () => { SeriesUtils.summary(values) } },
	{ id: 'curve', library: 'PathBuilder', label: 'curve de 100 pontos', run: () => { PathBuilder.curve(curvePoints) } },
	{ id: 'noise', library: 'ValueNoise', label: 'at(x, y)', run: () => { noise.at(random.uniform() * 100, random.uniform() * 100) } },
	{ id: 'mask', library: 'Mask', label: 'apply 000.000.000-00', run: () => { Mask.apply('12345678901', '000.000.000-00') } },
	{ id: 'random', library: 'Random', label: 'uniform()', run: () => { random.uniform() } },
]

const BENCHMARK_MILLISECONDS = 100

export function measureOperationsPerSecond(benchmark: TBenchmark): number {
	benchmark.run()
	let iterations = 0
	const start = performance.now()
	let elapsed = 0
	while (elapsed < BENCHMARK_MILLISECONDS) {
		for (let batch = 0; batch < 50; batch += 1) benchmark.run()
		iterations += 50
		elapsed = performance.now() - start
	}
	return (iterations / elapsed) * 1000
}
