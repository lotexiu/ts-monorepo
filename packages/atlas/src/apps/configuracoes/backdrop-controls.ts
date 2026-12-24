import { RadioGroup, Slider, Switch } from '@lotexiu/typescript'
import { BACKDROP_VOLUME, backdropSound, backdropVolume } from '../../audio/backdrop-sound'
import { BACKDROP_BEHAVIORS, BACKDROP_BEHAVIOR_LABELS, BACKDROP_FRAMES, BACKDROP_RESOLUTION, backdropAdapts, backdropFrames, backdropResolution, backdropWhenAway, backdropWhenCovered, framesLabel } from '../../render/backdrop-pace'

export function createBackdropControls() {
	const behaviorOf = (value: typeof backdropWhenCovered) => new RadioGroup<string, string>({ items: BACKDROP_BEHAVIORS, label: (behavior) => BACKDROP_BEHAVIOR_LABELS[behavior], value })
	return {
		frames: new Slider({ min: BACKDROP_FRAMES.MINIMUM, max: BACKDROP_FRAMES.MAXIMUM, step: BACKDROP_FRAMES.STEP, value: backdropFrames, format: framesLabel }),
		resolution: new Slider({ min: BACKDROP_RESOLUTION.MINIMUM, max: BACKDROP_RESOLUTION.MAXIMUM, step: BACKDROP_RESOLUTION.STEP, value: backdropResolution, format: (value) => `${Math.round(value * 100)}%` }),
		sound: new Switch({ value: backdropSound }),
		volume: new Slider({ min: BACKDROP_VOLUME.MINIMUM, max: BACKDROP_VOLUME.MAXIMUM, step: BACKDROP_VOLUME.STEP, value: backdropVolume, format: (value) => `${Math.round(value * 100)}%` }),
		adapts: new Switch({ value: backdropAdapts }),
		covered: behaviorOf(backdropWhenCovered),
		away: behaviorOf(backdropWhenAway),
	}
}
