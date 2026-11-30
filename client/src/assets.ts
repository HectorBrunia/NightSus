import { AVATAR_IDS, SPRAY_IDS, type AvatarId, type RoleId, type SprayId } from '@nightsus/shared'

// Único lugar con rutas a imágenes. Los archivos viven en client/public/assets/mafia/.
const base = '/assets/mafia'

export const assets = {
  avatars: Object.fromEntries(AVATAR_IDS.map((id) => [id, `${base}/avatars/${id}.webp`])) as Record<AvatarId, string>,
  sprays: Object.fromEntries(SPRAY_IDS.map((id) => [id, `${base}/sprays/${id}.webp`])) as Record<SprayId, string>,
  backgrounds: {
    dia: `${base}/backgrounds/dia.webp`,
    noche: `${base}/backgrounds/noche.webp`,
    taberna: `${base}/backgrounds/taberna.webp`,
  },
  icons: {
    farol: `${base}/icons/farol.webp`,
    luna: `${base}/icons/luna.webp`,
    sol: `${base}/icons/sol.webp`,
    urna: `${base}/icons/urna.webp`,
  },
  roles: {
    mafioso: `${base}/roles/mafioso.webp`,
    detective: `${base}/roles/detective.webp`,
    medico: `${base}/roles/medico.webp`,
    aldeano: `${base}/roles/aldeano.webp`,
  },
} as const

/** Ilustración de cada rol (por id interno). Solo se usa para el rol propio o roles ya revelados. */
const ROLE_ART: Record<string, string> = {
  ladron: assets.roles.mafioso,
  policia: assets.roles.detective,
  doctor: assets.roles.medico,
  pueblo: assets.roles.aldeano,
}

export function roleArt(roleId: RoleId | null | undefined): string {
  return (roleId && ROLE_ART[roleId]) || assets.roles.aldeano
}

export function avatarSrc(avatarId: string): string {
  return (assets.avatars as Record<string, string>)[avatarId] ?? assets.avatars.panadera
}

export function spraySrc(sprayId: string): string | null {
  return (assets.sprays as Record<string, string>)[sprayId] ?? null
}

/** Todo lo que conviene tener cargado antes de mostrar el juego. */
export const PRELOAD: string[] = [
  ...Object.values(assets.backgrounds),
  ...Object.values(assets.icons),
  ...Object.values(assets.avatars),
  ...Object.values(assets.roles),
  ...Object.values(assets.sprays),
]
