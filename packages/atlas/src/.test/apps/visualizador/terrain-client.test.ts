import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../../apps/visualizador/terrain', () => ({ computeTerrainPixels: (seed: number) => new Uint8ClampedArray([seed]) }))

beforeEach(() => vi.resetModules())
afterEach(() => vi.unstubAllGlobals())

describe('createTerrainRequester', () => {
	it('calcula na própria thread e continua atendendo quando o Worker não pode ser criado', async () => {
		vi.stubGlobal('Worker', class {
			constructor() {
				throw new Error('bloqueado')
			}
		})
		const { createTerrainRequester } = await import('../../../apps/visualizador/terrain-client')
		const requestTerrain = createTerrainRequester()
		expect(await requestTerrain(3)).toEqual(new Uint8ClampedArray([3]))
		expect(await requestTerrain(4)).toEqual(new Uint8ClampedArray([4]))
	})
})
