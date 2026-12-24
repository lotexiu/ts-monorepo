import { runCode } from './run-code'
import type { TRunLine } from './run-code'

export type TRunnerMessage = { readonly kind: 'line'; readonly line: TRunLine } | { readonly kind: 'done' }

const MOST_LINES = 400

addEventListener('message', async ({ data }: MessageEvent<string>) => {
	let written = 0
	await runCode(data, (line) => {
		written += 1
		if (written < MOST_LINES) postMessage({ kind: 'line', line } satisfies TRunnerMessage)
		else if (written === MOST_LINES) postMessage({ kind: 'line', line: { kind: 'problem', text: `Só as primeiras ${MOST_LINES} linhas aparecem.` } } satisfies TRunnerMessage)
	})
	postMessage({ kind: 'done' } satisfies TRunnerMessage)
})
