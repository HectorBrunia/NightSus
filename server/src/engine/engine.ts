import { kickPlayer, leaveRoom, setConnected, transferHost } from './admin'
import { castVote, confirmVote, continueToNight, openVoting, playAgain } from './day'
import { joinRoom, markReady, setAvatar, startGame, toggleReady, updateSettings } from './lobby'
import { submitNightAction } from './night'
import { fail, ok, type GameAction, type GameState, type Result, type Rng } from './types'

export function applyAction(s: GameState, a: GameAction, rng: Rng): Result {
  switch (a.type) {
    case 'join':
      return joinRoom(s, { id: a.id, name: a.name })
    case 'setConnected':
      return ok(setConnected(s, a.playerId, a.connected))
    case 'transferHost':
      return ok(transferHost(s))
    case 'updateSettings':
      return updateSettings(s, a.actorId, a.settings)
    case 'start':
      return startGame(s, a.actorId, rng)
    case 'ready':
      return markReady(s, a.actorId)
    case 'nightAction':
      return submitNightAction(s, a.actorId, a.targetId, rng)
    case 'openVoting':
      return openVoting(s, a.actorId)
    case 'vote':
      return castVote(s, a.actorId, a.targetId)
    case 'confirmVote':
      return confirmVote(s, a.actorId)
    case 'continueToNight':
      return continueToNight(s, a.actorId)
    case 'kick':
      return kickPlayer(s, a.actorId, a.targetId, rng)
    case 'playAgain':
      return playAgain(s, a.actorId)
    case 'leave':
      return leaveRoom(s, a.actorId, rng)
    case 'setAvatar':
      return setAvatar(s, a.actorId, a.avatarId)
    case 'toggleReady':
      return toggleReady(s, a.actorId)
    default:
      // Mensajes malformados de un cliente no rompen el servidor.
      return fail('WRONG_PHASE')
  }
}
