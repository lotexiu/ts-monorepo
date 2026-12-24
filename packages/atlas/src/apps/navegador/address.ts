export const HOME_ADDRESS = 'atlas://inicio'
export const DEFAULT_SECTION = 'web'

const INTERNAL_PREFIX = 'atlas://'

export type TAddress = { readonly host: string; readonly query: string; readonly section: string }

export function normalizeAddress(typed: string): string {
	const text = typed.trim()
	if (text === '') return HOME_ADDRESS
	if ([INTERNAL_PREFIX, 'http://', 'https://'].some((prefix) => text.startsWith(prefix))) return text
	if (!text.includes(' ') && text.includes('.')) return `https://${text}`
	return searchAddress(text)
}

export const searchAddress = (query: string, section: string = DEFAULT_SECTION) => `${INTERNAL_PREFIX}busca?q=${encodeURIComponent(query)}${section === DEFAULT_SECTION ? '' : `&em=${section}`}`

const EMBEDDABLE_HOSTS = ['wikipedia.org', 'wikimedia.org', 'openstreetmap.org', 'archive.org']

export function opensInside(address: string): boolean {
	if (!URL.canParse(address)) return false
	const { hostname } = new URL(address)
	return EMBEDDABLE_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`))
}

export function parseAddress(address: string): TAddress {
	if (!address.startsWith(INTERNAL_PREFIX)) return { host: 'externo', query: '', section: DEFAULT_SECTION }
	const [host, parameters] = address.slice(INTERNAL_PREFIX.length).split('?')
	const search = new URLSearchParams(parameters)
	return { host, query: search.get('q') ?? '', section: search.get('em') ?? DEFAULT_SECTION }
}
