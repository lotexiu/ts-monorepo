import { signal } from '@lotexiu/typescript'
import type { TSnapZone } from '@lotexiu/typescript'
import { APP_BY_ID } from '../apps/registry'
import type { TContextAction } from '../core/context-menu'
import { desk, isPinned, openAnotherWindow, openApp, togglePinned, windowDesk, WORKSPACES } from '../core/desk'
import type { TDeskWindow } from '../core/desk'
import { panelAlignment, panelAutoHide, panelFloating } from '../core/panel'
import type { TAppDefinition } from '../core/types'
import { startKeyboardGesture } from './keyboard-gesture'
import { overviewDialog } from './overview'

const SPOTLIGHT_MILLISECONDS = 1400

export function openAppById(appId: string): void {
	const app = APP_BY_ID.get(appId)
	if (app !== undefined) openApp(app)
}

export const anotherWindowActions = (app: TAppDefinition, run = () => openAnotherWindow(app)): readonly TContextAction[] => (app.severalWindows === true ? [{ label: 'Nova janela', run }] : [])

export const settingsTarget = signal<string | undefined>(undefined)

export function openSettings(card: string): void {
	settingsTarget.set(card)
	openAppById('configuracoes')
}

export function revealSettingsTarget(page: HTMLElement): () => void {
	const reveal = () => {
		const card = settingsTarget()
		if (card === undefined) return
		settingsTarget.set(undefined)
		const element = page.querySelector<HTMLElement>(`[data-settings="${card}"]`)
		element?.scrollIntoView({ block: 'center' })
		element?.animate({ outline: ['3px solid var(--accent)', '3px solid transparent'] }, { duration: SPOTLIGHT_MILLISECONDS, easing: 'ease-in' })
	}
	const frame = requestAnimationFrame(reveal)
	const stop = settingsTarget.subscribe(() => requestAnimationFrame(reveal))
	return () => {
		cancelAnimationFrame(frame)
		stop()
	}
}

const SNAP_LABELS: readonly (readonly [zone: TSnapZone, label: string])[] = [['left', 'Metade esquerda'], ['right', 'Metade direita'], ['top-left', 'Canto superior esquerdo'], ['top-right', 'Canto superior direito'], ['bottom-left', 'Canto inferior esquerdo'], ['bottom-right', 'Canto inferior direito']]

export function windowActions(managed: TDeskWindow): readonly TContextAction[] {
	const { id, frame, data } = managed
	const alone = windowDesk.windowsIn(windowDesk.workspaceOf(id)).length === 1
	const afterFocus = (run: () => void) => () => {
		windowDesk.focus(id)
		run()
	}
	return [
		...anotherWindowActions(APP_BY_ID.get(data.app.id) ?? data.app),
		{ label: 'Minimizar', run: () => frame.minimize() },
		{ label: 'Maximizada', checked: frame.state() === 'maximized', run: afterFocus(frame.toggleMaximize) },
		{ label: 'Sempre no topo', checked: isPinned(id), run: afterFocus(() => togglePinned(id)) },
		{ label: 'Encaixar', separated: true, items: SNAP_LABELS.map(([zone, label]) => ({ label, checked: frame.zone() === zone, run: afterFocus(() => frame.place(zone)) })) },
		{ label: 'Mover para a área', items: WORKSPACES.map((workspace) => ({ label: `Área ${workspace}`, checked: workspace === windowDesk.workspaceOf(id), run: () => windowDesk.moveToWorkspace(id, workspace) })) },
		{ label: 'Pelo teclado', items: [{ label: 'Mover', run: afterFocus(() => startKeyboardGesture(managed, 'move')) }, { label: 'Redimensionar', run: afterFocus(() => startKeyboardGesture(managed, 'resize')) }] },
		{ label: 'Outras janelas', disabled: alone, items: [{ label: 'Minimizar', run: afterFocus(() => windowDesk.minimizeOthers(id)) }, { label: 'Fechar', run: afterFocus(() => windowDesk.closeOthers(id)) }] },
		{ label: 'Fechar', separated: true, run: () => desk.close(id) },
	]
}

export function panelActions(): readonly TContextAction[] {
	const empty = windowDesk.visibleHere().length === 0
	const centered = panelAlignment() === 'center'
	return [
		{
			label: 'Janelas',
			items: [
				{ label: 'Visão geral', run: () => overviewDialog.show() },
				{ label: 'Lado a lado', disabled: empty, run: () => windowDesk.arrange('tile') },
				{ label: 'Em cascata', disabled: empty, run: () => windowDesk.arrange('cascade') },
			],
		},
		{ label: 'Mostrar a área de trabalho', run: () => windowDesk.toggleDesktop() },
		{
			label: 'Painel',
			separated: true,
			items: [
				{ label: 'Flutuante', checked: panelFloating(), run: () => panelFloating.set(!panelFloating()) },
				{ label: 'Centralizado', checked: centered, run: () => panelAlignment.set(centered ? 'start' : 'center') },
				{ label: 'Ocultar sozinho', checked: panelAutoHide(), run: () => panelAutoHide.set(!panelAutoHide()) },
				{ label: 'Mais opções…', separated: true, run: () => openSettings('panel') },
			],
		},
		{ label: 'Monitor de recursos', run: () => openAppById('monitor') },
	]
}
