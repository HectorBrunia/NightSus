# Night Sus — diseño

Fecha: 2026-11-23

## Intención

**Night Sus** es la versión web del juego de deducción social "el Mafia", como se juega en Argentina en reuniones. Cada jugador usa **su propio celular**; la app reemplaza al narrador y a las cartas: reparte roles en secreto, maneja las fases y resuelve las acciones nocturnas. El debate sigue pasando **en la mesa, cara a cara** — la app no lo reemplaza.

Para quién: grupos de amigos en la misma habitación. También es pieza de portafolio del autor (estudiante de AI Engineering), así que debe estar desplegada y accesible por link.

## Objetivos

- Crear una sala o unirse con un código, desde el navegador del celular, sin instalar nada.
- Repartir roles en secreto y que nadie pueda descubrir roles ajenos, ni desde la UI ni inspeccionando el navegador.
- Ciclo noche → día → votación → noche hasta que gane un bando, sin moderador humano.
- Roles fáciles de agregar en el futuro.

## No-objetivos (v1)

- Chat o debate dentro de la app (se debate en persona).
- Cuentas de usuario, historial, ranking, persistencia en base de datos.
- App nativa / tiendas. Notificaciones push.
- Temporizadores de fase (se avanza cuando todos actuaron).
- Partidas a distancia (se puede, pero no se diseña para eso).

## Anti-objetivos (sería un fracaso aunque "funcione")

- Que el servidor mande a un cliente información que ese jugador no debería ver (roles ajenos, quién es el objetivo de los ladrones, resultado del policía).
- Que se pueda deducir el rol de alguien por cómo usa el celular de noche (por ejemplo, que el pueblo no toque nada mientras los demás eligen).
- Que un celular que se bloquea o recarga la página deje al jugador afuera de la partida.

## Restricciones

- Web mobile-first; debe andar en Chrome Android y Safari iOS.
- UI en español (rioplatense).
- Hosting gratuito o casi (Render / Fly.io).

## Enfoques considerados

| Enfoque | Trade-off | Decisión |
|---|---|---|
| **A. Servidor propio Node.js + TypeScript + Socket.IO, cliente React** | Servidor autoritativo: los secretos nunca salen del servidor; control total de reglas; hay que hostear un proceso. | **Elegido** por el usuario. |
| B. Firebase / Supabase sin servidor | Arranque rápido, pero ocultar roles y resolver la noche exige funciones de servidor y reglas de seguridad finas; fácil filtrar datos. | Descartado. |
| C. PartyKit / Cloudflare Durable Objects | Encaja bien (una sala = un objeto), pero más de nicho y con menos ejemplos. | Descartado. |

Lenguaje: TypeScript (elegido por el usuario).

## Reglas del juego (acordadas con el usuario)

### Roles v1

| Rol | Bando | Acción nocturna |
|---|---|---|
| Ladrón | Ladrones | Elige a quién matar |
| Policía | Pueblo | Investiga a un jugador: recibe en privado "es ladrón" / "no es ladrón" |
| Doctor | Pueblo | Elige a quién salvar esa noche |
| Pueblo | Pueblo | Ninguna |

### Configuración de sala (la elige quien crea la sala)

- **Cantidad de ladrones**: por defecto `max(1, floor(jugadores / 4))`, editable (mínimo 1, y menos que la mitad de los jugadores).
- **Revelar rol al morir / ser echado**: sí/no (pedido explícito del usuario). Por defecto: sí.
- Siempre hay 1 policía y 1 doctor.

### Reglas

1. Mínimo 5 jugadores para empezar.
2. Los ladrones se conocen entre sí. Votan una víctima; gana la más votada. Empate entre ladrones → al azar entre las empatadas *(decisión del diseñador)*. Si ningún ladrón vota... no puede pasar: la noche no termina hasta que todos actúen.
3. Policía: el resultado lo ve solo él, apenas confirma su elección.
4. Doctor: puede salvarse a sí mismo; no puede salvar a la misma persona dos noches seguidas. Si salva a la víctima, nadie muere esa noche.
5. Día: se anuncia quién murió (o que nadie murió). Si la configuración lo permite, se revela su rol.
6. Votación: cada jugador vivo vota a un jugador vivo o "nadie". **Puede cambiar su voto hasta confirmarlo; la votación se cuenta cuando confirmaron todos los vivos** (pedido del usuario tras probarla, 2026-11-27). Se echa a alguien solo si recibe **más de la mitad de los votos de los vivos**; si no (incluido empate), no se echa a nadie.
7. Victoria: el pueblo gana cuando no quedan ladrones vivos. Los ladrones ganan cuando los ladrones vivos son ≥ al resto de los vivos. Se chequea después de la noche y después de la votación.
8. Al terminar, se revelan todos los roles a todos.

## Diseño (decisiones del diseñador, salvo lo marcado como del usuario)

### Flujo de pantallas

