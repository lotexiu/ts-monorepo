import { computed, IdUtils, signal } from '@lotexiu/typescript'
import { account } from '../../system/account'
import { entries, entryOf } from '../../system/files/store'
import { isTrashed, pathOf, ROOT } from '../../system/files/tree'
import { completeCommand, runCommand } from './commands'

export type TTerminalLine = { readonly id: string; readonly kind: 'input' | 'output' | 'error'; readonly prompt?: string; readonly text: string }

const LINES_KEPT = 400
const HISTORY_KEPT = 100

const line = (kind: TTerminalLine['kind'], text: string, prompt?: string): TTerminalLine => ({ id: IdUtils.short(), kind, text, prompt })

const started = Date.now()

export const terminalLines = signal<readonly TTerminalLine[]>([line('output', 'Terminal do Atlas. Digite ajuda para ver os comandos.')])
export const terminalInput = signal('')
export const terminalBusy = signal(false)

const history = signal<readonly string[]>([])
const historyPosition = signal(0)
const chosenFolder = signal(ROOT)

const folder = computed(() => (entryOf(chosenFolder()) === undefined || isTrashed(entries(), chosenFolder()) ? ROOT : chosenFolder()))

export const terminalPrompt = computed(() => `${account().name.toLowerCase().replaceAll(' ', '-')}@atlas:${folder() === ROOT ? '~' : `~${pathOf(entries(), folder())}`}$`)

function print(...lines: readonly TTerminalLine[]): void {
	terminalLines.set([...terminalLines(), ...lines].slice(-LINES_KEPT))
}

export async function submitTerminal(): Promise<void> {
	if (terminalBusy()) return
	const text = terminalInput().trim()
	print(line('input', text, terminalPrompt()))
	terminalInput.set('')
	if (text === '') return
	history.set([...history(), text].slice(-HISTORY_KEPT))
	historyPosition.set(history().length)
	terminalBusy.set(true)
	try {
		const result = await runCommand(text, { folder: folder(), history: history(), started })
		if (result.clear === true) terminalLines.set([])
		if (result.folder !== undefined) chosenFolder.set(result.folder)
		if (result.output !== undefined && result.output !== '') print(line('output', result.output))
	} catch (error) {
		print(line('error', error instanceof Error ? error.message : 'Algo deu errado'))
	} finally {
		terminalBusy.set(false)
	}
}

function recall(step: number): void {
	const position = Math.min(history().length, Math.max(0, historyPosition() + step))
	historyPosition.set(position)
	terminalInput.set(history()[position] ?? '')
}

export function handleTerminalKey(event: KeyboardEvent): void {
	const actions: Readonly<Record<string, () => void>> = {
		Enter: () => void submitTerminal(),
		ArrowUp: () => recall(-1),
		ArrowDown: () => recall(1),
		Tab: () => terminalInput.set(completeCommand(terminalInput(), folder())),
	}
	const clearing = event.ctrlKey && event.key.toLowerCase() === 'l'
	const action = clearing ? () => terminalLines.set([]) : event.ctrlKey || event.altKey || event.shiftKey ? undefined : actions[event.key]
	if (action === undefined || (event.key === 'Tab' && terminalInput() === '')) return
	event.preventDefault()
	action()
}
