import { openEntry } from '../apps/arquivos/open'
import { clipboard, paste, goTo, selection } from '../apps/arquivos/state'
import { applyAsAvatar, applyAsWallpaper, downloadEntry } from '../apps/imagens/state'
import { APP_BY_ID } from '../apps/registry'
import type { TContextAction } from '../core/context-menu'
import { openApp } from '../core/desk'
import { shortcutDialog } from '../core/shortcut-dialog'
import { alignShortcuts, arrangeShortcuts, desktopFileId, isDesktopFile, removeShortcuts, restoreDefaultShortcuts, selectedShortcuts, shortcutSnap } from '../core/shortcuts'
import type { TShortcut } from '../core/shortcuts'
import { deskArea } from '../core/viewport'
import { DESKTOP } from '../system/files/samples'
import { createFile, createFolder, entryOf } from '../system/files/store'
import { iconOf, isImage } from '../system/files/tree'
import type { TEntry } from '../system/files/types'
import { lockScreen } from '../system/phase'
import { openAppById } from './actions'
import { openKeysGuide } from './key-shortcuts'

export function openShortcut(shortcut: TShortcut): void {
	if (shortcut.url !== undefined) {
		window.open(shortcut.url, '_blank', 'noopener,noreferrer')
		return
	}
	if (shortcut.entryId !== undefined) {
		openEntry(shortcut.entryId)
		return
	}
	const app = shortcut.appId === undefined ? undefined : APP_BY_ID.get(shortcut.appId)
	if (app !== undefined) openApp(app)
}

export const shortcutEntry = (shortcut: TShortcut): TEntry | undefined => (shortcut.entryId === undefined ? undefined : entryOf(shortcut.entryId))

export function shortcutIcon(shortcut: TShortcut): string {
	const entry = shortcutEntry(shortcut)
	if (entry !== undefined) return iconOf(entry)
	return (shortcut.appId === undefined ? undefined : APP_BY_ID.get(shortcut.appId)?.icon) ?? 'ExternalLink'
}

function showInFiles(entry: TEntry): void {
	goTo(entry.parent)
	selection.set(new Set([entry.id]))
	openAppById('arquivos')
}

function removalLabel(targets: ReadonlySet<string>): string {
	const files = [...targets].filter(isDesktopFile).length
	if (files === targets.size) return files === 1 ? 'Mover para a lixeira' : `Mover ${files} itens para a lixeira`
	if (files > 0) return `Remover ${targets.size} itens`
	return targets.size === 1 ? 'Remover atalho' : `Remover ${targets.size} atalhos`
}

export function shortcutActions(shortcut: TShortcut, rename: (id: string) => void): readonly TContextAction[] {
	const selected = selectedShortcuts()
	const targets = selected.has(shortcut.id) ? selected : new Set([shortcut.id])
	const several = targets.size > 1
	const entry = shortcutEntry(shortcut)
	const fileActions: readonly TContextAction[] = entry === undefined || several ? [] : [
		...(isImage(entry) ? [{ label: 'Usar como papel de parede', run: () => void applyAsWallpaper(entry.id) }, { label: 'Usar como foto de perfil', run: () => void applyAsAvatar(entry.id) }] : []),
		...(entry.kind === 'file' ? [{ label: 'Baixar', run: () => void downloadEntry(entry.id) }] : [{ label: 'Colar dentro', run: () => void paste(entry.id), disabled: clipboard() === undefined }]),
		{ label: 'Mostrar em Arquivos', run: () => showInFiles(entry) },
	]
	return [
		{ label: 'Abrir', run: () => openShortcut(shortcut) },
		...fileActions,
		{ label: 'Renomear', run: () => rename(shortcut.id), disabled: several },
		{ label: removalLabel(targets), run: () => removeShortcuts(targets) },
	]
}

export function surfaceActions(rename: (id: string) => void): readonly TContextAction[] {
	const snap = shortcutSnap()
	const renameEntryIcon = (entry: TEntry | undefined) => entry !== undefined && rename(desktopFileId(entry.id))
	return [
		{ label: 'Nova pasta', run: () => void renameEntryIcon(createFolder(DESKTOP, 'Nova pasta')) },
		{ label: 'Novo texto', run: () => void createFile(DESKTOP, 'Novo texto.txt', '').then(renameEntryIcon) },
		{ label: 'Colar', run: () => void paste(DESKTOP), disabled: clipboard() === undefined },
		{ label: 'Novo atalho…', run: () => shortcutDialog.show() },
		{ label: 'Organizar ícones', run: () => arrangeShortcuts(deskArea()) },
		{ label: snap ? 'Desligar alinhar à grade' : 'Alinhar à grade', run: () => shortcutSnap.set(!snap) },
		{ label: 'Alinhar agora', run: () => alignShortcuts(deskArea()), disabled: snap },
		{ label: 'Restaurar atalhos padrão', run: restoreDefaultShortcuts },
		{ label: 'Papel de parede', run: () => openAppById('papel-de-parede') },
		{ label: 'Temas', run: () => openAppById('temas') },
		{ label: 'Configurações', run: () => openAppById('configuracoes') },
		{ label: 'Atalhos de teclado', run: openKeysGuide },
		{ label: 'Bloquear tela', run: lockScreen },
	]
}
