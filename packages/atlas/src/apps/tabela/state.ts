import { FileUtils } from '@lotexiu/dom'
import { ArrayUtils, computed, debouncedValue, Decimal, Pagination, Select, selection, signal, sort } from '@lotexiu/typescript'
import type { PlainDate } from '@lotexiu/typescript'
import { hasEveryWord, plainText } from '../biblioteca/parts'
import { createOrders } from './orders'
import type { TOrder } from './orders'

export type TColumn = 'id' | 'client' | 'state' | 'status' | 'date' | 'total'

export const COLUMNS: readonly { readonly key: TColumn; readonly label: string; readonly alignment?: 'end' }[] = [
	{ key: 'id', label: 'Pedido' },
	{ key: 'client', label: 'Cliente' },
	{ key: 'state', label: 'UF' },
	{ key: 'status', label: 'Situação' },
	{ key: 'date', label: 'Data' },
	{ key: 'total', label: 'Valor', alignment: 'end' },
]

export const STATUS_TONES: Readonly<Record<TOrder['status'], 'success' | 'warning' | 'danger' | undefined>> = { Pago: 'success', Enviado: undefined, Aberto: 'warning', Cancelado: 'danger' }

const ORDER_COUNT = 500
const SEARCH_DELAY = 150
const PAGE_SIZES = ['10', '25', '50']
const MONEY = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const SORT_KEYS: Readonly<Record<TColumn, (order: TOrder) => unknown>> = {
	id: (order) => order.id,
	client: (order) => plainText(order.client),
	state: (order) => order.state,
	status: (order) => order.status,
	date: (order) => order.date.toEpochDays(),
	total: (order) => order.total.toMinor(2),
}

export const formatMoney = (value: Decimal): string => MONEY.format(value.toNumber())

export const formatDay = (date: PlainDate): string => date.toString().split('-').reverse().join('/')

export const textOfCell = (order: TOrder, column: TColumn): string => (column === 'total' ? formatMoney(order.total) : column === 'date' ? formatDay(order.date) : order[column])

export function csvOf(orders: readonly TOrder[]): string {
	const rows = orders.map((order) => [order.id, order.client, order.state, order.status, order.date.toString(), order.total.toFixed(2).replace('.', ',')].join(';'))
	return [COLUMNS.map((column) => column.label).join(';'), ...rows].join('\r\n')
}

export function createTable(orders: readonly TOrder[] = createOrders(ORDER_COUNT, 'atlas')) {
	const query = debouncedValue('', SEARCH_DELAY)
	const order = sort<TColumn>({ initialKey: 'id' })
	const marked = selection<string>()
	const pageSize = signal<string | undefined>(PAGE_SIZES[0])
	const found = computed(() => orders.filter((entry) => hasEveryWord(query.debounced(), entry.id, entry.client, entry.state, entry.status, formatDay(entry.date))))
	const sorted = computed(() => {
		const key = order.key()
		return key === undefined ? found() : ArrayUtils.sortBy(found(), { key: SORT_KEYS[key], order: order.direction() === 'ASC' ? 'asc' : 'desc' })
	})
	const total = computed(() => found().length)
	const size = computed(() => Number(pageSize()))
	const pages = new Pagination({ total, pageSize: size })
	const rows = computed(() => sorted().slice((pages.value() - 1) * size(), pages.value() * size()))
	const chosen = computed(() => (marked.isEmpty() ? sorted() : orders.filter((entry) => marked().includes(entry.id))))
	return {
		query,
		pages,
		rows,
		marked,
		pageSizes: new Select<unknown, string>({ items: PAGE_SIZES.map((value) => ({ value, label: `${value} por página` })), value: pageSize }),
		ariaSortOf: (column: TColumn): 'ascending' | 'descending' | 'none' => (order.key() !== column ? 'none' : order.direction() === 'ASC' ? 'ascending' : 'descending'),
		sortBy: (column: TColumn): void => {
			order.toggle(column)
			pages.first()
		},
		search: (text: string): void => {
			query.set(text)
			pages.first()
		},
		pageMark: computed((): 'all' | 'some' | 'none' => {
			const count = rows().filter((entry) => marked().includes(entry.id)).length
			return count === 0 ? 'none' : count === rows().length ? 'all' : 'some'
		}),
		togglePage: (): void => {
			const keys = rows().map((entry) => entry.id)
			if (marked.has(...keys)) marked.deselect(...keys)
			else marked.select(...keys)
		},
		summary: computed(() => ({ count: chosen().length, isSelection: !marked.isEmpty(), total: formatMoney(Decimal.sum(chosen().map((entry) => entry.total))) })),
		download: (): void => FileUtils.download('pedidos.csv', `\uFEFF${csvOf(chosen())}`, 'text/csv;charset=utf-8'),
	}
}

export type TTable = ReturnType<typeof createTable>
