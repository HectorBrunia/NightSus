import { assets } from '../assets'

export type Theme = 'night' | 'day' | 'blood' | 'tavern'

/**
 * El pueblo por capas: cielo, estrellas, la ilustración panorámica arriba, faroles, brillo y niebla.
 * Todo decorativo (aria-hidden); el tema sale del estado real de la partida.
 */
export function VillageBackground({ theme }: { theme: Theme }) {
  return (
    <div className="village" data-theme={theme} aria-hidden>
      <div className="layer sky-night" />
      <div className="layer sky-day" />
      <div className="layer sky-blood" />
      <div className="layer stars" />
      <div className="layer glow" />
      <div className="town">
        <img className="town-night" src={assets.backgrounds.noche} alt="" />
        <img className="town-day" src={assets.backgrounds.dia} alt="" />
      </div>
      <img className="lantern left" src={assets.icons.farol} alt="" />
      <img className="lantern right" src={assets.icons.farol} alt="" />
      <div className="layer fog" />
      {/* Sala de espera: la taberna del pueblo, con el fuego encendido. */}
      <div className="layer tavern">
        <img src={assets.backgrounds.taberna} alt="" />
      </div>
      <div className="layer tavern-glow" />
    </div>
  )
}
