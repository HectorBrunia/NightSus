export type RoleId = 'ladron' | 'policia' | 'doctor' | 'pueblo' | (string & {})
export type TeamId = 'ladrones' | 'pueblo' | (string & {})

export interface RoleMeta {
  name: string
  team: TeamId
  description: string
  nightPrompt: string | null
}

export const TEAM_NAMES: Record<string, string> = {
  ladrones: 'Los ladrones',
  pueblo: 'El pueblo',
}

export const ROLE_META: Record<string, RoleMeta> = {
  ladron: {
    name: 'Ladrón',
    team: 'ladrones',
    description: 'De noche, junto a los otros ladrones, elegís a quién matar. De día, disimulá.',
    nightPrompt: '¿A quién quieren matar?',
  },
  policia: {
    name: 'Policía',
    team: 'pueblo',
    description: 'Cada noche investigás a un jugador y descubrís si es ladrón.',
    nightPrompt: '¿A quién querés investigar?',
  },
  doctor: {
    name: 'Doctor',
    team: 'pueblo',
    description: 'Cada noche elegís a alguien para salvar. No podés repetir dos noches seguidas.',
    nightPrompt: '¿A quién querés salvar?',
  },
  pueblo: {
    name: 'Pueblo',
    team: 'pueblo',
    description: 'No tenés poderes. Usá el debate para encontrar a los ladrones.',
    nightPrompt: '¿De quién sospechás?',
  },
}
