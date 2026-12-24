export type TTone = {
	readonly frequency: number
	readonly glideTo?: number
	readonly seconds: number
	readonly gain: number
	readonly attack?: number
	readonly delay?: number
	readonly pan?: number
	readonly shape?: OscillatorType
}

export type TBurst = {
	readonly filter: BiquadFilterType
	readonly frequency: number
	readonly glideTo?: number
	readonly quality?: number
	readonly seconds: number
	readonly gain: number
	readonly attack?: number
	readonly delay?: number
	readonly pan?: number
}

export type TBreeze = {
	readonly filter: BiquadFilterType
	readonly frequency: number
	readonly quality?: number
	readonly gain: number
	readonly swell?: number
	readonly swellSeconds?: number
}

export type TDrone = { readonly frequencies: readonly number[]; readonly gain: number; readonly swellSeconds: number; readonly shape?: OscillatorType }

const NOISE_SECONDS = 4
const MAXIMUM_VOICES = 48
const SILENCE = 0.0001
const DEFAULT_ATTACK = 0.004
const FADE_IN_SECONDS = 1.6
const FADE_OUT_SECONDS = 0.6
const LOUDEST = 1.4

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>()

function noiseOf(context: BaseAudioContext): AudioBuffer {
	const known = noiseBuffers.get(context)
	if (known !== undefined) return known
	const buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate)
	const samples = buffer.getChannelData(0)
	for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1
	noiseBuffers.set(context, buffer)
	return buffer
}

export class Instrument {
	readonly #context: BaseAudioContext
	readonly #output: GainNode
	readonly #limiter: DynamicsCompressorNode
	#voices = 0

	constructor(context: BaseAudioContext, volume: number) {
		this.#context = context
		this.#output = context.createGain()
		this.#limiter = context.createDynamicsCompressor()
		this.#output.gain.setValueAtTime(SILENCE, context.currentTime)
		this.#output.connect(this.#limiter).connect(context.destination)
		this.setVolume(volume)
	}

	setVolume(volume: number): void {
		this.#output.gain.setTargetAtTime(Math.max(SILENCE, volume * LOUDEST), this.#context.currentTime, 0.08)
	}

	tone({ frequency, glideTo, seconds, gain, attack = DEFAULT_ATTACK, delay = 0, pan = 0, shape = 'sine' }: TTone): void {
		if (this.#voices >= MAXIMUM_VOICES) return
		const start = this.#context.currentTime + delay
		const oscillator = this.#context.createOscillator()
		oscillator.type = shape
		oscillator.frequency.setValueAtTime(frequency, start)
		if (glideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(glideTo, start + seconds)
		this.#play(oscillator, oscillator, { start, seconds, gain, attack, pan })
	}

	burst({ filter, frequency, glideTo, quality = 1, seconds, gain, attack = DEFAULT_ATTACK, delay = 0, pan = 0 }: TBurst): void {
		if (this.#voices >= MAXIMUM_VOICES) return
		const start = this.#context.currentTime + delay
		const source = this.#context.createBufferSource()
		source.buffer = noiseOf(this.#context)
		source.loop = true
		const shaped = this.#filter(filter, frequency, quality)
		if (glideTo !== undefined) shaped.frequency.exponentialRampToValueAtTime(glideTo, start + seconds)
		this.#play(source, source.connect(shaped), { start, seconds, gain, attack, pan, offset: Math.random() * NOISE_SECONDS })
	}

	breeze({ filter, frequency, quality = 0.7, gain, swell = 0, swellSeconds = 9 }: TBreeze): () => void {
		const source = this.#context.createBufferSource()
		source.buffer = noiseOf(this.#context)
		source.loop = true
		return this.#sustain([source], source.connect(this.#filter(filter, frequency, quality)), gain, swell, swellSeconds)
	}

	drone({ frequencies, gain, swellSeconds, shape = 'sine' }: TDrone): () => void {
		const stops = frequencies.map((frequency, index) => {
			const oscillator = this.#context.createOscillator()
			oscillator.type = shape
			oscillator.frequency.value = frequency
			return this.#sustain([oscillator], oscillator, gain / frequencies.length, 0.55, swellSeconds * (1 + index * 0.37))
		})
		return () => stops.forEach((stop) => stop())
	}

	dispose(): void {
		this.#output.gain.cancelScheduledValues(this.#context.currentTime)
		this.#output.gain.setTargetAtTime(SILENCE, this.#context.currentTime, FADE_OUT_SECONDS / 4)
		setTimeout(() => {
			this.#output.disconnect()
			this.#limiter.disconnect()
		}, FADE_OUT_SECONDS * 1000)
	}

	#filter(type: BiquadFilterType, frequency: number, quality: number): BiquadFilterNode {
		const filter = this.#context.createBiquadFilter()
		filter.type = type
		filter.frequency.value = frequency
		filter.Q.value = quality
		return filter
	}

	#play(source: AudioScheduledSourceNode, tail: AudioNode, { start, seconds, gain, attack, pan, offset }: { readonly start: number; readonly seconds: number; readonly gain: number; readonly attack: number; readonly pan: number; readonly offset?: number }): void {
		const envelope = this.#context.createGain()
		const place = this.#context.createStereoPanner()
		place.pan.value = Math.min(1, Math.max(-1, pan)) * 0.7
		envelope.gain.setValueAtTime(SILENCE, start)
		envelope.gain.exponentialRampToValueAtTime(Math.max(SILENCE, gain), start + Math.min(attack, seconds / 2))
		envelope.gain.exponentialRampToValueAtTime(SILENCE, start + seconds)
		tail.connect(envelope).connect(place).connect(this.#output)
		this.#voices += 1
		source.onended = () => {
			this.#voices -= 1
			place.disconnect()
		}
		if (source instanceof AudioBufferSourceNode) source.start(start, offset)
		else source.start(start)
		source.stop(start + seconds)
	}

	#sustain(sources: readonly AudioScheduledSourceNode[], tail: AudioNode, gain: number, swell: number, swellSeconds: number): () => void {
		const now = this.#context.currentTime
		const level = this.#context.createGain()
		level.gain.setValueAtTime(SILENCE, now)
		level.gain.linearRampToValueAtTime(gain, now + FADE_IN_SECONDS)
		const wave = this.#context.createOscillator()
		const depth = this.#context.createGain()
		const swelling = this.#context.createGain()
		wave.frequency.value = 1 / swellSeconds
		depth.gain.value = swell / 2
		swelling.gain.value = 1 - swell / 2
		wave.connect(depth).connect(swelling.gain)
		tail.connect(level).connect(swelling).connect(this.#output)
		const running = [...sources, wave]
		running.forEach((source) => source.start(now))
		return () => {
			const end = this.#context.currentTime
			level.gain.cancelScheduledValues(end)
			level.gain.setTargetAtTime(SILENCE, end, FADE_OUT_SECONDS / 4)
			running.forEach((source) => source.stop(end + FADE_OUT_SECONDS))
			sources[0].onended = () => swelling.disconnect()
		}
	}
}
