export const PROCESSOR_NAME = 'equalizer-processor'

export const PROCESSOR_SOURCE = `registerProcessor('${PROCESSOR_NAME}', class extends AudioWorkletProcessor {
	constructor() {
		super()
		this.current = this.create({ gain: 1, sections: [] })
		this.previous = null
		this.pending = null
		this.fadePosition = 0
		this.scratch = null
		this.port.onmessage = (event) => {
			this.pending = event.data
		}
	}
	create(message) {
		return { gain: message.gain, sections: message.sections, memory: [0, 1].map(() => new Float64Array(message.sections.length * 2)) }
	}
	run(chain, input, output, channel) {
		const memory = chain.memory[channel]
		const sections = chain.sections
		for (let sampleIndex = 0; sampleIndex < output.length; sampleIndex++) {
			let value = (input ? input[sampleIndex] : 0) * chain.gain
			for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex++) {
				const coefficients = sections[sectionIndex]
				const result = coefficients[0] * value + memory[2 * sectionIndex]
				memory[2 * sectionIndex] = coefficients[1] * value - coefficients[3] * result + memory[2 * sectionIndex + 1]
				memory[2 * sectionIndex + 1] = coefficients[2] * value - coefficients[4] * result
				value = result
			}
			output[sampleIndex] = value
		}
		for (let index = 0; index < memory.length; index++) if (Math.abs(memory[index]) < 1e-25) memory[index] = 0
	}
	process(inputs, outputs) {
		const input = inputs[0]
		const output = outputs[0]
		if (this.pending && !this.previous) {
			this.previous = this.current
			this.current = this.create(this.pending)
			if (this.current.sections.length === this.previous.sections.length) this.current.memory = this.previous.memory.map((entry) => entry.slice())
			this.pending = null
			this.fadePosition = 0
		}
		for (let channel = 0; channel < output.length && channel < 2; channel++) {
			const source = input[channel] || input[0]
			const target = output[channel]
			this.run(this.current, source, target, channel)
			if (this.previous) {
				if (!this.scratch) this.scratch = new Float32Array(target.length)
				this.run(this.previous, source, this.scratch, channel)
				for (let sampleIndex = 0; sampleIndex < target.length; sampleIndex++) {
					const mix = Math.min(1, (this.fadePosition + sampleIndex) / 1024)
					target[sampleIndex] = mix * target[sampleIndex] + (1 - mix) * this.scratch[sampleIndex]
				}
			}
		}
		if (this.previous) {
			this.fadePosition += output[0].length
			if (this.fadePosition >= 1024) this.previous = null
		}
		return true
	}
})`
