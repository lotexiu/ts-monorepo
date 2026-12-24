import { computed, Dialog, signal, StringUtils } from '@lotexiu/typescript'
import { openEntry } from '../apps/arquivos/open'
import { evaluate, formatResult, isCalculation, plainResult, tryEvaluate } from '../apps/calculadora/evaluate'
import { appList } from '../apps/registry'
import { openApp } from '../core/desk'
import { notify } from '../core/notifications'
import { entries } from '../system/files/store'
import { iconOf, pathOf, searchEntries } from '../system/files/tree'
import { locked } from '../system/phase'
import { selectStyle, styleInfos } from '../themes/engine'
import { SYSTEM_ACTIONS } from './system-actions'

export type TLauncherResult = { readonly id: string; readonly kind: string; readonly title: string; readonly detail: string; readonly icon: string; readonly run: () => void }

type TCandidate = TLauncherResult & { readonly words: string }

const RESULTS_SHOWN = 8
const INITIAL_APPS: readonly string[] = ['arquivos', 'navegador', 'bloco-de-notas', 'camera', 'terminal', 'temas', 'configuracoes']
const LAUNCHER_KEY = 'KeyK'
const TITLE_START = 3
const TITLE_WORD = 2
const TITLE_ANYWHERE = 1

const plain = (text: string): string => StringUtils.noAccent(text).toLowerCase()

export const launcherDialog = new Dialog({})
export const launcherQuery = signal('')
export const launcherIndex = signal(0)

const candidates = computed<readonly TCandidate[]>(() => [
	...appList().map((app) => ({ id: `app:${app.id}`, kind: 'Aplicativo', title: app.title, detail: app.summary, icon: app.icon, words: app.libraries.join(' '), run: () => openApp(app) })),
	...SYSTEM_ACTIONS.map((action) => ({ id: `action:${action.id}`, kind: 'Ação', title: action.title, detail: 'Ação do sistema', icon: action.icon, words: action.words, run: action.run })),
	...styleInfos.map((style) => ({ id: `style:${style.id}`, kind: 'Tema', title: style.label, detail: style.description, icon: 'Palette', words: 'tema estilo visual', run: () => selectStyle(style.id) })),
])

export function matchScore(title: string, others: string, query: string): number {
	const words = plain(query).split(/\s+/).filter((word) => word !== '')
	const plainTitle = plain(title)
	const everything = `${plainTitle} ${plain(others)}`
	if (words.length === 0 || !words.every((word) => everything.includes(word))) return -1
	return words.reduce((score, word) => {
		if (plainTitle.startsWith(word)) return score + TITLE_START
		if (plainTitle.includes(` ${word}`)) return score + TITLE_WORD
		return score + (plainTitle.includes(word) ? TITLE_ANYWHERE : 0)
	}, 0)
}

function calculationResult(query: string): readonly TLauncherResult[] {
	const result = isCalculation(query) ? tryEvaluate(query) : undefined
	if (result === undefined) return []
	return [{ id: 'calculation', kind: 'Cálculo', title: formatResult(result), detail: 'Enter copia o resultado', icon: 'Calculator', run: () => void copyResult(query) }]
}

async function copyResult(query: string): Promise<void> {
	const text = plainResult(evaluate(query))
	try {
		await navigator.clipboard.writeText(text)
		notify('Resultado copiado', text)
	} catch {
		notify('Resultado', text)
	}
}

export const launcherResults = computed<readonly TLauncherResult[]>(() => {
	const query = launcherQuery().trim()
	if (query === '') return INITIAL_APPS.flatMap((id) => candidates().filter((candidate) => candidate.id === `app:${id}`))
	const files = searchEntries(entries(), query).map((entry) => ({ id: `file:${entry.id}`, kind: entry.kind === 'folder' ? 'Pasta' : 'Arquivo', title: entry.name, detail: pathOf(entries(), entry.id), icon: iconOf(entry), words: '', run: () => openEntry(entry.id) }))
	const found = [...candidates(), ...files]
		.map((candidate) => ({ candidate, score: matchScore(candidate.title, `${candidate.words} ${candidate.detail}`, query) }))
		.filter(({ score }) => score >= 0)
		.sort((left, right) => right.score - left.score)
		.map(({ candidate }) => candidate)
	return [...calculationResult(query), ...found].slice(0, RESULTS_SHOWN)
})

export const launcherActive = computed(() => Math.min(launcherIndex(), launcherResults().length - 1))

export function openLauncher(): void {
	launcherQuery.set('')
	launcherIndex.set(0)
	launcherDialog.show()
}

export function searchLauncher(text: string): void {
	launcherQuery.set(text)
	launcherIndex.set(0)
}

export function runLauncherResult(result: TLauncherResult | undefined): void {
	if (result === undefined) return
	launcherDialog.hide()
	result.run()
}

export function handleLauncherKey(event: KeyboardEvent): void {
	const count = launcherResults().length
	const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
	if (event.key === 'Enter') runLauncherResult(launcherResults()[launcherActive()])
	else if (step !== undefined && count > 0) launcherIndex.set((launcherActive() + step + count) % count)
	else return
	event.preventDefault()
	event.stopPropagation()
}

export function installLauncherKeys(): () => void {
	const handleKey = (event: KeyboardEvent) => {
		if (event.code !== LAUNCHER_KEY || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || locked()) return
		event.preventDefault()
		event.stopPropagation()
		if (launcherDialog.value()) launcherDialog.hide()
		else if (document.querySelector('[aria-modal="true"]') === null) openLauncher()
	}
	window.addEventListener('keydown', handleKey, true)
	return () => window.removeEventListener('keydown', handleKey, true)
}
