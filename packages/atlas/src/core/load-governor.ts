import { signal } from '@lotexiu/typescript'

const RECENT_RATES_KEPT = 20
const DROP_RATIO = 0.7
const RECOVER_RATIO = 0.92
const DROPS_BEFORE_REDUCING = 2
const FIRST_STEADY_BEFORE_RAISING = 8
const MAXIMUM_STEADY_BEFORE_RAISING = 240
const SAMPLES_AFTER_RAISE_THAT_COUNT_AS_FAILED = 10
const MINIMUM_PEAK = 30

export class LoadGovernor {
	readonly maximum: number
	readonly #level
	#recentRates: number[] = []
	#drops = 0
	#steady = 0
	#requiredSteady = FIRST_STEADY_BEFORE_RAISING
	#samplesSinceRaise = Infinity

	constructor(maximum: number) {
		this.maximum = maximum
		this.#level = signal(maximum)
	}

	readonly level = (): number => this.#level()

	sample(rate: number): void {
		this.#samplesSinceRaise += 1
		this.#recentRates.push(rate)
		if (this.#recentRates.length > RECENT_RATES_KEPT) this.#recentRates.shift()
		const peak = Math.max(...this.#recentRates)
		if (peak < MINIMUM_PEAK || this.#recentRates.length < RECENT_RATES_KEPT / 2) return
		if (rate < peak * DROP_RATIO) this.#noteDrop()
		else this.#noteSteady(rate >= peak * RECOVER_RATIO)
	}

	reset(): void {
		this.#recentRates = []
		this.#drops = 0
		this.#steady = 0
		this.#level.set(this.maximum)
	}

	#noteDrop(): void {
		this.#steady = 0
		this.#drops += 1
		if (this.#drops < DROPS_BEFORE_REDUCING || this.#level() === 0) return
		if (this.#samplesSinceRaise <= SAMPLES_AFTER_RAISE_THAT_COUNT_AS_FAILED) this.#requiredSteady = Math.min(this.#requiredSteady * 2, MAXIMUM_STEADY_BEFORE_RAISING)
		this.#level.set(this.#level() - 1)
		this.#drops = 0
		this.#recentRates = []
	}

	#noteSteady(recovered: boolean): void {
		this.#drops = 0
		if (!recovered || this.#level() >= this.maximum) {
			this.#steady = 0
			return
		}
		this.#steady += 1
		if (this.#steady < this.#requiredSteady) return
		this.#level.set(this.#level() + 1)
		this.#steady = 0
		this.#samplesSinceRaise = 0
	}
}
