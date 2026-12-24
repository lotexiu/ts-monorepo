import * as brazil from '@lotexiu/br'
import * as dom from '@lotexiu/dom'
import * as library from '@lotexiu/typescript'
import { describe, expect, it } from 'vitest'
import { CATALOG_ORDER } from '../../../apps/catalog'
import { EXAMPLES } from '../../../apps/biblioteca/examples'
import { appsUsing, groupsMatching, LIBRARY_PARTS, PART_BY_NAME } from '../../../apps/biblioteca/parts'
import { DESK_PARTS } from '../../../core/library-info'

const EXPORTS: Readonly<Record<string, object>> = { '@lotexiu/typescript': library, '@lotexiu/dom': dom, '@lotexiu/br': brazil }

describe('partes das bibliotecas', () => {
	it('existem no pacote que dizem', () => {
		expect(LIBRARY_PARTS.filter((part) => !(part.name in EXPORTS[part.package])).map((part) => part.name)).toEqual([])
	})

	it('todo nome citado por um app, pela mesa ou por um exemplo tem explicação', () => {
		const cited = [...CATALOG_ORDER.flatMap((app) => app.libraries), ...DESK_PARTS, ...EXAMPLES.map((example) => example.name)]
		expect([...new Set(cited)].filter((name) => !PART_BY_NAME.has(name))).toEqual([])
	})

	it('toda parte leva a algum lugar: um app, a mesa ou um exemplo', () => {
		expect(LIBRARY_PARTS.filter((part) => !part.usedByDesk && !part.hasExample && appsUsing(CATALOG_ORDER, part.name).length === 0).map((part) => part.name)).toEqual([])
	})

	it('a busca ignora acento e caixa, e vazia mostra tudo', () => {
		expect(groupsMatching('NUMEROS decimal').flatMap((group) => group.parts.map((part) => part.name))).toEqual(['Decimal'])
		expect(groupsMatching('').flatMap((group) => group.parts)).toHaveLength(LIBRARY_PARTS.length)
		expect(groupsMatching('zzz')).toEqual([])
	})
})
