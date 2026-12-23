import { signal } from '@lotexiu/typescript'
import { openApp } from '../../core/desk'
import { APP_BY_ID } from '../registry'

export const currentHelpTopic = signal('inicio')

export function openHelpTopic(topicId: string): void {
	currentHelpTopic.set(topicId)
	const help = APP_BY_ID.get('ajuda')
	if (help !== undefined) openApp(help)
}
