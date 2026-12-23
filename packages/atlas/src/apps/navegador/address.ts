export const HOME_ADDRESS = 'atlas://inicio'

const INTERNAL_PREFIX = 'atlas://'

export type TAddress = { readonly host: string; readonly query: string }

export function normalizeAddress(typed: string): string {
	const text = typed.trim()
	if (text === '') return HOME_ADDRESS
	if ([INTERNAL_PREFIX, 'http://', 'https://'].some((prefix) => text.startsWith(prefix))) return text
	if (!text.includes(' ') && text.includes('.')) return `https://${text}`
	return searchAddress(text)
}

export const searchAddress = (query: string) => `${INTERNAL_PREFIX}busca?q=${encodeURIComponent(query)}`

export function parseAddress(address: string): TAddress {
	if (!address.startsWith(INTERNAL_PREFIX)) return { host: 'externo', query: '' }
	const [host, parameters] = address.slice(INTERNAL_PREFIX.length).split('?')
	return { host, query: new URLSearchParams(parameters).get('q') ?? '' }
}
