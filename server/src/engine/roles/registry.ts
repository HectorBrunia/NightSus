import type { RoleId } from '@mafioocchi/shared'
import { doctor, ladron, policia, pueblo } from './builtin'
import type { RoleDefinition } from './types'

export type { RoleDefinition, NightContext, PhaseHook, WinCondition } from './types'

const roles = new Map<RoleId, RoleDefinition>()

export function registerRole(def: RoleDefinition): void {
  roles.set(def.id, def)
}

export function unregisterRole(id: RoleId): void {
  roles.delete(id)
}

export function getRole(id: RoleId): RoleDefinition {
  const def = roles.get(id)
  if (!def) throw new Error(`Rol desconocido: ${id}`)
  return def
}

export function allRoles(): RoleDefinition[] {
  return [...roles.values()]
}

for (const r of [ladron, policia, doctor, pueblo]) registerRole(r)
