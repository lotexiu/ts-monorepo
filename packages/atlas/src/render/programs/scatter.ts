import { mix, smoothstep } from './surface'

export type TScattered = {
	offsetX: number
	offsetY: number
	speedX: number
	speedY: number
	turn: number
	turnSpeed: number
	secondsSinceHit: number
	readonly pace: number
}

const LAUNCH_SPEED = 7.2
const LAUNCH_SPIN = 9
const AIR_DRAG = 4.8
const PULL = 2.5
const PULL_STARTS = 0.4
const PULL_COMPLETE = 2.8
const LONGEST_STEP = 1 / 120
const LONGEST_FRAME = 0.1
const HOME_DISTANCE = 0.012
const HOME_SPEED = 0.03
const NEVER_HIT = 1000

export const createScattered = (pace: number): TScattered => ({ offsetX: 0, offsetY: 0, speedX: 0, speedY: 0, turn: 0, turnSpeed: 0, secondsSinceHit: NEVER_HIT, pace })

export const isHome = (piece: TScattered): boolean => piece.offsetX === 0 && piece.offsetY === 0 && piece.speedX === 0 && piece.speedY === 0 && piece.turn === 0

export function hitPiece(piece: TScattered, direction: number, force: number, twist: number): void {
	piece.speedX += Math.cos(direction) * force * LAUNCH_SPEED
	piece.speedY += Math.sin(direction) * force * LAUNCH_SPEED
	piece.turnSpeed += twist * force * LAUNCH_SPIN
	piece.secondsSinceHit = 0
}

export function movePiece(piece: TScattered, deltaSeconds: number): boolean {
	if (isHome(piece)) return false
	let remaining = Math.min(LONGEST_FRAME, deltaSeconds)
	while (remaining > 0) {
		const step = Math.min(LONGEST_STEP, remaining)
		remaining -= step
		piece.secondsSinceHit += step
		const returning = smoothstep(PULL_STARTS, PULL_COMPLETE, piece.secondsSinceHit * piece.pace)
		const pull = PULL * piece.pace * returning
		const kept = Math.exp(-mix(AIR_DRAG, 2 * Math.sqrt(PULL * piece.pace), returning) * step)
		piece.speedX = (piece.speedX - piece.offsetX * pull * step) * kept
		piece.speedY = (piece.speedY - piece.offsetY * pull * step) * kept
		piece.turnSpeed = (piece.turnSpeed - piece.turn * pull * step) * kept
		piece.offsetX += piece.speedX * step
		piece.offsetY += piece.speedY * step
		piece.turn += piece.turnSpeed * step
	}
	const arrived = piece.secondsSinceHit > PULL_STARTS && Math.hypot(piece.offsetX, piece.offsetY) < HOME_DISTANCE && Math.hypot(piece.speedX, piece.speedY) < HOME_SPEED && Math.abs(piece.turn) < HOME_DISTANCE
	if (arrived) Object.assign(piece, createScattered(piece.pace))
	return arrived
}
