const DECIMALS = 1e6

const tidy = (value: number) => Math.round(value * DECIMALS) / DECIMALS

export const linearSteps =
	(small: number, large: number) =>
	(value: number, direction: 1 | -1, isLarge: boolean) =>
		tidy(value + direction * (isLarge ? large : small))

export const semitoneSteps = (value: number, direction: 1 | -1, isLarge: boolean) => tidy(value * 2 ** (direction * (isLarge ? 1 : 1 / 12)))

export const shortNumber = (value: number) => String(Math.round(value * 1000) / 1000)
