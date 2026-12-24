const FULL_TURN = Math.PI * 2
const BLINK_EVERY_SECONDS = 3.4
const BLINK_SECONDS = 0.16

function ellipse(context: CanvasRenderingContext2D, x: number, y: number, radiusX: number, radiusY: number, color: string, turn = 0): void {
	context.fillStyle = color
	context.beginPath()
	context.ellipse(x, y, radiusX, radiusY, turn, 0, FULL_TURN)
	context.fill()
}

function drawWindow(context: CanvasRenderingContext2D, seconds: number): void {
	const wall = context.createLinearGradient(0, 0, 0, 720)
	wall.addColorStop(0, '#e9c9a1')
	wall.addColorStop(1, '#c98f6a')
	context.fillStyle = wall
	context.fillRect(0, 0, 1280, 720)
	context.fillStyle = '#7c4f38'
	context.fillRect(806, 66, 388, 328)
	const sky = context.createLinearGradient(0, 80, 0, 380)
	sky.addColorStop(0, '#5aa7e0')
	sky.addColorStop(1, '#ffe3b0')
	context.save()
	context.beginPath()
	context.rect(820, 80, 360, 300)
	context.clip()
	context.fillStyle = sky
	context.fillRect(820, 80, 360, 300)
	ellipse(context, 1090, 150, 34, 34, '#fff3c4')
	const drift = (seconds * 9) % 460
	for (const [offset, height, size] of [[0, 150, 1], [230, 210, 0.7]]) {
		const x = 780 + ((drift + offset) % 460)
		ellipse(context, x, height, 44 * size, 16 * size, '#ffffffd0')
		ellipse(context, x + 26 * size, height - 10 * size, 26 * size, 18 * size, '#ffffffd0')
	}
	ellipse(context, 900, 420, 190, 100, '#5d9f62')
	ellipse(context, 1140, 430, 180, 90, '#477f55')
	context.restore()
	context.fillStyle = '#7c4f38'
	context.fillRect(992, 80, 14, 300)
	context.fillRect(820, 220, 360, 12)
	context.fillStyle = '#5b3a2a'
	context.fillRect(0, 600, 1280, 120)
	context.fillStyle = '#6d4733'
	context.fillRect(0, 600, 1280, 12)
	ellipse(context, 190, 560, 62, 54, '#b5573f')
	for (let leaf = -3; leaf <= 3; leaf++) ellipse(context, 190 + leaf * 24, 430 + Math.abs(leaf) * 18, 15, 84, leaf % 2 === 0 ? '#3f8a4f' : '#55a562', leaf * 0.22 + Math.sin(seconds * 0.9 + leaf) * 0.03)
}

function drawCat(context: CanvasRenderingContext2D, seconds: number): void {
	const sway = Math.sin(seconds * 1.1) * 10
	const nod = Math.sin(seconds * 1.7) * 5
	const fur = '#6b6f86'
	const light = '#f3ede4'
	context.save()
	context.lineCap = 'round'
	context.strokeStyle = fur
	context.lineWidth = 44
	context.beginPath()
	context.moveTo(760, 640)
	context.quadraticCurveTo(900, 600, 850 + Math.sin(seconds * 2) * 34, 450)
	context.stroke()
	ellipse(context, 610, 640, 178, 190, fur)
	ellipse(context, 610, 670, 104, 148, light)
	context.translate(610 + sway, 330 + nod)
	context.rotate(Math.sin(seconds * 0.8) * 0.045)
	for (const side of [-1, 1]) {
		const twitch = side === 1 ? Math.max(0, Math.sin(seconds * 2.3) - 0.94) * 90 : 0
		context.fillStyle = fur
		context.beginPath()
		context.moveTo(side * 164, -44)
		context.lineTo(side * (142 + twitch), -218)
		context.lineTo(side * 34, -132)
		context.fill()
		context.fillStyle = '#e8a6a0'
		context.beginPath()
		context.moveTo(side * 140, -84)
		context.lineTo(side * (130 + twitch), -176)
		context.lineTo(side * 70, -128)
		context.fill()
	}
	ellipse(context, 0, 0, 182, 158, fur)
	ellipse(context, 0, 62, 104, 78, light)
	const closed = seconds % BLINK_EVERY_SECONDS < BLINK_SECONDS
	for (const side of [-1, 1]) {
		ellipse(context, side * 76, -18, 40, closed ? 4 : 44, '#f7e27a')
		if (!closed) {
			ellipse(context, side * 76 + Math.sin(seconds * 0.7) * 9, -16, 17, 34, '#1d1a26')
			ellipse(context, side * 76 + Math.sin(seconds * 0.7) * 9 + 7, -32, 7, 9, '#ffffff')
		}
		context.strokeStyle = '#ffffffc8'
		context.lineWidth = 4
		for (const slope of [-10, 8, 26]) {
			context.beginPath()
			context.moveTo(side * 74, 58 + slope * 0.4)
			context.lineTo(side * 206, 40 + slope * 1.6)
			context.stroke()
		}
	}
	ellipse(context, 0, 38, 17, 12, '#d9736f')
	context.strokeStyle = '#40384a'
	context.lineWidth = 5
	context.beginPath()
	context.moveTo(-32, 66)
	context.quadraticCurveTo(-14, 86, 0, 56)
	context.quadraticCurveTo(14, 86, 32, 66)
	context.stroke()
	context.restore()
	ellipse(context, 520, 640, 52, 32, light)
	ellipse(context, 700, 640, 52, 32, light)
}

export const SCENE_SIZE = { width: 1280, height: 720 } as const

export function drawScene(context: CanvasRenderingContext2D, seconds: number): void {
	drawWindow(context, seconds)
	drawCat(context, seconds)
}
