# Night Sus

El Mafia, el juego de deducción social que se juega en Argentina, en versión web. Cada jugador usa su propio celular. La app reparte los roles en secreto, maneja la noche y el día y cuenta los votos. El debate sigue pasando en la mesa, cara a cara.

## Cómo se juega

1. Alguien crea una sala y comparte el código de 4 letras o el QR. Los demás entran desde el navegador, sin instalar nada.
2. Con 5 jugadores o más, el host empieza. Cada uno ve su rol en secreto:
   - **Ladrón:** de noche, junto a los otros ladrones, elige a quién matar.
   - **Policía:** de noche investiga a alguien y descubre si es ladrón.
   - **Doctor:** de noche salva a alguien. Puede salvarse a sí mismo, pero no puede repetir a la misma persona dos noches seguidas.
   - **Pueblo:** no tiene poderes. De noche también elige a alguien (de quien sospecha), para que nadie se delate por no tocar el celular.
3. **Día:** la app anuncia quién murió. Se debate en la mesa y el host abre la votación.
4. **Votación:** cada uno elige a quién echar y puede cambiar su voto mientras se sigue debatiendo. Cuando está seguro, lo confirma. Cuando confirmaron todos, se cuentan los votos: se echa a alguien solo si lo vota más de la mitad de los vivos. Al terminar se muestra quién votó a quién.
5. Gana el pueblo si echa a todos los ladrones. Ganan los ladrones si llegan a ser tantos como el resto.

El host puede elegir cuántos ladrones hay y si se revela el rol de quien muere. También puede sacar a un jugador que se fue y aceptar a alguien que quiere volver desde otro celular.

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
client/   React + Vite, mobile-first
```

- **El servidor manda.** El estado completo de cada sala vive solo en el servidor, en memoria. Los celulares envían intenciones ("voto a X") y reciben una vista personalizada, `viewFor(estado, jugador)`. Ningún mensaje lleva roles ajenos, y hay tests que lo verifican.
- **Motor puro y determinista.** Las reglas son funciones sin I/O, con el azar inyectado, así se testean sin sockets.
- **Roles como módulos.** Cada rol define su bando, su acción de noche (con prioridad) y, si quiere, su propia condición de victoria. Para agregar un rol nuevo alcanza con escribir su módulo en `server/src/engine/roles/` y registrarlo.
- **Reconexión.** Cada jugador guarda un token en el celular. Si la pantalla se bloquea o se recarga la página, vuelve a su lugar.
