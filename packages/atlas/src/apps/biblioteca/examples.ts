export type TExample = { readonly name: string; readonly code: string }

export const EXAMPLES: readonly TExample[] = [
	{
		name: 'computed',
		code: `const preco = signal(40)
const quantidade = signal(2)
const total = computed(() => preco() * quantidade())

console.log(total())
quantidade.set(5)
console.log(total())`,
	},
	{
		name: 'effect',
		code: `const cidade = signal('Recife')
const parar = effect(() => {
	const atual = cidade()
	console.log('entrou em', atual)
	return () => console.log('saiu de', atual)
})

cidade.set('Olinda')
await AsyncUtils.sleep(20)
parar()`,
	},
	{
		name: 'resource',
		code: `const pessoa = signal(1)
const perfil = resource(
	() => pessoa(),
	async (numero, cancelar) => {
		await AsyncUtils.sleep(40)
		console.log('resposta', numero, cancelar.aborted ? '(cancelada)' : '')
		return { numero, nome: ['Ana', 'Beto', 'Caio'][numero - 1] }
	}
)

pessoa.set(2)
pessoa.set(3)
await AsyncUtils.sleep(120)
console.log(perfil.status(), perfil.data())
perfil.dispose()`,
	},
	{
		name: 'task',
		code: `const salvar = task(async (nome) => {
	await AsyncUtils.sleep(30)
	if (nome === '') throw new Error('Nome vazio')
	return 'Salvo: ' + nome
})

salvar.run('Relatório')
await AsyncUtils.sleep(10)
console.log('carregando?', salvar.loading())
await AsyncUtils.sleep(60)
console.log(salvar.data())

salvar.run('')
await AsyncUtils.sleep(80)
console.log('erro:', salvar.error().message)`,
	},
	{
		name: 'storedSignal',
		code: `const gaveta = new Map()
const storage = {
	getItem: (chave) => gaveta.get(chave) ?? null,
	setItem: (chave, texto) => gaveta.set(chave, texto),
	removeItem: (chave) => gaveta.delete(chave),
}

const volume = storedSignal('volume', 0.5, { storage, accept: (valor) => typeof valor === 'number' })
volume.set(0.8)
volume.flush()
console.log('na gaveta:', gaveta.get('volume'))

const depoisDeRecarregar = storedSignal('volume', 0.5, { storage })
console.log('ao voltar:', depoisDeRecarregar())
depoisDeRecarregar.forget()
console.log('esquecido:', depoisDeRecarregar(), gaveta.size)`,
	},
	{
		name: 'debouncedValue',
		code: `const busca = debouncedValue('', 40)

for (const letra of 'atlas') {
	busca.set(busca() + letra)
	await AsyncUtils.sleep(5)
}
console.log('digitado:', busca(), '| para buscar:', JSON.stringify(busca.debounced()))
await AsyncUtils.sleep(80)
console.log('digitado:', busca(), '| para buscar:', JSON.stringify(busca.debounced()))`,
	},
	{
		name: 'toggle',
		code: `const luz = toggle()
luz.on()
console.log(luz())
luz.toggle()
console.log(luz())`,
	},
	{
		name: 'selection',
		code: `const marcados = selection(['a'])
marcados.toggle('b', 'c')
console.log(marcados(), 'são', marcados.size())
marcados.deselect('a')
console.log('tem a?', marcados.has('a'))
marcados.clear()
console.log('vazio?', marcados.isEmpty())`,
	},
	{
		name: 'sort',
		code: `const ordem = sort({ initialKey: 'nome' })
console.log(ordem.key(), ordem.direction())
ordem.toggle('nome')
console.log(ordem.key(), ordem.direction())
ordem.toggle('preco')
console.log(ordem.key(), ordem.direction())`,
	},
	{
		name: 'activeIndex',
		code: `const itens = signal(['maçã', 'pera', 'uva'])
const foco = activeIndex(computed(() => itens().length))

foco.next()
foco.prev()
console.log('último:', itens()[foco()])
itens.set(['maçã'])
console.log('depois de encolher:', itens()[foco()])`,
	},
	{
		name: 'ArrayUtils',
		code: `const compras = [
	{ item: 'pão', setor: 'padaria', preco: 8 },
	{ item: 'leite', setor: 'frios', preco: 6 },
	{ item: 'bolo', setor: 'padaria', preco: 25 },
]
console.log(ArrayUtils.groupBy(compras, (compra) => compra.setor))
const [caros, baratos] = ArrayUtils.partition(compras, (compra) => compra.preco > 7)
console.log('caros:', caros.map((compra) => compra.item), 'baratos:', baratos.map((compra) => compra.item))
console.log(ArrayUtils.range(0, 10, 2))
console.log(ArrayUtils.zip(['a', 'b'], [1, 2]))`,
	},
	{
		name: 'ChunkUtils',
		code: `const linhas = ArrayUtils.range(1, 11)
console.log(ChunkUtils.bySize(linhas, 4))
console.log(ChunkUtils.byWorkers(linhas, 3))`,
	},
	{
		name: 'Cache',
		code: `const cache = new Cache({ maxEntries: 2 })
const calcular = (texto) => cache.getOrSet(texto, () => {
	console.log('calculando', texto)
	return texto.length
})

calcular('um')
calcular('dois')
calcular('um')
calcular('três')
console.log('ficaram:', [...cache.keys()])`,
	},
	{
		name: 'PriorityQueue',
		code: `const fila = new PriorityQueue((esquerda, direita) => esquerda.peso - direita.peso)
fila.push({ nome: 'e-mail', peso: 5 })
fila.push({ nome: 'incêndio', peso: 1 })
fila.push({ nome: 'café', peso: 3 })
while (!fila.isEmpty) console.log(fila.pop().nome)`,
	},
	{
		name: 'AsyncUtils',
		code: `let tentativas = 0
const resposta = await AsyncUtils.retry(async () => {
	tentativas++
	if (tentativas < 3) throw new Error('falhou')
	return 'chegou'
}, 3, 10)
console.log(resposta, 'na tentativa', tentativas)

const dobros = await AsyncUtils.mapConcurrent([1, 2, 3, 4], 2, async (numero) => numero * 2)
console.log(dobros)

try {
	await AsyncUtils.timeout(AsyncUtils.sleep(200), 20)
} catch (erro) {
	console.log(erro instanceof TimeoutError, 'desistiu depois de', erro.ms, 'ms')
}`,
	},
	{
		name: 'Mutex',
		code: `const porta = new Mutex()
const entrar = async (nome) => {
	const sair = await porta.acquire()
	console.log(nome, 'entrou')
	await AsyncUtils.sleep(15)
	console.log(nome, 'saiu')
	sair()
}
await Promise.all([entrar('Ana'), entrar('Beto')])
console.log('trancada?', porta.locked)`,
	},
	{
		name: 'LoadGovernor',
		code: `const esforco = new LoadGovernor({ maximum: 3 })
console.log('começa em', esforco.level())
for (let vez = 0; vez < 12; vez++) esforco.sample(60)
for (let vez = 0; vez < 3; vez++) esforco.sample(30)
console.log('com a tela travando:', esforco.level())
for (let vez = 0; vez < 20; vez++) esforco.sample(60)
console.log('com folga de novo:', esforco.level())`,
	},
	{
		name: 'FunctionUtils',
		code: `const lento = FunctionUtils.memoize((numero) => {
	console.log('conta de', numero)
	return numero ** 2
})
console.log(lento(12), lento(12))

const avisar = FunctionUtils.debounce((texto) => console.log('avisou:', texto), 20)
avisar('um')
avisar('dois')
avisar('três')
await AsyncUtils.sleep(50)`,
	},
	{
		name: 'StringUtils',
		code: `console.log(StringUtils.noAccent('Coração não é pão'))
console.log(StringUtils.toKebabCase('minhaVariavelLonga'))
console.log(StringUtils.capitalizeAll('ana maria braga', ' '))
console.log(StringUtils.padLeft('7', '0', 3))`,
	},
	{
		name: 'RegexUtils',
		code: `console.log(RegexUtils.escapeReservedKeys('R$ 10.50 (à vista)'))
console.log(RegexUtils.stripNonDigits('(81) 99999-1234'))
console.log(RegexUtils.isUuid(IdUtils.uuid()))`,
	},
	{
		name: 'AhoCorasick',
		code: `const busca = AhoCorasick.compile('mar', 'marinha', 'rio')
const texto = 'a marinha saiu do rio para o mar'
for (const achado of busca.scan(texto)) console.log(achado)`,
	},
	{
		name: 'Mask',
		code: `const telefone = Mask.of('(00) 00000-0000')
console.log(telefone.format('81999991234'))
console.log(Mask.apply('12345678', '00000-000'))
console.log(Mask.valid('50030-230', '00000-000'))`,
	},
	{
		name: 'Decimal',
		code: `console.log('Number:', 0.1 + 0.2)
console.log('Decimal:', String(Decimal.from('0.1').add('0.2')))
console.log('100 em 3 partes:', Decimal.allocate('100', [1, 1, 1], 2).map(String))`,
	},
	{
		name: 'MathUtils',
		code: `console.log(MathUtils.clamp(130, 0, 100))
console.log(MathUtils.map(5, 0, 10, 0, 360))
console.log(MathUtils.lerp(10, 20, 0.25))
console.log(MathUtils.median(9, 1, 5), MathUtils.average(9, 1, 5))`,
	},
	{
		name: 'ChecksumUtils',
		code: `const cartaoDeTeste = '4111111111111111'
console.log('Luhn:', ChecksumUtils.luhnValid(cartaoDeTeste))
console.log('dígito que falta:', ChecksumUtils.luhnDigit(cartaoDeTeste.slice(0, -1)))
console.log('módulo 97:', ChecksumUtils.mod97('3214282912345698765432161182'))`,
	},
	{
		name: 'BitwiseUtils',
		code: `const PERMISSAO = { ler: 1, escrever: 2, apagar: 4 }
let minhas = BitwiseUtils.enable(0, PERMISSAO.ler, PERMISSAO.escrever)
console.log(minhas, BitwiseUtils.enabledKeys(minhas, PERMISSAO))
minhas = BitwiseUtils.toggle(minhas, PERMISSAO.escrever)
console.log('pode escrever?', BitwiseUtils.isEnabled(minhas, PERMISSAO.escrever))`,
	},
	{
		name: 'Random',
		code: `const sorteio = new Random('atlas')
console.log(sorteio.int(1, 6), sorteio.range(0, 10).toFixed(2))
console.log(sorteio.shuffle(['a', 'b', 'c', 'd']))
console.log(sorteio.weighted([{ value: 'comum', weight: 9 }, { value: 'raro', weight: 1 }]))
console.log('igual de novo:', new Random('atlas').int(1, 6))`,
	},
	{
		name: 'SeriesUtils',
		code: `const tempos = [12, 15, 11, 90, 14, 13]
console.log(SeriesUtils.summary(tempos))
console.log(SeriesUtils.movingAverage(tempos, 3).map((valor) => valor.toFixed(1)))`,
	},
	{
		name: 'Color',
		code: `const roxo = new Color('#7c5cff')
console.log(roxo.to('oklch').toString())
console.log('contraste com branco:', roxo.contrast(new Color('white')).toFixed(2))
console.log('meio do caminho até o verde:', ColorUtils.toHex(roxo.mix(new Color('#19b37d'))))`,
	},
	{
		name: 'TonalPalette',
		code: `const paleta = new TonalPalette('#e0a23c', 'ouro')
for (const tom of [10, 30, 50, 70, 90]) console.log(tom, ColorUtils.toHex(paleta.get(tom)))
const fundo = paleta.get(30)
console.log('texto legível sobre 30:', ColorUtils.toHex(paleta.onColor(fundo)))`,
	},
	{
		name: 'SpringUtils',
		code: `const mola = { stiffness: 170, damping: 14, mass: 1 }
let estado = { value: 0, velocity: 0 }
for (let passo = 1; passo <= 60; passo++) {
	estado = SpringUtils.advance(estado, 100, mola, 1 / 60)
	if (passo % 10 === 0) console.log((passo / 60).toFixed(2) + 's', '█'.repeat(Math.round(estado.value / 4)), estado.value.toFixed(1))
}`,
	},
	{
		name: 'EasingUtils',
		code: `const curva = EasingUtils.cubicBezier(0.3, 1.4, 0.5, 1)
for (const parte of [0, 0.25, 0.5, 0.75, 1]) console.log(parte, EasingUtils.easeInOut(parte).toFixed(3), curva(parte).toFixed(3))`,
	},
	{
		name: 'Keymap',
		code: `const atalhos = new Keymap({
	actions: {
		salvar: { keys: 'Ctrl+S', run: () => console.log('salvou') },
		buscar: { keys: 'Ctrl+K', run: () => console.log('buscou') },
	},
})
const tecla = (key, code) => ({ key, code, ctrlKey: true, altKey: false, shiftKey: false, metaKey: false })

atalhos.keydown(tecla('s', 'KeyS'))
console.log('problema:', atalhos.problemWith('salvar', 'Ctrl+K'))
atalhos.bind('salvar', 'Ctrl+G')
atalhos.keydown(tecla('g', 'KeyG'))
console.log(atalhos.combinationOf('salvar'), 'mudou?', atalhos.isChanged('salvar'))`,
	},
	{
		name: 'Menu',
		code: `const menu = new Menu({
	items: [{ value: 'abrir', label: 'Abrir' }, { value: 'novo', label: 'Novo', items: [{ value: 'pasta', label: 'Pasta' }] }],
	children: (item) => item.items,
	onAction: (chave) => console.log('escolheu', chave),
})
const tecla = (key) => menu.keydown({ key, preventDefault() {} })

menu.show()
tecla('ArrowDown')
console.log(menu.parts.item('novo')['aria-haspopup'])
tecla('ArrowRight')
console.log('submenu aberto?', menu.openSubmenu() !== undefined)
tecla('Enter')
console.log('menu aberto?', menu.value())`,
	},
	{
		name: 'ObjectUtils',
		code: `const conta = { nome: 'Ana', endereco: { cidade: 'Recife' } }
console.log(ObjectUtils.valueFromPath(conta, 'endereco.cidade'))
console.log(ObjectUtils.diff({ nome: 'Ana', idade: 30 }, { nome: 'Ana', idade: 31 }))`,
	},
	{
		name: 'ResultUtils',
		code: `const ler = (texto) => ResultUtils.attempt(() => JSON.parse(texto))
console.log(ler('{"a": 1}'))
console.log(ler('{quebrado').ok)
console.log(ResultUtils.unwrapOr(ler('{quebrado'), { a: 0 }))`,
	},
	{
		name: 'PlainDate',
		code: `const vencimento = PlainDate.parse('2027-01-31')
console.log(vencimento.add({ months: 1 }).toString())
console.log(Duration.parse('PT1H30M').toString())
console.log(PlainTime.parse('21:30').add({ minutes: 200 }).toString())`,
	},
	{
		name: 'cnpj',
		code: `console.log(cnpj.isValid('11.222.333/0001-81'))
console.log(cnpj.format('11222333000181'))
console.log(cpf.isValid('111.111.111-11'))`,
	},
]

export const EXAMPLE_BY_NAME: ReadonlyMap<string, TExample> = new Map(EXAMPLES.map((example) => [example.name, example]))
