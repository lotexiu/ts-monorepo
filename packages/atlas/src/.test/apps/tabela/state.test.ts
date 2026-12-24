import { Decimal } from '@lotexiu/typescript'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createOrders } from '../../../apps/tabela/orders'
import { createTable, csvOf, formatMoney } from '../../../apps/tabela/state'

describe('tabela de dados', () => {
	beforeEach(() => void vi.useFakeTimers())
	afterEach(() => vi.useRealTimers())

	it('gera sempre os mesmos pedidos', () => {
		expect(csvOf(createOrders(20, 'atlas'))).toBe(csvOf(createOrders(20, 'atlas')))
	})

	it('ordena o valor como número e inverte no segundo clique', () => {
		const table = createTable(createOrders(80, 'teste'))
		table.sortBy('total')
		const values = table.rows().map((order) => order.total.toNumber())
		expect(values).toEqual([...values].sort((left, right) => left - right))
		expect(table.ariaSortOf('total')).toBe('ascending')
		table.sortBy('total')
		expect(table.rows()[0].total.toNumber()).toBeGreaterThan(values[0])
		expect([table.ariaSortOf('total'), table.ariaSortOf('id')]).toEqual(['descending', 'none'])
	})

	it('a busca espera a pessoa parar e volta para a primeira página', () => {
		const table = createTable(createOrders(80, 'teste'))
		table.pages.next()
		expect(table.pages.value()).toBe(2)
		table.search('cancelado')
		expect(table.summary().count).toBe(80)
		vi.advanceTimersByTime(200)
		expect(table.pages.value()).toBe(1)
		expect(table.rows().every((order) => order.status === 'Cancelado')).toBe(true)
	})

	it('marcar a página, somar exato e desmarcar', () => {
		const orders = createOrders(30, 'teste')
		const table = createTable(orders)
		table.marked.toggle(table.rows()[0].id)
		expect(table.pageMark()).toBe('some')
		table.togglePage()
		expect([table.pageMark(), table.marked.size()]).toEqual(['all', 10])
		expect(table.summary()).toEqual({ count: 10, isSelection: true, total: formatMoney(Decimal.sum(orders.slice(0, 10).map((order) => order.total))) })
		table.togglePage()
		expect([table.pageMark(), table.summary().count]).toEqual(['none', 30])
	})
})
