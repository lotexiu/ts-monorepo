import { signal } from '@lotexiu/typescript'
import { createRunnerWorker } from './create-runner-worker'
import type { TRunLine } from './run-code'
import type { TRunnerMessage } from './runner.worker'

const LONGEST_RUN = 5000
const STOPPED: TRunLine = { kind: 'problem', text: `Interrompido depois de ${LONGEST_RUN / 1000} segundos.` }
const FAILED: TRunLine = { kind: 'problem', text: 'Este navegador não conseguiu iniciar o Worker que roda os exemplos.' }

export function createRunner(create: () => Worker = createRunnerWorker) {
	const lines = signal<readonly TRunLine[]>([])
	const running = signal(false)
	let worker: Worker | undefined
	let deadline: ReturnType<typeof setTimeout> | undefined

	function stop(): void {
		clearTimeout(deadline)
		worker?.terminate()
		worker = undefined
		running.set(false)
	}

	function finishWith(line: TRunLine): void {
		stop()
		lines.set([...lines(), line])
	}

	function run(code: string): void {
		stop()
		lines.set([])
		try {
			worker = create()
		} catch {
			finishWith(FAILED)
			return
		}
		running.set(true)
		worker.onerror = () => finishWith(FAILED)
		worker.onmessage = ({ data }: MessageEvent<TRunnerMessage>) => {
			if (data.kind === 'done') stop()
			else lines.set([...lines(), data.line])
		}
		deadline = setTimeout(() => finishWith(STOPPED), LONGEST_RUN)
		worker.postMessage(code)
	}

	return { lines, running, run, stop }
}

export type TRunner = ReturnType<typeof createRunner>
