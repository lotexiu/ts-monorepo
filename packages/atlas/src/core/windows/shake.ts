const SWING_DISTANCE = 60
const TURNS_NEEDED = 3
const WINDOW_MILLISECONDS = 900

export class ShakeDetector {
	#extreme: number | undefined
	#direction = 0
	#turns: readonly number[] = []

	reset(): void {
		this.#extreme = undefined
		this.#direction = 0
		this.#turns = []
	}

	move(position: number, moment: number): boolean {
		if (this.#extreme === undefined) {
			this.#extreme = position
			return false
		}
		const travelled = position - this.#extreme
		if (this.#direction !== 0 && Math.sign(travelled) === this.#direction) {
			this.#extreme = position
			return false
		}
		if (Math.abs(travelled) < SWING_DISTANCE) return false
		const turned = this.#direction !== 0
		this.#direction = Math.sign(travelled)
		this.#extreme = position
		if (!turned) return false
		this.#turns = [...this.#turns, moment].filter((turn) => moment - turn <= WINDOW_MILLISECONDS)
		if (this.#turns.length < TURNS_NEEDED) return false
		this.reset()
		return true
	}
}
