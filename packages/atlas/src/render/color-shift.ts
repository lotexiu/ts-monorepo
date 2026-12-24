export type TColorDescription = { readonly lightness: number; readonly chroma: number; readonly hue: number }

export type TColorShift = { readonly turn: number; readonly strength: number }

type TChannels = readonly [number, number, number]

const FULL_TURN = 360
const VIVID_CHROMA = 0.12
const GAMUT_STEPS = 10
const GAMUT_SLACK = 0.0005
const HEX_COLOR = /^#([\da-f]{6})$/i
const FUNCTION_COLOR = /^(rgba?)\(([\d.]+), ([\d.]+), ([\d.]+)(.*)$/
const BARE_CHANNELS = /^(\d+), (\d+), (\d+)$/

const toLinear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
const toGamma = (channel: number) => (channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055)

function describe(channels: TChannels): TColorDescription {
	const [red, green, blue] = channels.map((channel) => toLinear(channel / 255))
	const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue)
	const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue)
	const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue)
	const greenRed = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short
	const blueYellow = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short
	return {
		lightness: 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
		chroma: Math.hypot(greenRed, blueYellow),
		hue: (Math.atan2(blueYellow, greenRed) * FULL_TURN) / (2 * Math.PI),
	}
}

function toLinearChannels({ lightness, chroma, hue }: TColorDescription): TChannels {
	const angle = (hue * 2 * Math.PI) / FULL_TURN
	const [greenRed, blueYellow] = [Math.cos(angle) * chroma, Math.sin(angle) * chroma]
	const long = (lightness + 0.3963377774 * greenRed + 0.2158037573 * blueYellow) ** 3
	const medium = (lightness - 0.1055613458 * greenRed - 0.0638541728 * blueYellow) ** 3
	const short = (lightness - 0.0894841775 * greenRed - 1.291485548 * blueYellow) ** 3
	return [4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short, -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short, -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short]
}

const isDisplayable = (channels: TChannels) => channels.every((channel) => channel >= -GAMUT_SLACK && channel <= 1 + GAMUT_SLACK)

function toChannels(color: TColorDescription): TChannels {
	let [kept, refused] = [0, color.chroma]
	if (isDisplayable(toLinearChannels(color))) kept = color.chroma
	else {
		for (let step = 0; step < GAMUT_STEPS; step++) {
			const middle = (kept + refused) / 2
			if (isDisplayable(toLinearChannels({ ...color, chroma: middle }))) kept = middle
			else refused = middle
		}
	}
	const channelOf = (channel: number) => Math.round(Math.min(1, Math.max(0, toGamma(Math.max(0, channel)))) * 255)
	const [red, green, blue] = toLinearChannels({ ...color, chroma: kept })
	return [channelOf(red), channelOf(green), channelOf(blue)]
}

const channelsOfHex = (hex: string): TChannels => [Number.parseInt(hex.slice(1, 3), 16), Number.parseInt(hex.slice(3, 5), 16), Number.parseInt(hex.slice(5, 7), 16)]

export const describeHex = (hex: string): TColorDescription => describe(channelsOfHex(hex))

export const strengthOf = (accent: TColorDescription): number => Math.min(1, accent.chroma / VIVID_CHROMA)

function shiftChannels(channels: TChannels, { turn, strength }: TColorShift): TChannels {
	const color = describe(channels)
	return toChannels({ ...color, chroma: color.chroma * strength, hue: color.hue + turn })
}

function shiftText(text: string, shift: TColorShift): string {
	if (HEX_COLOR.test(text)) return `#${shiftChannels(channelsOfHex(text), shift).map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
	const bare = BARE_CHANNELS.exec(text)
	if (bare !== null) return shiftChannels([Number(bare[1]), Number(bare[2]), Number(bare[3])], shift).join(', ')
	const written = FUNCTION_COLOR.exec(text)
	return written === null ? text : `${written[1]}(${shiftChannels([Number(written[2]), Number(written[3]), Number(written[4])], shift).join(', ')}${written[5]}`
}

const isChannels = (value: readonly unknown[]): boolean => value.length === 3 && value.every((channel) => Number.isInteger(channel) && Number(channel) >= 0 && Number(channel) <= 255)

export function shiftColors<Value>(value: Value, shift: TColorShift): Value {
	if (typeof value === 'string') return shiftText(value, shift) as Value
	if (Array.isArray(value)) return (isChannels(value) ? shiftChannels(value as unknown as TChannels, shift) : value.map((item) => shiftColors(item, shift))) as Value
	if (typeof value === 'object' && value !== null) return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, shiftColors(item, shift)])) as Value
	return value
}
