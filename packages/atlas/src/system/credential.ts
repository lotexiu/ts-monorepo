export type TCredential = { readonly salt: string; readonly hash: string; readonly iterations: number }

const ITERATIONS = 210_000
const SALT_BYTES = 16
const HASH_BITS = 256

const toHexadecimal = (bytes: Uint8Array): string => [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')

const fromHexadecimal = (text: string): Uint8Array<ArrayBuffer> => new Uint8Array((text.match(/../g) ?? []).map((pair) => Number.parseInt(pair, 16)))

export const passwordsAreSupported = (): boolean => globalThis.crypto?.subtle !== undefined

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
	const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits'])
	return toHexadecimal(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, HASH_BITS)))
}

export async function createCredential(password: string, iterations = ITERATIONS): Promise<TCredential> {
	const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
	return { salt: toHexadecimal(salt), hash: await derive(password, salt, iterations), iterations }
}

export async function matchesCredential(password: string, { salt, hash, iterations }: TCredential): Promise<boolean> {
	return (await derive(password, fromHexadecimal(salt), iterations)) === hash
}
