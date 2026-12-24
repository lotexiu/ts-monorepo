import { beforeAll, describe, expect, it } from 'vitest'
import { CATALOG_ORDER } from '../../../apps/catalog'
import { registerApps } from '../../../apps/registry'
import { createVitrineFilter } from '../../../apps/vitrine/filter'

describe('filtro da Vitrine', () => {
	beforeAll(() => registerApps(CATALOG_ORDER))

	const idsOf = (filter: ReturnType<typeof createVitrineFilter>) => filter.cards().map((card) => card.app.id)

	it('filtra por uma parte da lib e a mostra primeiro no cartão', () => {
		const filter = createVitrineFilter()
		filter.choosePart('Decimal')
		expect(idsOf(filter).sort()).toEqual(['calculadora', 'dinheiro', 'tabela', 'terminal'])
		expect(filter.cards().every((card) => card.badges[0] === 'Decimal')).toBe(true)
		filter.choosePart('Decimal')
		expect(filter.cards()).toHaveLength(CATALOG_ORDER.length - 1)
	})

	it('junta parte, categoria e texto', () => {
		const filter = createVitrineFilter()
		filter.choosePart('Decimal')
		filter.category.set('sistema')
		expect(idsOf(filter).sort()).toEqual(['calculadora', 'terminal'])
		filter.query.set('PARENTESES')
		expect(idsOf(filter)).toEqual(['calculadora'])
		filter.clear()
		expect(filter.cards()).toHaveLength(CATALOG_ORDER.length - 1)
	})

	it('escolher na lista vale o mesmo que clicar no selo', () => {
		const filter = createVitrineFilter()
		filter.picker.choose('Matrix')
		expect([filter.part(), idsOf(filter)]).toEqual(['Matrix', ['vida']])
	})

	it('abre o resto dos selos de um cartão', () => {
		const filter = createVitrineFilter()
		const cardOfControls = () => filter.cards().find((card) => card.app.id === 'controles')!
		expect(cardOfControls().badges).toHaveLength(3)
		filter.expand('controles')
		expect(cardOfControls().hidden).toEqual([])
	})
})
