# Night Sus — rediseño visual "pueblo medieval" (plan)

Basado en el brief de estética del usuario (2026-11-27) y en el kit de assets `mafia-assets-react-ts.zip`.

## Análisis del estado actual

- **Cliente:** React 18 + Vite + CSS plano (`client/src/styles.css`). No usa librerías de UI. Pantallas: Home, Lobby, RoleReveal, Night, Day, Voting, VoteResult, Ended. Componentes: PlayerPicker, Roster, HostPanel, RejoinRequests y Progress. El estado viene de `useGame`, que trae la `PlayerView` del servidor.
- **Servidor:** es autoritativo. El motor de reglas es puro y hay una vista por jugador (`viewFor`). Los eventos van por Socket.IO.
- **Fases reales:** lobby → roles → night → day → voting → voteResult → (night | ended). El "amanecer" es la entrada a `day` y la "eliminación" es `voteResult`.
- **Lo que no existe y se deja fuera** (no hay soporte en el juego): chat, temporizadores, voz, salas públicas y nombre de sala. El debate es en persona, como dice el diseño original. Sonido: no hay audios en el kit, así que queda fuera por ahora.

## Assets del kit (inspeccionados)

| Grupo | Archivos | Tamaño | Uso |
|---|---|---|---|
| avatars | abuela, aldeana, anciano, estudiante, granjero, herrero, panadera, viajero | 320² RGBA | avatar público elegible |
| roles | mafioso, detective, medico, aldeano | 320² RGBA | carta de rol (privada) |
| icons | farol, luna, sol, urna | 320² RGBA | ambientación, urna de votación |
| sprays | aplausos, corazon, enojo, farol, nervios, pulgar-abajo, pulgar-arriba, risa, sospecha | 128² RGBA | reacciones |
| backgrounds | dia, noche | ~356×145 | banda superior del pueblo; el resto del cielo es CSS |
| ui | panel-madera, panel-pergamino | ~130×90 | no se usan: los paneles se hacen en CSS para que no se deformen |

## Decisiones del usuario (2026-11-27)

- Se autorizan cambios en el servidor para: avatar elegible, sprays (con límite de frecuencia en el servidor) y "Listo" en el lobby.
- Nombre: logo **Night Sus**. Los roles se muestran como **Mafia, Detective, Médico, Aldeano**. Los ids internos (`ladron`, `policia`, `doctor`, `pueblo`) no cambian.

## Etapas

1. **Servidor:**
   - `avatarId` público por jugador: se asigna automáticamente al entrar y se cambia con `setAvatar` (solo en el lobby).
   - `toggleReady` en el lobby, que no bloquea el inicio.
   - Evento `spray:send` / `spray`: no se permite de noche ni para muertos durante la partida, y hay un cooldown de 2,5 s validado en el servidor.
   - Nombres de rol nuevos en `ROLE_META`.
2. **Fundamentos visuales:**
   - Tokens del brief (Parchment, Wood, Mafia, Gold, Village, Night, Mystery, Text, Cream).
   - Fuentes Cinzel + Nunito.
   - `VillageBackground` por capas: cielo CSS, estrellas, luna o sol, banda del pueblo, faroles y niebla, ligado a la fase real.
   - Componentes base: GameButton, Panel (parchment/wood), PhaseBanner, PlayerAvatar con estados.
   - Manifest tipado `assets.ts`.
3. **Pantallas:**
   - Carga con progreso real de precarga de assets.
   - Menú y lobby: código copiable, QR, avatar elegible, Listo, entrada y salida animadas.
   - Carta de rol con giro 3D.
   - Noche con tarjetas de personajes.
   - Amanecer con pergamino.
   - Votación como asamblea, con urna al confirmar.
   - Eliminación con sello, lápida y desaturación.
   - Final distinto según quién gane.
4. **Sprays:** BottomSheet con el selector y un spray que aparece animado sobre el avatar.
5. **Verificación:** tests y tsc, prueba en el navegador a 375×812, `prefers-reduced-motion`, sin scroll horizontal.

Dependencias nuevas: `motion` (animaciones de entrada y salida en las listas) y `lucide-react` (iconos funcionales). Las animaciones ambientales son CSS (transform/opacity).

Regla de oro: ningún componente visual recibe ni deduce el rol de otro jugador. Los avatares son independientes del rol.
