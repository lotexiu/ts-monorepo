export type TFoundPage = { readonly address: string; readonly title: string; readonly summary: string; readonly detail?: string; readonly picture?: string }

export type TProvider = { readonly name: string; readonly homeOf: (query: string) => string; readonly search: (query: string, abort: AbortSignal) => Promise<readonly TFoundPage[]> }

const RESULTS_PER_PAGE = 12
const NUMBER_FORMAT = new Intl.NumberFormat('pt-BR')

type TWikipediaPage = { readonly index: number; readonly title: string; readonly extract?: string; readonly fullurl: string; readonly thumbnail?: { readonly source: string } }
type TWikipediaAnswer = { readonly query?: { readonly pages: readonly TWikipediaPage[] } }
type TOpenverseImage = { readonly title: string | null; readonly foreign_landing_url: string; readonly thumbnail: string; readonly creator: string | null; readonly license: string; readonly license_version: string | null; readonly source: string }
type TOpenverseAnswer = { readonly results: readonly TOpenverseImage[] }
type TRepository = { readonly full_name: string; readonly html_url: string; readonly description: string | null; readonly language: string | null; readonly stargazers_count: number }
type TRepositoryAnswer = { readonly items: readonly TRepository[] }

async function readAnswer<Answer>(address: string, parameters: Readonly<Record<string, string>>, abort: AbortSignal): Promise<Answer> {
	const response = await fetch(`${address}?${new URLSearchParams(parameters)}`, { signal: abort, credentials: 'omit', referrerPolicy: 'no-referrer' })
	if (!response.ok) throw new Error(`Resposta ${response.status}`)
	return (await response.json()) as Answer
}

const listed = (...parts: readonly (string | null | undefined)[]): string => parts.filter((part) => part !== null && part !== undefined && part !== '').join(' · ')

export const pagesOfWikipedia = ({ query }: TWikipediaAnswer): readonly TFoundPage[] =>
	[...(query?.pages ?? [])].sort((left, right) => left.index - right.index).map((page) => ({ address: page.fullurl, title: page.title, summary: page.extract ?? '', picture: page.thumbnail?.source }))

export const picturesOfOpenverse = ({ results }: TOpenverseAnswer): readonly TFoundPage[] =>
	results.map((image) => ({ address: image.foreign_landing_url, title: image.title ?? 'Sem título', summary: listed(image.creator, image.source), detail: listed(image.license.toUpperCase(), image.license_version), picture: image.thumbnail }))

export const repositoriesOfGitHub = ({ items }: TRepositoryAnswer): readonly TFoundPage[] =>
	items.map((repository) => ({ address: repository.html_url, title: repository.full_name, summary: repository.description ?? '', detail: listed(repository.language, `${NUMBER_FORMAT.format(repository.stargazers_count)} estrelas`) }))

export const wikipedia: TProvider = {
	name: 'Wikipédia',
	homeOf: (query) => `https://pt.wikipedia.org/w/index.php?${new URLSearchParams({ search: query })}`,
	search: async (query, abort) => pagesOfWikipedia(await readAnswer('https://pt.wikipedia.org/w/api.php', { action: 'query', format: 'json', formatversion: '2', origin: '*', generator: 'search', gsrsearch: query, gsrlimit: String(RESULTS_PER_PAGE), prop: 'extracts|pageimages|info', exintro: '1', explaintext: '1', exsentences: '2', exlimit: 'max', piprop: 'thumbnail', pithumbsize: '200', inprop: 'url' }, abort)),
}

export const openverse: TProvider = {
	name: 'Openverse',
	homeOf: (query) => `https://openverse.org/search/image?${new URLSearchParams({ q: query })}`,
	search: async (query, abort) => picturesOfOpenverse(await readAnswer('https://api.openverse.org/v1/images/', { q: query, page_size: '20', mature: 'false' }, abort)),
}

export const gitHub: TProvider = {
	name: 'GitHub',
	homeOf: (query) => `https://github.com/search?${new URLSearchParams({ q: query, type: 'repositories' })}`,
	search: async (query, abort) => repositoriesOfGitHub(await readAnswer('https://api.github.com/search/repositories', { q: query, per_page: String(RESULTS_PER_PAGE) }, abort)),
}

export const bingAddress = (query: string): string => `https://www.bing.com/search?${new URLSearchParams({ q: query })}`
