import { registerApps } from './registry'
import { buscaApp, calendarioApp, concorrenciaApp, configuracoesApp, controlesApp, criadorApp, dinheiroApp, equalizadorApp, feedbackApp, formularioApp, graficosApp, ajudaApp, historicoApp, janelasApp, mascarasApp, monitorApp, navegadorApp, papelDeParedeApp, relogioApp, temasApp, vidaApp, virtualApp, visualizadorApp, vitrineApp } from '../core/app-definitions'

export const CATALOG_ORDER = [vitrineApp, controlesApp, formularioApp, graficosApp, visualizadorApp, equalizadorApp, navegadorApp, criadorApp, janelasApp, virtualApp, monitorApp, temasApp, ajudaApp, mascarasApp, calendarioApp, relogioApp, concorrenciaApp, historicoApp, buscaApp, dinheiroApp, vidaApp, papelDeParedeApp, configuracoesApp, feedbackApp]

export function registerCatalog(identifiers: readonly string[]): void {
	registerApps(CATALOG_ORDER.filter((definition) => identifiers.includes(definition.id)))
}
