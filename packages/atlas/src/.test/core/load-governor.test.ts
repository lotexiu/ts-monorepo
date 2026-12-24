import { describe, expect, it } from 'vitest'
import { LoadGovernor } from '../../core/load-governor'

const feed = (governor: LoadGovernor, rate: number, times: number) => {
	for (let sample = 0; sample < times; sample += 1) governor.sample(rate)
}

describe('LoadGovernor', () => {
	it('só reduz depois de duas quedas seguidas', () => {
		const governor = new LoadGovernor(1)
		feed(governor, 60, 12)
		governor.sample(30)
		expect(governor.level()).toBe(1)
		governor.sample(60)
		governor.sample(30)
		expect(governor.level()).toBe(1)
		governor.sample(30)
		expect(governor.level()).toBe(0)
	})

	it('volta a subir quando o ritmo se mantém', () => {
		const governor = new LoadGovernor(1)
		feed(governor, 60, 12)
		feed(governor, 30, 2)
		feed(governor, 60, 30)
		expect(governor.level()).toBe(1)
	})

	it('espera mais para subir de novo quando subir fez cair', () => {
		const samplesUntilRaised = (governor: LoadGovernor): number => {
			let samples = 0
			while (governor.level() === 0 && samples < 500) {
				governor.sample(60)
				samples += 1
			}
			return samples
		}
		const governor = new LoadGovernor(1)
		feed(governor, 60, 12)
		feed(governor, 30, 2)
		const first = samplesUntilRaised(governor)
		feed(governor, 30, 2)
		expect(governor.level()).toBe(0)
		expect(samplesUntilRaised(governor)).toBeGreaterThan(first)
	})

	it('ignora uma página que já é lenta', () => {
		const governor = new LoadGovernor(1)
		feed(governor, 20, 12)
		feed(governor, 5, 5)
		expect(governor.level()).toBe(1)
	})
})
