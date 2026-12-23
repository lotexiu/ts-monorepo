import type { TAppSource } from './templates'

export const SANDBOX_CHANNEL = 'atlas-app'

const BASE_STYLE = `body { margin: 0; padding: 16px; font-family: system-ui, sans-serif; color: var(--text); background: transparent; }
button, input, select, textarea { font: inherit; padding: 6px 12px; border-radius: var(--radius); border: 1px solid var(--outline); background: var(--raised); color: var(--text); }
button { cursor: pointer; }`

const bootstrap = (identity: string) => `const channel = '${SANDBOX_CHANNEL}'
addEventListener('pagehide', () => parent.postMessage({ channel, leaving: '${identity}' }, '*'))
const describe = (value) => {
	try {
		return typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value))
	} catch {
		return String(value)
	}
}
const report = (level, values) => parent.postMessage({ channel, level, text: values.map(describe).join(' ') }, '*')
for (const level of ['log', 'warn', 'error']) console[level] = (...values) => report(level, values)
addEventListener('error', (event) => report('error', [event.message]))
addEventListener('unhandledrejection', (event) => report('error', [event.reason]))
addEventListener('message', (event) => {
	if (event.source !== parent || event.data?.channel !== channel) return
	for (const [name, value] of Object.entries(event.data.variables)) document.documentElement.style.setProperty('--' + name, value)
	document.documentElement.style.colorScheme = event.data.scheme
})`

const POLICY = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'"

export function sandboxDocument({ html, style, script }: TAppSource, identity: string): string {
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${POLICY}">
<style>${BASE_STYLE}</style>
<style>${style.replaceAll('</style', '<\\/style')}</style>
<script>${bootstrap(identity)}</script>
</head>
<body>
${html}
<script>${script.replaceAll('</script', '<\\/script')}</script>
</body>
</html>`
}
