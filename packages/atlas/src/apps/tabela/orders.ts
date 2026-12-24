import { UF_LIST } from '@lotexiu/br'
import { Decimal, PlainDate, Random } from '@lotexiu/typescript'

export type TOrderStatus = 'Pago' | 'Enviado' | 'Aberto' | 'Cancelado'

export type TOrder = { readonly id: string; readonly client: string; readonly state: string; readonly status: TOrderStatus; readonly date: PlainDate; readonly total: Decimal }

const FIRST_NAMES = ['Ana', 'Bruno', 'Caio', 'Débora', 'Érica', 'Fábio', 'Gabriela', 'Heitor', 'Íris', 'João', 'Lívia', 'Marcos', 'Nívea', 'Otávio', 'Priscila', 'Rui', 'Sônia', 'Tomás', 'Úrsula', 'Vítor']
const LAST_NAMES = ['Almeida', 'Barros', 'Conceição', 'Duarte', 'Esteves', 'Farias', 'Gonçalves', 'Holanda', 'Leão', 'Magalhães', 'Nóbrega', 'Pontes', 'Queirós', 'Sá', 'Valença']
const STATUSES: readonly { readonly value: TOrderStatus; readonly weight: number }[] = [
	{ value: 'Pago', weight: 5 },
	{ value: 'Enviado', weight: 3 },
	{ value: 'Aberto', weight: 2 },
	{ value: 'Cancelado', weight: 1 },
]
const FIRST_DAY = PlainDate.parse('2026-01-01')
const DAYS_IN_YEAR = 365
const SMALLEST_CENTS = 990
const BIGGEST_CENTS = 480000

export function createOrders(count: number, seed: string): readonly TOrder[] {
	const random = new Random(seed)
	return Array.from({ length: count }, (_, position) => ({
		id: String(position + 1).padStart(4, '0'),
		client: `${random.pick(FIRST_NAMES)} ${random.pick(LAST_NAMES)}`,
		state: random.pick(UF_LIST)!,
		status: random.weighted(STATUSES)!,
		date: FIRST_DAY.add({ days: random.int(0, DAYS_IN_YEAR - 1) }),
		total: Decimal.fromMinor(BigInt(random.int(SMALLEST_CENTS, BIGGEST_CENTS)), 2),
	}))
}
