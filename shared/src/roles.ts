// Los ids internos ('ladron', 'policia', 'doctor', 'pueblo') no cambian; lo que ve el jugador sí.
export type RoleId = 'ladron' | 'policia' | 'doctor' | 'pueblo' | (string & {})
export type TeamId = 'ladrones' | 'pueblo' | (string & {})

export interface RoleMeta {
  name: string
  team: TeamId
  description: string
  /** Cómo gana su bando. */
  goal: string
  nightPrompt: string | null
}

export const TEAM_NAMES: Record<string, string> = {
  ladrones: 'La mafia',
  pueblo: 'El pueblo',
}

export const ROLE_META: Record<string, RoleMeta> = {
  ladron: {
    name: 'Mafia',
    team: 'ladrones',
    description: 'Cada noche, junto al resto de la mafia, elegís a quién eliminar. De día, disimulá.',
    goal: 'Ganan cuando la mafia es tan numerosa como el resto del pueblo.',
    nightPrompt: '¿A quién eliminan esta noche?',
  },
  policia: {
    name: 'Detective',
    team: 'pueblo',
    description: 'Cada noche investigás a alguien y descubrís si pertenece a la mafia.',
    goal: 'Ganan cuando el pueblo expulsa a toda la mafia.',
    nightPrompt: '¿A quién querés investigar?',
  },
  doctor: {
    name: 'Médico',
    team: 'pueblo',
    description: 'Cada noche protegés a alguien. Podés protegerte a vos, pero no a la misma persona dos noches seguidas.',
    goal: 'Ganan cuando el pueblo expulsa a toda la mafia.',
    nightPrompt: '¿A quién querés proteger?',
  },
  pueblo: {
    name: 'Aldeano',
    team: 'pueblo',
    description: 'No tenés poderes: tu arma es el debate. Descubrí a la mafia antes de que sea tarde.',
    goal: 'Ganan cuando el pueblo expulsa a toda la mafia.',
    nightPrompt: '¿De quién sospechás?',
  },
}
