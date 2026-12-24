import { describe, expect, it } from 'vitest'
import { ancestorsOf, cleanName, descendantsOf, isInside, isTrashed, pathOf, resolvePath, ROOT, searchEntries, sizeLabel, sortEntries, splitName, TRASH, typeOfName, uniqueName } from '../../system/files/tree'
import type { TEntry } from '../../system/files/types'

const folder = (id: string, name: string, parent = ROOT): TEntry => ({ id, name, parent, kind: 'folder', type: '', size: 0, modified: 1 })
const file = (id: string, name: string, parent: string, size = 10, modified = 1): TEntry => ({ id, name, parent, kind: 'file', type: typeOfName(name), size, modified })

const tree: readonly TEntry[] = [
	folder('docs', 'Documentos'),
	folder('deep', 'Notas Antigas', 'docs'),
	file('readme', 'Leia-me.txt', 'docs', 30, 5),
	file('old', 'Receita de pão.txt', 'deep', 20, 9),
	folder('gone', 'Apagada', TRASH),
	file('lost', 'Pão velho.txt', 'gone'),
]

describe('árvore de arquivos', () => {
	it('acha caminhos relativos, absolutos e sem acento', () => {
		expect(resolvePath(tree, ROOT, 'documentos/notas antigas')).toBe('deep')
		expect(resolvePath(tree, 'deep', '../Leia-me.txt')).toBe('readme')
		expect(resolvePath(tree, 'deep', 'receita de pao.txt')).toBe('old')
		expect(resolvePath(tree, 'deep', '~')).toBe(ROOT)
		expect(resolvePath(tree, ROOT, '../..')).toBe(ROOT)
		expect(resolvePath(tree, ROOT, 'nada')).toBeUndefined()
	})

	it('descreve o caminho e a descendência', () => {
		expect(pathOf(tree, 'old')).toBe('/Documentos/Notas Antigas/Receita de pão.txt')
		expect(pathOf(tree, ROOT)).toBe('/')
		expect(ancestorsOf(tree, 'old').map((entry) => entry.id)).toEqual(['docs', 'deep', 'old'])
		expect(descendantsOf(tree, 'docs').map((entry) => entry.id)).toEqual(['deep', 'old', 'readme'])
		expect(isInside(tree, 'old', 'docs')).toBe(true)
		expect(isInside(tree, 'docs', 'deep')).toBe(false)
		expect(isTrashed(tree, 'lost')).toBe(true)
		expect(isTrashed(tree, 'old')).toBe(false)
	})

	it('não repete nomes e preserva a extensão', () => {
		expect(uniqueName(tree, 'docs', 'Leia-me.txt')).toBe('Leia-me (2).txt')
		expect(uniqueName(tree, 'docs', 'LEIA-ME.TXT')).toBe('LEIA-ME (2).TXT')
		expect(uniqueName(tree, 'docs', 'Leia-me.txt', 'readme')).toBe('Leia-me.txt')
		expect(uniqueName(tree, ROOT, 'Fotos')).toBe('Fotos')
		expect(splitName('.oculto')).toEqual(['.oculto', ''])
		expect(cleanName(' a/b:c* ')).toBe('abc')
		expect(cleanName('..')).toBe('')
	})

	it('ordena com as pastas primeiro', () => {
		const names = (key: 'name' | 'modified' | 'size') => sortEntries([tree[2], tree[3], tree[1]], key).map((entry) => entry.id)
		expect(names('name')).toEqual(['deep', 'readme', 'old'])
		expect(names('modified')).toEqual(['deep', 'old', 'readme'])
		expect(names('size')).toEqual(['deep', 'readme', 'old'])
	})

	it('procura sem acento e fora da lixeira', () => {
		expect(searchEntries(tree, 'pao').map((entry) => entry.id)).toEqual(['old'])
		expect(searchEntries(tree, ' ')).toEqual([])
	})

	it('mostra tamanhos legíveis', () => {
		expect(sizeLabel(512)).toBe('512 B')
		expect(sizeLabel(1536)).toBe('1,5 KB')
		expect(sizeLabel(5 * 1024 * 1024)).toBe('5 MB')
	})
})
