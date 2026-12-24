import './pending-reset'
import { FrameUtils, Series, Signal, signal } from '@lotexiu/typescript'
import { DEFAULT_METRICS_REFRESH, FRAME_SAMPLES_KEPT, METRICS_REFRESH_CHOICES, STORAGE_KEYS } from './declarations'
import { adaptQuality } from './quality'
import { relieveBackdrop } from '../render/backdrop-pace'

const SAMPLE_INTERVAL_MILLISECONDS = 500
const MILLISECONDS_PER_SECOND = 1000
const BYTES_PER_MEGABYTE = 1024 * 1024
const LONG_FRAME_MILLISECONDS = 33

const REFRESH_MILLISECONDS_BY_KEY = new Map<string, number>(METRICS_REFRESH_CHOICES.map((choice) => [choice.value, choice.milliseconds]))

function readStoredRefresh(): string {
	try {
		const stored = localStorage.getItem(STORAGE_KEYS.METRICS_REFRESH)
		return stored !== null && REFRESH_MILLISECONDS_BY_KEY.has(stored) ? stored : DEFAULT_METRICS_REFRESH
	} catch {
		return DEFAULT_METRICS_REFRESH
	}
}

export const metricsRefresh = signal<string | undefined>(readStoredRefresh())

function currentRefreshMilliseconds(): number {
	return REFRESH_MILLISECONDS_BY_KEY.get(metricsRefresh() ?? DEFAULT_METRICS_REFRESH) ?? 0
}

type TMemoryHost = { memory?: { usedJSHeapSize: number } }

export const frameTime = new Series(FRAME_SAMPLES_KEPT)
export const framesPerSecond = new Series(FRAME_SAMPLES_KEPT)
export const heapMegabytes = new Series(FRAME_SAMPLES_KEPT)
export const backgroundCost = new Series(FRAME_SAMPLES_KEPT)
export const effectCost = new Series(FRAME_SAMPLES_KEPT)
export const domNodes = new Series(FRAME_SAMPLES_KEPT)
export const longTaskMilliseconds = new Series(FRAME_SAMPLES_KEPT)
export const longTasks = signal(0)
export const longFrames = signal(0)
export const totalFrames = signal(0)
export const memorySupported = signal(false)

export function startMetrics(): () => void {
	let cancel = () => {}
	let previous = FrameUtils.now()
	let governorStart = previous
	let sampleStart = previous
	let publishStart = previous
	let framesInGovernorWindow = 0
	let framesInPublishWindow = 0
	let pendingDeltas: number[] = []
	let pendingLong = 0
	let persistedRefresh = metricsRefresh()
	const persistRefresh = () => {
		const chosen = metricsRefresh()
		if (chosen === persistedRefresh || chosen === undefined) return
		persistedRefresh = chosen
		try {
			localStorage.setItem(STORAGE_KEYS.METRICS_REFRESH, chosen)
		} catch {
			return
		}
	}
	const publish = (now: number) => {
		const deltas = pendingDeltas
		const longCount = pendingLong
		const rate = (framesInPublishWindow * MILLISECONDS_PER_SECOND) / Math.max(1, now - publishStart)
		pendingDeltas = []
		pendingLong = 0
		framesInPublishWindow = 0
		Signal.batch(() => {
			for (const delta of deltas) frameTime.push(delta)
			framesPerSecond.push(rate)
			totalFrames.update((count) => count + deltas.length)
			if (longCount > 0) longFrames.update((count) => count + longCount)
		})
	}
	const frame = (now: number) => {
		const delta = now - previous
		previous = now
		pendingDeltas.push(delta)
		framesInGovernorWindow += 1
		framesInPublishWindow += 1
		if (delta > LONG_FRAME_MILLISECONDS) pendingLong += 1
		if (now - publishStart >= currentRefreshMilliseconds()) {
			publish(now)
			publishStart = now
			persistRefresh()
		}
		if (now - governorStart >= SAMPLE_INTERVAL_MILLISECONDS) {
			const governorRate = (framesInGovernorWindow * MILLISECONDS_PER_SECOND) / (now - governorStart)
			adaptQuality(governorRate)
			relieveBackdrop(governorRate)
			governorStart = now
			framesInGovernorWindow = 0
		}
		if (now - sampleStart >= SAMPLE_INTERVAL_MILLISECONDS) {
			const memory = (performance as unknown as TMemoryHost).memory
			if (memory !== undefined) {
				memorySupported.set(true)
				heapMegabytes.push(memory.usedJSHeapSize / BYTES_PER_MEGABYTE)
			}
			domNodes.push(document.getElementsByTagName('*').length)
			sampleStart = now
		}
		cancel = FrameUtils.schedule(frame)
	}
	cancel = FrameUtils.schedule(frame)
	const stopObserving = observeLongTasks()
	return () => {
		cancel()
		stopObserving()
	}
}

function observeLongTasks(): () => void {
	if (typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes.includes('longtask')) return () => {}
	const observer = new PerformanceObserver((list) => {
		for (const entry of list.getEntries()) {
			longTasks.update((count) => count + 1)
			longTaskMilliseconds.push(entry.duration)
		}
	})
	observer.observe({ entryTypes: ['longtask'] })
	return () => observer.disconnect()
}
