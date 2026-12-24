import { APP_BY_ID } from '../apps/registry'
import type { TContextAction } from '../core/context-menu'
import { desk, isPinned, openAnotherWindow, openApp, togglePinned, windowDesk, WORKSPACES } from '../core/desk'
import type { TDeskWindow } from '../core/desk'
import { panelAlignment, panelAutoHide, panelFloating } from '../core/panel'
import type { TAppDefinition } from '../core/types'
import { overviewDialog } from './overview'

export function openAppById(appId: string): void {
	const app = APP_BY_ID.get(appId)
	if (app !== undefined) openApp(app)
}

export const anotherWindowActions = (app: TAppDefinition, run = () => openAnotherWindow(app)): readonly TContextAction[] => (app.severalWindows === true ? [{ label: 'Nova janela', run }] : [])

export function windowActions(managed: TDeskWindow): readonly TContextAction[] {
	const { id, frame, data } = managed
	const alone = windowDesk.windowsIn(windowDesk.workspaceOf(id)).length === 1
	return [
		...anotherWindowActions(APP_BY_ID.get(data.app.id) ?? data.app),
		{ label: 'Minimizar', run: () => frame.minimize() },
		{ label: 'Maximizar / restaurar', run: () => { windowDesk.focus(id); frame.toggleMaximize() } },
		{ label: isPinned(id) ? 'Deixar de ficar no topo' : 'Sempre no topo', run: () => { togglePinned(id); windowDesk.focus(id) } },
		{ label: 'Encaixar à esquerda', run: () => { windowDesk.focus(id); frame.place('left') } },
		{ label: 'Encaixar à direita', run: () => { windowDesk.focus(id); frame.place('right') } },
		...WORKSPACES.filter((workspace) => workspace !== windowDesk.workspaceOf(id)).map((workspace) => ({ label: `Mover para a área ${workspace}`, run: () => windowDesk.moveToWorkspace(id, workspace) })),
		{ label: 'Minimizar as outras', disabled: alone, run: () => { windowDesk.focus(id); windowDesk.minimizeOthers(id) } },
		{ label: 'Fechar as outras', disabled: alone, run: () => { windowDesk.focus(id); windowDesk.closeOthers(id) } },
		{ label: 'Fechar', run: () => desk.close(id) },
	]
}

export function panelActions(): readonly TContextAction[] {
	const empty = windowDesk.visibleHere().length === 0
	const centered = panelAlignment() === 'center'
	return [
		{ label: 'Configurar painel…', run: () => openAppById('configuracoes') },
		{ label: 'Visão geral das janelas', run: () => overviewDialog.show() },
		{ label: 'Lado a lado', disabled: empty, run: () => windowDesk.arrange('tile') },
		{ label: 'Em cascata', disabled: empty, run: () => windowDesk.arrange('cascade') },
		{ label: 'Mostrar a área de trabalho', run: () => windowDesk.toggleDesktop() },
		{ label: panelFloating() ? 'Encostar na borda' : 'Deixar flutuante', run: () => panelFloating.set(!panelFloating()) },
		{ label: centered ? 'Alinhar ao início' : 'Centralizar', run: () => panelAlignment.set(centered ? 'start' : 'center') },
		{ label: panelAutoHide() ? 'Sempre visível' : 'Ocultar automaticamente', run: () => panelAutoHide.set(!panelAutoHide()) },
		{ label: 'Monitor de recursos', run: () => openAppById('monitor') },
	]
}
