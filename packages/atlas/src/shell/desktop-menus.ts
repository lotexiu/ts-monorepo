import { openEntry } from '../apps/arquivos/open'
import { clipboard, paste, goTo, selection } from '../apps/arquivos/state'
import { downloadEntry } from '../apps/imagens/state'
import { useImageAs } from '../apps/imagens/menus'
import { APP_BY_ID } from '../apps/registry'
import type { TContextAction } from '../core/context-menu'
import { openApp } from '../core/desk'
import { shortcutDialog } from '../core/shortcut-dialog'
import { alignShortcuts, arrangeShortcuts, desktopFileId, isDesktopFile, removeShortcuts, ICON_SIZE_KEYS, restoreDefaultShortcuts, selectedShortcuts, shortcutIconSize, shortcutSnap } from '../core/shortcuts'
import type { TIconSize, TShortcut } from '../core/shortcuts'
import { deskArea } from '../core/viewport'
import { DESKTOP } from '../system/files/samples'
import { createFile, createFolder, entryOf } from '../system/files/store'
import { iconOf, isImage } from '../system/files/tree'
import type { TEntry } from '../system/files/types'
import { lockScreen } from '../system/phase'
import { nightLight } from '../system/screen'
import { deskTheme, toggleMode } from '../themes/engine'
import { openAppById, openSettings } from './actions'
import { openKeysGuide } from './key-shortcuts'

const ICON_SIZE_LABELS: Readonly<Record<TIconSize, string>> = { small: 'Pequenos', medium: 'Médios', large: 'Grandes' }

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
		...(isImage(entry) ? [useImageAs(entry.id)] : []),
		...(entry.kind === 'file' ? [{ label: 'Baixar', run: () => void downloadEntry(entry.id) }] : [{ label: 'Colar dentro', run: () => void paste(entry.id), disabled: clipboard() === undefined }]),
		{ label: 'Mostrar em Arquivos', run: () => showInFiles(entry) },
	]
	return [
		{ label: 'Abrir', run: () => openShortcut(shortcut) },
		...fileActions,
		{ label: 'Renomear', run: () => rename(shortcut.id), disabled: several, separated: true },
		{ label: removalLabel(targets), run: () => removeShortcuts(targets) },
	]
}

export function surfaceActions(rename: (id: string) => void): readonly TContextAction[] {
	const snap = shortcutSnap()
	const renameEntryIcon = (entry: TEntry | undefined) => entry !== undefined && rename(desktopFileId(entry.id))
	return [
		{
			label: 'Novo',
			items: [
				{ label: 'Pasta', run: () => void renameEntryIcon(createFolder(DESKTOP, 'Nova pasta')) },
				{ label: 'Texto', run: () => void createFile(DESKTOP, 'Novo texto.txt', '').then(renameEntryIcon) },
				{ label: 'Atalho…', run: () => shortcutDialog.show(), separated: true },
			],
		},
		{ label: 'Colar', run: () => void paste(DESKTOP), disabled: clipboard() === undefined },
		{
			label: 'Ícones',
			separated: true,
			items: [
				...ICON_SIZE_KEYS.map((size) => ({ label: ICON_SIZE_LABELS[size], checked: shortcutIconSize() === size, run: () => shortcutIconSize.set(size) })),
				{ label: 'Alinhar à grade', checked: snap, run: () => shortcutSnap.set(!snap), separated: true },
				{ label: 'Alinhar agora', run: () => alignShortcuts(deskArea()), disabled: snap },
				{ label: 'Organizar', run: () => arrangeShortcuts(deskArea()) },
				{ label: 'Restaurar atalhos padrão', run: restoreDefaultShortcuts, separated: true },
			],
		},
		{
			label: 'Aparência',
			items: [
				{ label: 'Papel de parede', run: () => openAppById('papel-de-parede') },
				{ label: 'Temas', run: () => openAppById('temas') },
				{ label: 'Fundo animado…', run: () => openSettings('backdrop') },
				{ label: 'Modo escuro', checked: deskTheme.mode() === 'dark', run: toggleMode, separated: true },
				{ label: 'Luz noturna', checked: nightLight(), run: () => nightLight.set(!nightLight()) },
			],
		},
		{ label: 'Configurações', run: () => openAppById('configuracoes'), separated: true },
		{ label: 'Atalhos de teclado', run: openKeysGuide },
		{ label: 'Bloquear tela', run: lockScreen },
	]
}
