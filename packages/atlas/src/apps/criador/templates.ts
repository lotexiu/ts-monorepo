export type TAppSource = { readonly html: string; readonly style: string; readonly script: string }

export const TEMPLATES: Readonly<Record<string, { readonly label: string; readonly source: TAppSource }>> = {
	counter: {
		label: 'Contador',
		source: {
			html: `<main>
	<strong id="total">0</strong>
	<div>
		<button id="decrement">−1</button>
		<button id="increment">+1</button>
	</div>
</main>`,
			style: `main {
	display: grid;
	justify-items: center;
	gap: 16px;
}

strong {
	font-size: 72px;
	color: var(--accent);
}`,
			script: `let total = 0
const display = document.getElementById('total')

function change(amount) {
	total += amount
	display.textContent = total
	console.log('total', total)
}

document.getElementById('decrement').onclick = () => change(-1)
document.getElementById('increment').onclick = () => change(1)`,
		},
	},
	tasks: {
		label: 'Lista de tarefas',
		source: {
			html: `<form id="form">
	<input id="title" placeholder="O que fazer?" autocomplete="off">
	<button>Adicionar</button>
</form>
<ul id="list"></ul>`,
			style: `form {
	display: flex;
	gap: 8px;
}

input {
	flex: 1;
}

li {
	cursor: pointer;
	padding: 6px 0;
}

li.done {
	text-decoration: line-through;
	opacity: 0.5;
}`,
			script: `const form = document.getElementById('form')
const title = document.getElementById('title')
const list = document.getElementById('list')

form.addEventListener('submit', (event) => {
	event.preventDefault()
	if (title.value.trim() === '') return
	const item = document.createElement('li')
	item.textContent = title.value
	item.onclick = () => item.classList.toggle('done')
	list.append(item)
	title.value = ''
})`,
		},
	},
	bounce: {
		label: 'Bola quicando',
		source: {
			html: `<canvas id="stage" width="400" height="280"></canvas>
<p>Clique para dar um empurrão.</p>`,
			style: `canvas {
	width: 100%;
	border: 1px solid var(--outline);
	border-radius: var(--radius);
}`,
			script: `const stage = document.getElementById('stage')
const painter = stage.getContext('2d')
const ball = { horizontal: 60, vertical: 40, speedX: 3, speedY: 0, radius: 18 }

function frame() {
	ball.speedY += 0.35
	ball.horizontal += ball.speedX
	ball.vertical += ball.speedY
	if (ball.vertical > stage.height - ball.radius) {
		ball.vertical = stage.height - ball.radius
		ball.speedY *= -0.85
	}
	if (ball.horizontal < ball.radius || ball.horizontal > stage.width - ball.radius) ball.speedX *= -1
	painter.clearRect(0, 0, stage.width, stage.height)
	painter.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent')
	painter.beginPath()
	painter.arc(ball.horizontal, ball.vertical, ball.radius, 0, Math.PI * 2)
	painter.fill()
	requestAnimationFrame(frame)
}

stage.onclick = () => (ball.speedY = -10)
frame()`,
		},
	},
}
