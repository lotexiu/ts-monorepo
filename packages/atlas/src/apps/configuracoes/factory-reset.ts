import { computed, Dialog, signal } from '@lotexiu/typescript'
import { requestReset } from '../../core/pending-reset'
import type { TResetKind } from '../../core/pending-reset'
import { entries } from '../../system/files/store'
import { sizeLabel } from '../../system/files/tree'
import { userApps } from '../criador/store'

export type TResetChoice = { readonly kind: TResetKind; readonly label: string; readonly summary: string; readonly confirm: string }

const counted = (amount: number, single: string, several: string): string => `${amount} ${amount === 1 ? single : several}`

const ownContent = computed(() => {
	const files = entries().filter((entry) => entry.kind === 'file' && entry.sample === undefined)
	const size = files.reduce((total, file) => total + file.size, 0)
	return `${counted(files.length, 'arquivo seu', 'arquivos seus')} (${sizeLabel(size)}), ${counted(userApps().length, 'app criado', 'apps criados')} e a conta`
})

export const RESET_CHOICES: readonly TResetChoice[] = [
	{ kind: 'settings', label: 'Restaurar os ajustes', summary: 'Tema, painel, atalhos, papel de parede, janelas e opções voltam ao começo. Arquivos, conta e apps criados ficam.', confirm: 'Restaurar' },
	{ kind: 'everything', label: 'Apagar tudo', summary: 'A mesa volta a ser a do primeiro acesso, sem arquivos, conta nem apps criados.', confirm: 'Apagar tudo' },
]

export const resetDialog = new Dialog({ role: 'alertdialog' })

const chosen = signal<TResetChoice>(RESET_CHOICES[0])

export const chosenReset = computed(() => {
	const choice = chosen()
	const description = choice.kind === 'everything' ? `Isto apaga ${ownContent()}. Não dá para desfazer: baixe antes o que quiser guardar.` : `${choice.summary} Não dá para desfazer.`
	return { ...choice, description }
})

export function askReset(choice: TResetChoice): void {
	chosen.set(choice)
	resetDialog.show()
}

export function confirmReset(): void {
	resetDialog.hide()
	requestReset(chosen().kind)
}
