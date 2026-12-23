import { Series, signal } from '@lotexiu/typescript'
import { FRAME_SAMPLES_KEPT } from './declarations'
import { backgroundCost, effectCost } from './metrics'
import type { TCanvasReport, TCanvasThread } from '@lotexiu/dom'

export type TThreadInfo = {
	readonly id: string
	readonly label: string
	readonly role: string
	readonly program: string
	readonly kind: TCanvasThread
	readonly framesPerSecond: number
	readonly averageMilliseconds: number
	readonly messagesSent: number
}

const LAYER_LABELS: Readonly<Record<string, { label: string; role: string }>> = {
	background: { label: 'Fundo animado', role: 'Desenha o papel de parede num canvas' },
	effect: { label: 'Efeito do mouse', role: 'Simula partículas e desenha sobre as janelas' },
	benchmarks: { label: 'Benchmarks da lib', role: 'Mede as operações sem travar a interface' },
}

export const threads = signal<Readonly<Record<string, TThreadInfo>>>({})
export const threadCosts = new Map<string, Series>()

export function threadCostOf(id: string): Series {
	let series = threadCosts.get(id)
	if (series === undefined) {
		series = new Series(FRAME_SAMPLES_KEPT)
		threadCosts.set(id, series)
	}
	return series
}

export const reportRender = {
	start: (id: string, program: string, kind: TCanvasThread): void => {
		const description = LAYER_LABELS[id] ?? { label: id, role: '' }
		threadCostOf(id).clear()
		threads.update((current) => ({ ...current, [id]: { id, program, kind, framesPerSecond: 0, averageMilliseconds: 0, messagesSent: 0, ...description } }))
	},
	cost: (id: string, report: TCanvasReport): void => {
		const series = id === 'effect' ? effectCost : id === 'background' ? backgroundCost : undefined
		series?.push(report.milliseconds)
		threadCostOf(id).push(report.milliseconds)
		threads.update((current) => {
			const existing = current[id]
			return existing === undefined ? current : { ...current, [id]: { ...existing, framesPerSecond: report.framesPerSecond, averageMilliseconds: report.milliseconds, messagesSent: report.messagesSent } }
		})
	},
	stop: (id: string): void => {
		threads.update((current) => Object.fromEntries(Object.entries(current).filter(([threadId]) => threadId !== id)))
	},
}
