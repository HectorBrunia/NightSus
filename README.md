# Night Sus

El Mafia, el juego de deducción social que se juega en Argentina, en versión web. Cada jugador usa su propio celular. La app reparte los roles en secreto, maneja la noche y el día y cuenta los votos. El debate sigue pasando en la mesa, cara a cara.

## Cómo se juega

1. Alguien crea una sala y comparte el código de 4 letras o el QR. Los demás entran desde el navegador, sin instalar nada.
2. En la sala de espera cada uno elige su personaje entre los 8 del pueblo (es solo su cara: no dice nada del rol) y se marca listo. Con 5 jugadores o más, el anfitrión empieza. Cada uno da vuelta su carta y ve su rol en secreto:
   - **Mafia:** de noche, junto al resto de la mafia, elige a quién eliminar.
   - **Detective:** de noche investiga a alguien y descubre si es de la mafia.
   - **Médico:** de noche protege a alguien. Puede protegerse a sí mismo, pero no a la misma persona dos noches seguidas.
   - **Aldeano:** no tiene poderes. De noche también elige a alguien (de quien sospecha), para que nadie se delate por no tocar el celular.
3. **Día:** la app anuncia quién murió. Se debate en la mesa y el host abre la votación.
4. **Votación:** cada uno elige a quién echar y puede cambiar su voto mientras se sigue debatiendo. Cuando está seguro, lo confirma. Cuando confirmaron todos, se cuentan los votos: se echa a alguien solo si lo vota más de la mitad de los vivos. Al terminar se muestra quién votó a quién.
5. Gana el pueblo si expulsa a toda la mafia. Gana la mafia si llega a ser tan numerosa como el resto.

Durante el día y la votación se pueden mandar **reacciones** (sospecha, risa, enojo…) que aparecen sobre tu personaje en el celular de todos. Hay un **chat** siempre abierto, y en la votación se ve en vivo cuántos votos tiene cada uno y quién lo vota.

Al amanecer, cada uno recibe en privado lo que le pasó: si lo atacaron y el médico lo salvó, si el médico lo cuidó o si el detective lo investigó.

Los **eliminados** siguen jugando a su manera: tienen el chat del **cementerio** (solo lo leen otros eliminados hasta que termina la partida) y **reacciones fantasma** que solo ven ellos. Así pueden comentar sin ayudar a los vivos.

El anfitrión puede elegir cuántos integrantes tiene la mafia y si se revela el rol de quien muere. También puede sacar a un jugador que se fue y aceptar a alguien que quiere volver desde otro celular.

## Correrlo en tu compu

Requiere Node 20 o más nuevo.

```powershell
npm install
```

```powershell
npm run dev
```

Abrí http://localhost:5173. El servidor corre en el puerto 3000 y Vite le pasa el tráfico de Socket.IO.

Tests (motor de reglas, salas, una partida completa por sockets y componentes del cliente):

```powershell
npm test
```

Build de producción. Un solo proceso sirve la web y el socket:

```powershell
npm run build
```

```powershell
npm start
```

## Despliegue en Render

El repo trae un `render.yaml`. En Render, elegí **New → Blueprint**, conectá el repositorio de GitHub y listo. El plan gratis se duerme cuando no se usa, así que la primera carga puede tardar unos 30 segundos.

## Arquitectura

```
shared/   tipos compartidos: roles, acciones, eventos, PlayerView
server/   Node + Express + Socket.IO
  engine/ motor de reglas puro: (estado, acción, rng) → estado
client/   React + Vite, mobile-first, estética de pueblo medieval
          (assets en client/public/assets/mafia, rutas en client/src/assets.ts)
```

- **El servidor manda.** El estado completo de cada sala vive solo en el servidor, en memoria. Los celulares envían intenciones ("voto a X") y reciben una vista personalizada, `viewFor(estado, jugador)`. Ningún mensaje lleva roles ajenos, y hay tests que lo verifican.
- **Motor puro y determinista.** Las reglas son funciones sin I/O, con el azar inyectado, así se testean sin sockets.
- **Roles como módulos.** Cada rol define su bando, su acción de noche (con prioridad) y, si quiere, su propia condición de victoria. Para agregar un rol nuevo alcanza con escribir su módulo en `server/src/engine/roles/` y registrarlo.
- **Reconexión.** Cada jugador guarda un token en el celular. Si la pantalla se bloquea o se recarga la página, vuelve a su lugar.
