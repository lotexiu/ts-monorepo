import { describe, expect, it } from 'vitest'
import { normalizeAddress, opensInside, parseAddress, searchAddress } from '../../../apps/navegador/address'
import { pagesOfWikipedia, picturesOfOpenverse, repositoriesOfGitHub } from '../../../apps/navegador/providers'
import { keysToErase } from '../../../core/pending-reset'

describe('busca do navegador', () => {
	it('guarda a consulta e a seção no endereço', () => {
		const address = searchAddress('vitral & luz', 'imagens')
		expect(parseAddress(address)).toEqual({ host: 'busca', query: 'vitral & luz', section: 'imagens' })
		expect(parseAddress(normalizeAddress('relógio de bolso'))).toEqual({ host: 'busca', query: 'relógio de bolso', section: 'web' })
	})

	it('só abre sozinho o que aceita aparecer dentro de outra página', () => {
		expect(opensInside('https://pt.wikipedia.org/wiki/Vitral')).toBe(true)
		expect(opensInside('https://wikipedia.org.exemplo.test/')).toBe(false)
		expect(opensInside('isto não é endereço')).toBe(false)
	})

	it('ordena a Wikipédia pela relevância e aceita resposta vazia', () => {
		expect(pagesOfWikipedia({})).toEqual([])
		const pages = pagesOfWikipedia({ query: { pages: [{ index: 2, title: 'Segundo', fullurl: 'https://b.test' }, { index: 1, title: 'Primeiro', extract: 'Texto', fullurl: 'https://a.test', thumbnail: { source: 'https://a.test/foto' } }] } })
		expect(pages.map((page) => page.title)).toEqual(['Primeiro', 'Segundo'])
		expect(pages[0]).toEqual({ address: 'https://a.test', title: 'Primeiro', summary: 'Texto', picture: 'https://a.test/foto' })
	})

	it('mostra autor e licença das imagens e estrelas dos repositórios', () => {
		const [picture] = picturesOfOpenverse({ results: [{ title: null, foreign_landing_url: 'https://a.test', thumbnail: 'https://a.test/foto', creator: 'Ana', license: 'by-sa', license_version: '2.0', source: 'flickr' }] })
		expect(picture).toMatchObject({ title: 'Sem título', summary: 'Ana · flickr', detail: 'BY-SA · 2.0' })
		const [repository] = repositoriesOfGitHub({ items: [{ full_name: 'a/b', html_url: 'https://github.com/a/b', description: null, language: null, stargazers_count: 1234 }] })
		expect(repository).toMatchObject({ summary: '', detail: '1.234 estrelas' })
	})
})

describe('restauração de fábrica', () => {
	const keys = ['atlas.style', 'atlas.files', 'atlas.files.list', 'atlas.account', 'atlas.userApps', 'outro.site']

	it('restaurar os ajustes poupa o que a pessoa criou', () => {
		expect(keysToErase('settings', keys)).toEqual(['atlas.style', 'atlas.files.list'])
	})

	it('apagar tudo só toca no que é da mesa', () => {
		expect(keysToErase('everything', keys)).toEqual(['atlas.style', 'atlas.files', 'atlas.files.list', 'atlas.account', 'atlas.userApps'])
	})
})
