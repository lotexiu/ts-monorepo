import { Dialog } from '@lotexiu/typescript'
import { windowDesk } from '../core/desk'
import { focusWindow } from './window-element'

export const overviewDialog = new Dialog({})

export function chooseFromOverview(id: string): void {
	overviewDialog.hide()
	focusWindow(id)
}

export function openWorkspaceFromOverview(workspace: string): void {
	overviewDialog.hide()
	windowDesk.workspace.set(workspace)
}
