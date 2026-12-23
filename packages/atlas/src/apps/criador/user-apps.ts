import { userApps } from './store'
import type { TUserApp } from './store'
import { registerApps, unregisterApp } from '../registry'
import { desk } from '../../core/desk'
import { notify } from '../../core/notifications'
import { shortcuts } from '../../core/shortcuts'
import type { TAppDefinition } from '../../core/types'

const definitionOf = (app: TUserApp): TAppDefinition => ({
	id: app.id,
	title: app.name,
	summary: 'App criado por você no Criador de apps.',
	category: 'meus',
	icon: 'AppWindow',
	size: { width: 480, height: 440 },
	libraries: [],
	helpTopic: 'criador',
})

export function registerUserApps(): void {
	registerApps(userApps().map(definitionOf))
}

export function saveUserApp(app: TUserApp): void {
	const others = userApps().filter((candidate) => candidate.id !== app.id)
	const renamed = userApps().find((candidate) => candidate.id === app.id)?.name !== app.name
	userApps.set([...others, app])
	if (!renamed) return
	notify('App salvo', `${app.name} agora está no menu iniciar.`)
	if (desk.get(app.id) !== undefined) desk.close(app.id)
	unregisterApp(app.id)
	registerApps([definitionOf(app)])
	shortcuts.set(shortcuts().map((shortcut) => (shortcut.appId === app.id ? { ...shortcut, label: app.name } : shortcut)))
}

export function removeUserApp(id: string): void {
	if (desk.get(id) !== undefined) desk.close(id)
	shortcuts.set(shortcuts().filter((shortcut) => shortcut.appId !== id))
	userApps.set(userApps().filter((candidate) => candidate.id !== id))
	unregisterApp(id)
}
