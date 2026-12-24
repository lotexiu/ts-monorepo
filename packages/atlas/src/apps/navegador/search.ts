import { computed, resource, signal, StringUtils, Tabs, writable } from '@lotexiu/typescript'
import { openApp } from '../../core/desk'
import { openHelpTopic } from '../help/state'
import type { THelpTopic } from '../help/types'
import { notify } from '../../core/notifications'
import { PICTURES } from '../../system/files/samples'
import { createFile, ensureFolder } from '../../system/files/store'
import { ROOT } from '../../system/files/tree'
import { appList } from '../registry'
import { DEFAULT_SECTION, parseAddress, searchAddress } from './address'
import { bingAddress, gitHub, openverse, wikipedia } from './providers'
import type { TFoundPage, TProvider } from './providers'

export type TDeskResult = { readonly id: string; readonly title: string; readonly summary: string; readonly icon: string; readonly open: () => void }

const SECTIONS = [
	{ value: DEFAULT_SECTION, label: 'Web' },
	{ value: 'enciclopedia', label: 'Enciclopédia' },
	{ value: 'imagens', label: 'Imagens' },
	{ value: 'codigo', label: 'Código' },
	{ value: 'mesa', label: 'Nesta mesa' },
]
const PROVIDERS: Readonly<Record<string, TProvider | undefined>> = { enciclopedia: wikipedia, imagens: openverse, codigo: gitHub }
const UNSAFE_NAME = /[\\/:*?"<>|]+/g
const LONGEST_NAME = 60

const simplify = (text: string): string => StringUtils.noAccent(text).toLocaleLowerCase()

export function createSearch(address: string, go: (address: string) => void, topics: readonly THelpTopic[]) {
	const { query, section } = parseAddress(address)
	const provider = PROVIDERS[section]
	const active = signal(false)
	const wanted = simplify(query).split(/\s+/)
	const matches = (...texts: readonly string[]) => {
		const text = simplify(texts.join(' '))
		return wanted.every((word) => text.includes(word))
	}
	return {
		query,
		section,
		start: (): (() => void) => {
			active.set(true)
			return () => void active.set(false)
		},
		provider: provider?.name,
		outside: provider?.homeOf(query) ?? bingAddress(query),
		found: resource(
			() => (active() && query !== '' ? provider : undefined),
			(current, abort) => current.search(query, abort)
		),
		sections: new Tabs<{ value: string; label: string }, string>({ items: SECTIONS, value: writable<string | undefined>(() => section, (next) => next !== undefined && next !== section && go(searchAddress(query, next))) }),
		here: computed((): readonly TDeskResult[] => [
			...appList().filter((app) => matches(app.title, app.summary, ...app.libraries)).map((app) => ({ id: `app:${app.id}`, title: app.title, summary: app.summary, icon: app.icon, open: () => openApp(app) })),
			...topics.filter((topic) => matches(topic.title, topic.summary)).map((topic) => ({ id: `ajuda:${topic.id}`, title: `Ajuda: ${topic.title}`, summary: topic.summary, icon: 'BookOpen', open: () => openHelpTopic(topic.id) })),
		]),
	}
}

export type TSearch = ReturnType<typeof createSearch>

export async function keepPicture(page: TFoundPage): Promise<void> {
	if (page.picture === undefined) return
	try {
		const response = await fetch(page.picture, { credentials: 'omit' })
		const blob = await response.blob()
		if (!response.ok || !blob.type.startsWith('image/')) throw new Error('Não é uma imagem')
		const name = page.title.replace(UNSAFE_NAME, ' ').trim().slice(0, LONGEST_NAME) || 'Imagem da web'
		const file = await createFile(ensureFolder(PICTURES, 'Imagens', ROOT), `${name}.${blob.type.split('/')[1].split('+')[0].replace('jpeg', 'jpg')}`, blob)
		if (file !== undefined) notify('Imagem guardada', `${file.name} está na pasta Imagens.`)
	} catch {
		notify('Não deu para guardar', 'O site não deixou baixar essa imagem.')
	}
}
