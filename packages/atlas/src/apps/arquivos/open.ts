import { notify } from '../../core/notifications'
import { openAppById } from '../../shell/actions'
import { entryOf } from '../../system/files/store'
import { isImage, isMedia, isText } from '../../system/files/tree'
import { showNote } from '../bloco-de-notas/state'
import { showImage } from '../imagens/state'
import { goTo } from './state'

export function openEntry(id: string): void {
	const entry = entryOf(id)
	if (entry === undefined) return
	if (entry.kind === 'folder') {
		goTo(id)
		openAppById('arquivos')
	} else if (isImage(entry) || isMedia(entry)) {
		void showImage(id)
		openAppById('imagens')
	} else if (isText(entry)) {
		void showNote(id)
		openAppById('bloco-de-notas')
	} else notify('Sem aplicativo para este arquivo', `${entry.name}: use Baixar para abrir no seu computador.`)
}
