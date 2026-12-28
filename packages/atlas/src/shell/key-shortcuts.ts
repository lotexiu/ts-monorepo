import { computed, Dialog, Keymap, KeymapUtils, LayerStack, signal, StringUtils } from '@lotexiu/typescript'
import type { TKeymapProblem } from '@lotexiu/typescript'
import { APP_BY_ID } from '../apps/registry'
import { customBindings, keyLabels, STANDARD_KEYS } from '../core/key-bindings'
import { desk, windowDesk, windowSwitcher, WORKSPACES } from '../core/desk'
import { locked } from '../system/phase'
import { openAppById } from './actions'
import { startKeyboardGesture } from './keyboard-gesture'
import type { TKeyboardGesture } from './keyboard-gesture'
import { launcherDialog, openLauncher } from './launcher'
import { overviewDialog } from './overview'
import { POWER_ACTIONS, SYSTEM_ACTIONS } from './system-actions'

type TKeyAction = { readonly id: string; readonly title: string; readonly run: () => void; readonly dialog?: Dialog }

type TKeyActionGroup = { readonly title: string; readonly actions: readonly TKeyAction[] }

type TFixedGroup = { readonly title: string; readonly rows: readonly (readonly [title: string, ...combinations: string[]])[] }

export type TKeyRow = { readonly id: string; readonly title: string; readonly combinations: readonly (readonly string[])[]; readonly editable: boolean; readonly changed: boolean }

export type TKeyGroup = { readonly title: string; readonly rows: readonly TKeyRow[] }

const TEXT_SELECTOR = 'input, textarea, [contenteditable]'
const optionKeyTypesText = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac OS X')
const BROWSER_COMBINATIONS: readonly string[] = ['Ctrl T', 'Ctrl N', 'Ctrl W', 'Ctrl Shift T', 'Ctrl Shift N', 'Ctrl Shift W', 'Ctrl Tab', 'Ctrl Shift Tab', 'Alt F4', 'Alt Tab', 'Alt Shift Tab', 'Ctrl R', 'F5', 'F11', 'F12']
const EDITING_COMBINATIONS: readonly string[] = ['Ctrl A', 'Ctrl C', 'Ctrl V', 'Ctrl X', 'Ctrl Z', 'Ctrl Y', 'Ctrl Shift Z', 'Ctrl ArrowLeft', 'Ctrl ArrowRight', 'Ctrl ArrowUp', 'Ctrl ArrowDown', 'Ctrl Backspace', 'Ctrl Delete']

export const keysDialog = new Dialog({ described: false })
export const keyQuery = signal('')
export const recordingAction = signal<string | undefined>(undefined)
export const keyProblem = signal<string | undefined>(undefined)

export function openKeysGuide(): void {
	keyQuery.set('')
	stopRecording()
	keysDialog.show()
}

const powerIds = new Set(POWER_ACTIONS.map((action) => action.id))

const fromSystem = (accept: (id: string) => boolean): readonly TKeyAction[] => SYSTEM_ACTIONS.filter((action) => accept(action.id)).map((action) => (action.id === 'overview' ? { ...action, dialog: overviewDialog } : action))

const WINDOW_ACTION_IDS: readonly string[] = ['overview', 'desktop', 'tile', 'cascade']

const openerOf = (appId: string): TKeyAction => ({
	id: `app-${appId}`,
	get title() {
		return `Abrir ${APP_BY_ID.get(appId)?.title ?? appId}`
	},
	run: () => openAppById(appId),
})

const ACTION_GROUPS: readonly TKeyActionGroup[] = [
	{
		title: 'Sistema',
		actions: [
			{ id: 'launcher', title: 'Procurar em tudo', run: openLauncher, dialog: launcherDialog },
			{ id: 'keys', title: 'Mostrar os atalhos de teclado', run: openKeysGuide, dialog: keysDialog },
			...fromSystem((id) => !powerIds.has(id) && !WINDOW_ACTION_IDS.includes(id) && id !== 'keys'),
		],
	},
	{ title: 'Aplicativos', actions: ['arquivos', 'terminal', 'configuracoes', 'acessibilidade', 'navegador', 'bloco-de-notas', 'calculadora', 'monitor', 'temas'].map(openerOf) },
	{
		title: 'Janelas e áreas',
		actions: [
			...fromSystem((id) => WINDOW_ACTION_IDS.includes(id)),
			{ id: 'move-window', title: 'Mover a janela com as setas', run: () => startOnActive('move') },
			{ id: 'resize-window', title: 'Redimensionar a janela com as setas', run: () => startOnActive('resize') },
			{ id: 'close-window', title: 'Fechar a janela ativa', run: closeActiveWindow },
			...WORKSPACES.map((workspace) => ({ id: `workspace-${workspace}`, title: `Ir para a área ${workspace}`, run: () => windowDesk.workspace.set(workspace) })),
		],
	},
	{ title: 'Energia', actions: fromSystem((id) => powerIds.has(id)) },
]

