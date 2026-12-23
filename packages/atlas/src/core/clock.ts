import { computed, ticker } from '@lotexiu/typescript'

const SECOND_MILLISECONDS = 1000

const seconds = ticker(SECOND_MILLISECONDS, { autoStart: true })

export const now = computed(() => {
	seconds.count()
	return new Date()
})