1. **Inicio**: ingresar nombre → "Crear sala" o "Unirse" (código).
2. **Lobby**: código grande de 4 letras + QR con link directo, lista de jugadores. El creador (host) ve la configuración y el botón "Empezar" (habilitado con ≥5).
3. **Mi rol**: cada uno ve su rol (y, si es ladrón, a sus compañeros). Botón "Listo". Cuando todos están listos → noche.
4. **Noche**: todos ven una lista de jugadores y **todos tocan algo** (anti-objetivo de deducción): ladrones eligen víctima (ven en vivo lo que votan sus compañeros), policía investiga, doctor salva, pueblo "elige a alguien de quien sospecha" (no tiene efecto). La noche termina cuando todos los vivos confirmaron.
5. **Día**: anuncio del resultado de la noche. Mensaje "debatan en la mesa". Botón para abrir la votación (lo toca el host).
6. **Votación**: cada vivo elige (puede cambiar) y después toca "Confirmar voto"; mientras está abierta se muestra solo cuántos confirmaron. Al cerrarse, el resultado es **público: quién votó a quién** (como levantar la mano en la mesa — decisión del usuario).
7. **Fin**: bando ganador y todos los roles. El host puede "Jugar de nuevo" con la misma sala.
8. **Muertos**: pasan a modo espectador; ven las fases pero no roles ajenos (están en la mesa y podrían filtrar).

### Arquitectura

```
NightSus/
  shared/   tipos de mensajes, estados de fase, definición de roles (TS puro)
  server/   Node + Socket.IO; sirve también el build del cliente
  client/   React + Vite, mobile-first
```

Workspaces de npm. Un único servicio desplegado (server sirve el cliente estático) → un solo link.

- **Servidor autoritativo**: el estado completo de cada sala vive en memoria en el servidor. Los clientes solo envían intenciones (`joinRoom`, `nightAction`, `vote`, …) y reciben una **vista personalizada** del estado (`viewFor(playerId)`), calculada en el servidor. Ningún mensaje lleva el estado completo.
- **Motor del juego**: funciones puras `(estado, acción) → estado` sin sockets ni I/O, con RNG inyectable para tests deterministas. Toda la lógica de reglas está acá y se testea con Vitest.
- **Roles como módulos** (alcance acordado con el usuario): cada rol define `id`, `bando`, qué info privada recibe, y **acciones opcionales por fase** (noche, día, votación) con objetivo válido, efecto y prioridad. Cada rol puede aportar además una **condición de victoria propia** (ej. futuro "bufón" que gana si lo echan); las condiciones de victoria son pluggables, no un `if` fijo de pueblo vs. ladrones. La resolución aplica acciones por prioridad (ej: proteger antes que matar). En v1 solo se implementan los 4 roles actuales con acciones nocturnas, pero el motor ya expone los hooks para día/votación y victoria. Agregar un rol = agregar un módulo + su pantalla de acción, sin tocar el resto del motor.
- **Reconexión**: al unirse, el servidor da un token de sesión que se guarda en `localStorage`. Si el celular se bloquea o recarga, el cliente reconecta con ese token y recupera su lugar y su vista. Un jugador desconectado sigue en la partida; la fase espera su acción.
- **Jugadores que se van** (decisión del usuario): el host tiene un botón **"Sacar jugador"**. El sacado cuenta como muerto (su rol se revela o no según la configuración), sus acciones pendientes se descartan y se chequean las condiciones de victoria (ej: si era el último ladrón, gana el pueblo). Si la fase solo esperaba a ese jugador, avanza.
- **Volver desde otro celular** (decisión del usuario): sin token válido no se puede tomar un lugar existente. El jugador pide "volver como X" y **el host aprueba**; recién ahí se emite un token nuevo y el viejo queda invalidado.
- **Salas**: código de 4 letras sin ambigüedades (sin O/0, I/1). Se borran tras ~2 h de inactividad. No hay base de datos: si el servidor se reinicia, se pierden las partidas (aceptable en v1).
- **Host**: si el host se desconecta, sigue siendo host al reconectar. Si sigue desconectado más de 60 s *(decisión del diseñador)*, el rol de host pasa al siguiente jugador conectado (decisión del usuario), para que alguien pueda sacar jugadores o aprobar reingresos.

### Testing

- Tests unitarios del motor: reparto de roles, resolución nocturna (doctor salva, doctor repetido inválido, empate de ladrones), votación (mayoría, empate, "nadie"), condiciones de victoria.
- Test de que `viewFor` nunca incluye roles ajenos (salvo compañeros ladrones, revelaciones configuradas y fin de partida).
- Sacar jugador: muerte, revelación según config, victoria si era el último ladrón, la fase avanza si solo faltaba él.
- Reingreso desde otro dispositivo: rechazado sin aprobación del host; con aprobación, el token viejo deja de funcionar.
- Un rol de prueba con condición de victoria propia, para verificar que los hooks funcionan aunque no se use en v1.
- Test de integración con varios clientes Socket.IO simulando una partida completa.

### Despliegue

Render (o Fly.io), plan gratuito, un servicio web Node. Nota: el plan gratis de Render "duerme" tras inactividad; la primera carga puede tardar ~30 s.

## Lo que queda a criterio del builder

- Librerías de UI/estilos, estructura interna de componentes, librería de QR.
- Formato exacto de los eventos de Socket.IO.
- Estética visual (temática nocturna/mafia, mobile-first).
- Detalles de manejo de errores (código inválido, sala llena, sala ya empezada → no se puede unir salvo reconexión).
