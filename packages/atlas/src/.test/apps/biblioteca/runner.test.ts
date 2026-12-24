import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRunner } from '../../../apps/biblioteca/runner'

class WorkerDouble {
	onmessage?: (event: { data: unknown }) => void
	onerror?: () => void
	readonly posted: unknown[] = []
	terminated = false
	postMessage(message: unknown): void {
		this.posted.push(message)
	}
	terminate(): void {
		this.terminated = true
	}
	write(text: string): void {
		this.onmessage?.({ data: { kind: 'line', line: { kind: 'text', text } } })
	}
}

describe('executor dos exemplos', () => {
	const workers: WorkerDouble[] = []
	const createWorker = () => {
		const worker = new WorkerDouble()
		workers.push(worker)
		return worker as unknown as Worker
	}

	beforeEach(() => {
		vi.useFakeTimers()
		workers.length = 0
	})
	afterEach(() => vi.useRealTimers())

	it('junta as linhas e desliga o Worker no fim', () => {
		const runner = createRunner(createWorker)
		runner.run('codigo')
		workers[0].write('um')
		workers[0].write('dois')
		expect([runner.running(), runner.lines().map((line) => line.text)]).toEqual([true, ['um', 'dois']])
		workers[0].onmessage?.({ data: { kind: 'done' } })
		expect([runner.running(), workers[0].terminated, workers[0].posted]).toEqual([false, true, ['codigo']])
	})

	it('interrompe o que não termina', () => {
		const runner = createRunner(createWorker)
		runner.run('while (true) {}')
		vi.advanceTimersByTime(5000)
		expect([runner.running(), workers[0].terminated, runner.lines().at(-1)?.kind]).toEqual([false, true, 'problem'])
	})

	it('rodar de novo descarta a vez anterior', () => {
		const runner = createRunner(createWorker)
		runner.run('primeiro')
		workers[0].write('velho')
		runner.run('segundo')
		expect([workers[0].terminated, runner.lines()]).toEqual([true, []])
	})

	it('avisa quando o Worker não abre', () => {
		const runner = createRunner(() => {
			throw new Error('sem Worker')
		})
		runner.run('codigo')
		expect([runner.running(), runner.lines().length]).toEqual([false, 1])
	})
})
