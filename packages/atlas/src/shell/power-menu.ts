import { openContextMenu } from '../core/context-menu'
import { POWER_ACTIONS } from './system-actions'

export function openPowerMenu(event: MouseEvent, beforeRun?: () => void): void {
	const target = event.target as Element
	const { left, top } = (target.closest('button') ?? target).getBoundingClientRect()
	const actions = POWER_ACTIONS.map((action) => ({ label: action.title, run: () => { beforeRun?.(); action.run() } }))
	openContextMenu({ clientX: left, clientY: top, preventDefault: () => event.preventDefault(), stopPropagation: () => event.stopPropagation() }, actions)
}