const FIXED_GROUPS: readonly TFixedGroup[] = [
	{
		title: 'Janela ativa',
		rows: [
			['Alternar entre as janelas (segure Alt e solte na escolhida)', 'Alt Q', 'Alt Shift Q'],
			['Encaixar na metade esquerda ou direita', 'Alt ArrowLeft', 'Alt ArrowRight'],
			['Maximizar, ou subir para um quarto', 'Alt ArrowUp'],
			['Desfazer o encaixe ou minimizar', 'Alt ArrowDown'],
			['Mudar o lugar do botão na barra de tarefas', 'Alt Shift ArrowLeft', 'Alt Shift ArrowRight'],
			['Fechar menu, diálogo ou lista', 'Escape'],
		],
	},
	{
		title: 'Área de trabalho',
		rows: [
			['Escolher outro ícone', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
			['Abrir', 'Enter'],
			['Renomear', 'F2'],
			['Remover o atalho ou mandar o arquivo para a lixeira', 'Delete'],
			['Selecionar todos', 'Ctrl A'],
		],
	},
	{
		title: 'Arquivos',
		rows: [
			['Escolher outro item', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
			['Abrir', 'Enter'],
			['Renomear', 'F2'],
			['Mandar para a lixeira', 'Delete'],
			['Subir uma pasta', 'Backspace'],
			['Voltar à pasta anterior', 'Shift Backspace'],
			['Copiar, recortar e colar', 'Ctrl C', 'Ctrl X', 'Ctrl V'],
			['Selecionar todos', 'Ctrl A'],
		],
	},
	{
		title: 'Imagens',
		rows: [
			['Imagem anterior ou próxima', 'ArrowLeft', 'ArrowRight'],
			['O mesmo, com a imagem ampliada', 'PageUp', 'PageDown'],
			['Girar para um lado ou para o outro', 'R', 'Shift R'],
			['Mandar para a lixeira', 'Delete'],
		],
	},
	{
		title: 'Terminal e Calculadora',
		rows: [
			['Terminal: comandos anteriores', 'ArrowUp', 'ArrowDown'],
			['Terminal: completar o nome', 'Tab'],
			['Terminal: limpar a tela', 'Ctrl L'],
			['Calculadora: resolver', 'Enter'],
			['Calculadora: apagar tudo', 'Escape'],
		],
	},
]

const ACTIONS: readonly TKeyAction[] = ACTION_GROUPS.flatMap((group) => group.actions)

const ACTION_BY_ID = new Map(ACTIONS.map((action) => [action.id, action]))

const fixedOwnerOf = (combination: string): string | undefined => FIXED_GROUPS[0].rows.find(([, ...combinations]) => combinations.some((fixed) => KeymapUtils.normalize(fixed) === combination))?.[0]

const keymap = new Keymap<string>({
	actions: Object.fromEntries(ACTIONS.map((action) => [action.id, { keys: STANDARD_KEYS[action.id], run: () => perform(action) }])),
	bindings: customBindings,
	reserved: [...BROWSER_COMBINATIONS, ...EDITING_COMBINATIONS],
})

export const restoreKeys = (): void => keymap.restore()

const plain = (text: string): string => StringUtils.noAccent(text).toLowerCase()

const searchTextOf = (group: string, row: TKeyRow): string => plain(`${group} ${row.title} ${row.combinations.map((keys) => `${keys.join(' ')} ${keys.join('+')}`).join(' ')}`)

const allGroups = computed<readonly TKeyGroup[]>(() => [
	...ACTION_GROUPS.map((group) => ({
		title: group.title,
		rows: group.actions.map((action): TKeyRow => ({ id: action.id, title: action.title, combinations: keymap.combinationOf(action.id) === '' ? [] : [keyLabels(keymap.combinationOf(action.id))], editable: true, changed: keymap.isChanged(action.id) })),
	})),
	...FIXED_GROUPS.map((group) => ({
		title: group.title,
		rows: group.rows.map(([title, ...combinations]): TKeyRow => ({ id: `${group.title}:${title}`, title, combinations: combinations.map(keyLabels), editable: false, changed: false })),
	})),
])

export const shownKeyGroups = computed<readonly TKeyGroup[]>(() => {
	const words = plain(keyQuery()).split(/\s+/).filter((word) => word !== '')
	return allGroups()
		.map((group) => ({ ...group, rows: group.rows.filter((row) => words.every((word) => searchTextOf(group.title, row).includes(word))) }))
		.filter((group) => group.rows.length > 0)
})

export function startRecording(actionId: string): void {
	keyProblem.set(undefined)
	recordingAction.set(recordingAction() === actionId ? undefined : actionId)
}

export function stopRecording(): void {
	recordingAction.set(undefined)
	keyProblem.set(undefined)
}

export function leaveKeysGuide(): void {
	stopRecording()
	keyQuery.set('')
}

function describeProblem(problem: TKeymapProblem<string>, combination: string): string {
	if (problem.reason === 'taken') return `Já é usada em “${ACTION_BY_ID.get(problem.by)?.title ?? problem.by}”. Tente outra.`
	if (problem.reason === 'incomplete') return 'Junte Ctrl ou Alt, ou use uma tecla de função.'
	return EDITING_COMBINATIONS.map(KeymapUtils.normalize).includes(combination) ? 'Essa combinação serve para editar texto. Tente outra.' : 'O navegador ou o sistema fica com essa combinação. Tente outra.'
}

function tryBinding(actionId: string, combination: string): string | undefined {
	const owner = fixedOwnerOf(combination)
	if (owner !== undefined) return `Já é usada em “${owner}”. Tente outra.`
	const problem = keymap.bind(actionId, combination)
	return problem === undefined ? undefined : describeProblem(problem, combination)
}

function record(event: KeyboardEvent, actionId: string): void {
	if (event.key === 'Escape') return stopRecording()
	const combination = KeymapUtils.combination(event)
	if (combination === undefined) return
	const removing = combination === 'Backspace' || combination === 'Delete'
	if (removing) keymap.unbind(actionId)
	keyProblem.set(removing ? undefined : tryBinding(actionId, combination))
	if (keyProblem() === undefined) recordingAction.set(undefined)
}

function startOnActive(kind: TKeyboardGesture['kind']): void {
	const active = windowDesk.active()
	if (active !== undefined) startKeyboardGesture(active, kind)
}

function closeActiveWindow(): void {
	const active = windowDesk.active()
	if (active !== undefined) desk.close(active.id)
}

const isCovered = (ownDialog: Dialog | undefined): boolean => [...document.querySelectorAll('[aria-modal="true"]')].some((element) => element.id !== ownDialog?.contentId)

function closePopups(): void {
	for (const _layer of LayerStack.shared.layers()) document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
}

function perform({ dialog, run }: TKeyAction): void {
	if (dialog?.value() === true) return dialog.hide()
	if (isCovered(dialog)) return
	closePopups()
	run()
}

export function installKeyShortcuts(): () => void {
	const handleKey = (event: KeyboardEvent) => {
		if (locked() || windowSwitcher.open()) return
		const recording = recordingAction()
		const action = keymap.actionFor(event)
		const typesText = optionKeyTypesText && event.altKey && !event.ctrlKey && !event.metaKey && event.target instanceof Element && event.target.closest(TEXT_SELECTOR) !== null
		if (recording === undefined && (action === undefined || typesText)) return
		event.stopImmediatePropagation()
		if (recording === undefined) {
			keymap.keydown(event)
			return
		}
		event.preventDefault()
		if (!event.repeat) record(event, recording)
	}
	const stopFollowing = keysDialog.value.subscribe(leaveKeysGuide)
	window.addEventListener('keydown', handleKey, true)
	window.addEventListener('blur', stopRecording)
	return () => {
		stopFollowing()
		window.removeEventListener('keydown', handleKey, true)
		window.removeEventListener('blur', stopRecording)
	}
}
