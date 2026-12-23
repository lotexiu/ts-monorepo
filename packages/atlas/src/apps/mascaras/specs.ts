import { Mask } from '@lotexiu/typescript'
import { cpf } from '@lotexiu/br'
import type { TTextFieldOptions, TTextValidator } from '@lotexiu/typescript'

export type TMaskSpec = {
	readonly id: string
	readonly label: string
	readonly hint: string
	readonly example: string
	readonly code: string
	readonly mask: TTextFieldOptions<unknown>['mask']
	readonly validators?: readonly TTextValidator[]
}

export const MASK_SPECS: readonly TMaskSpec[] = [
	{ id: 'phone', label: 'Telefone', hint: 'Padrão com 0 para dígito.', example: '11987654321', code: `new TextField({ mask: '(00) 00000-0000' })`, mask: '(00) 00000-0000' },
	{ id: 'cpf', label: 'CPF', hint: 'Padrão mais validador de @lotexiu/br (dígitos verificadores).', example: '52998224725', code: `new TextField({\n  mask: '000.000.000-00',\n  validators: [(text) => cpf.check(text).ok ? undefined : 'CPF inválido'],\n})`, mask: '000.000.000-00', validators: [(text) => (cpf.check(text).ok ? undefined : 'CPF inválido')] },
	{ id: 'time', label: 'Hora', hint: 'Preset do núcleo, com limites de hora e minuto.', example: '1830', code: `new TextField({ mask: 'time-hm' })`, mask: 'time-hm' },
	{ id: 'card', label: 'Cartão', hint: 'Preset com checagem de Luhn.', example: '4539578763621486', code: `new TextField({ mask: 'card-groups' })`, mask: 'card-groups' },
	{ id: 'duration', label: 'Duração', hint: 'Digita só números; o valor tipado são milissegundos.', example: '13216', code: `new TextField({ mask: 'duration-clock' })`, mask: 'duration-clock' },
	{ id: 'money', label: 'Dinheiro', hint: 'Número com escala, separador decimal e de milhar.', example: '123456789', code: `Mask.number({ scale: 2, decimal: ',', group: '.' })`, mask: Mask.number({ scale: 2, decimal: ',', group: '.' }) },
	{ id: 'date', label: 'Data', hint: 'Ordem e separador por parâmetro; valor tipado é PlainDate.', example: '15122026', code: `Mask.date({ order: 'dmy', separator: '/' })`, mask: Mask.date({ order: 'dmy', separator: '/' }) },
]
