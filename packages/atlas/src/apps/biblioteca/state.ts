import { computed, signal } from '@lotexiu/typescript'
import { openApp } from '../../core/desk'
import { highlight } from '../criador/highlight'
import { APP_BY_ID, appList } from '../registry'
import { EXAMPLE_BY_NAME, EXAMPLES } from './examples'
import { appsUsing, groupsMatching, PART_BY_NAME } from './parts'
import type { TLibraryPart } from './parts'
import { createRunner } from './runner'

const FIRST_PART = EXAMPLES[0].name

export const currentPart = signal(FIRST_PART)

export function openLibraryPart(name: string): void {
	currentPart.set(name)
	const library = APP_BY_ID.get('biblioteca')
	if (library !== undefined) openApp(library)
}

export function createLibraryPage() {
	const query = signal('')
	const part = computed((): TLibraryPart => PART_BY_NAME.get(currentPart()) ?? PART_BY_NAME.get(FIRST_PART)!)
	const original = computed(() => EXAMPLE_BY_NAME.get(part().name)?.code)
	const edited = signal<{ readonly name: string; readonly code: string } | undefined>(undefined)
	const code = computed(() => {
		const current = edited()
		return current?.name === part().name ? current.code : (original() ?? '')
	})
	const runner = createRunner()
	const run = () => runner.run(code())
	return {
		query,
		part,
		code,
		run,
		lines: runner.lines,
		running: runner.running,
		stop: runner.stop,
		groups: computed(() => groupsMatching(query())),
		segments: computed(() => highlight(code()).segments),
		usedBy: computed(() => appsUsing(appList(), part().name)),
		isEdited: computed(() => original() !== undefined && code() !== original()),
		edit: (next: string) => edited.set({ name: part().name, code: next }),
		restore: () => {
			edited.set(undefined)
			run()
		},
		keydown: (event: KeyboardEvent) => {
			if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
			event.preventDefault()
			run()
		},
		start: (list: HTMLElement): (() => void) => {
			const runCurrent = () => (original() === undefined ? (runner.stop(), runner.lines.set([])) : run())
			const revealCurrent = () => requestAnimationFrame(() => list.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' }))
			const showCurrent = () => {
				runCurrent()
				revealCurrent()
			}
			showCurrent()
			const unsubscribe = part.subscribe(showCurrent)
			return () => {
				unsubscribe()
				runner.stop()
			}
		},
	}
}

export type TLibraryPage = ReturnType<typeof createLibraryPage>
