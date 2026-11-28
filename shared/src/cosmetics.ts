/** Avatares públicos del pueblo. Son independientes del rol secreto. */
export const AVATAR_IDS = ['panadera', 'herrero', 'granjero', 'anciano', 'viajero', 'estudiante', 'aldeana', 'abuela'] as const
export type AvatarId = (typeof AVATAR_IDS)[number]

export const AVATAR_NAMES: Record<AvatarId, string> = {
  panadera: 'Panadera',
  herrero: 'Herrero',
  granjero: 'Granjero',
  anciano: 'Anciano',
  viajero: 'Viajero',
  estudiante: 'Estudiante',
  aldeana: 'Aldeana',
  abuela: 'Abuela',
}

/** Reacciones que se pueden mandar durante la partida. */
export const SPRAY_IDS = [
  'sospecha',
  'risa',
  'enojo',
  'nervios',
  'aplausos',
  'pulgar-arriba',
  'pulgar-abajo',
  'corazon',
  'farol',
] as const
export type SprayId = (typeof SPRAY_IDS)[number]

export const SPRAY_NAMES: Record<SprayId, string> = {
  sospecha: 'Sospecha',
  risa: 'Risa',
  enojo: 'Enojo',
  nervios: 'Nervios',
  aplausos: 'Aplausos',
  'pulgar-arriba': 'De acuerdo',
  'pulgar-abajo': 'En desacuerdo',
  corazon: 'Cariño',
  farol: 'Farol',
}

/** Milisegundos mínimos entre dos sprays del mismo jugador (lo valida el servidor). */
export const SPRAY_COOLDOWN_MS = 2500
