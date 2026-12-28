import { registerApps } from './registry'
import { acessibilidadeApp, arquivosApp, bibliotecaApp, tabelaApp, blocoDeNotasApp, calculadoraApp, cameraApp, imagensApp, terminalApp, buscaApp, calendarioApp, concorrenciaApp, configuracoesApp, controlesApp, criadorApp, dinheiroApp, equalizadorApp, feedbackApp, formularioApp, graficosApp, ajudaApp, historicoApp, janelasApp, mascarasApp, monitorApp, navegadorApp, papelDeParedeApp, relogioApp, temasApp, vidaApp, virtualApp, visualizadorApp, vitrineApp } from '../core/app-definitions'

export const CATALOG_ORDER = [vitrineApp, bibliotecaApp, controlesApp, formularioApp, graficosApp, visualizadorApp, equalizadorApp, navegadorApp, criadorApp, janelasApp, virtualApp, tabelaApp, monitorApp, temasApp, ajudaApp, mascarasApp, calendarioApp, relogioApp, concorrenciaApp, historicoApp, buscaApp, dinheiroApp, vidaApp, papelDeParedeApp, configuracoesApp, acessibilidadeApp, feedbackApp, arquivosApp, blocoDeNotasApp, imagensApp, cameraApp, terminalApp, calculadoraApp]

export function registerCatalog(identifiers: readonly string[]): void {
	registerApps(CATALOG_ORDER.filter((definition) => identifiers.includes(definition.id)))
}
