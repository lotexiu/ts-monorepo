import { Random } from '@lotexiu/typescript'

const TEMPO = 112
const BEATS = 8
const CHORDS = [
	[220, 261.63, 329.63],
	[174.61, 220, 261.63],
]

export function createDemoLoop(context: BaseAudioContext): AudioBuffer {
	const beatSeconds = 60 / TEMPO
	const length = Math.round(context.sampleRate * beatSeconds * BEATS)
	const buffer = context.createBuffer(1, length, context.sampleRate)
	const samples = buffer.getChannelData(0)
	const random = new Random(7)
	let previousNoise = 0
	for (let index = 0; index < length; index++) {
		const time = index / context.sampleRate
		const beat = time / beatSeconds
		const sinceBeat = (beat % 1) * beatSeconds
		const sinceOffbeat = ((beat + 0.5) % 1) * beatSeconds
		const chord = CHORDS[Math.floor(beat / 4) % CHORDS.length]
		const noise = random.uniform() * 2 - 1
		const brightNoise = noise - previousNoise
		previousNoise = noise
		const kick = Math.sin(2 * Math.PI * (48 * sinceBeat + 3.2 * (1 - Math.exp(-sinceBeat * 28)))) * Math.exp(-sinceBeat * 9)
		const snare = Math.floor(beat) % 2 === 1 ? noise * Math.exp(-sinceBeat * 18) : 0
		const hat = brightNoise * Math.exp(-sinceOffbeat * 55)
		const bass = Math.sin(Math.PI * chord[0] * time) + 0.35 * Math.sin(2 * Math.PI * chord[0] * time)
		const pad = chord.reduce((total, note) => total + ((note * 2 * time) % 1) - 0.5, 0)
		samples[index] = 0.5 * kick + 0.22 * snare + 0.14 * hat + 0.16 * bass * Math.min(1, sinceOffbeat * 8) + 0.07 * pad
	}
	return buffer
}
