import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from './socket'

const here = path.dirname(fileURLToPath(import.meta.url))
const staticDir = path.resolve(here, '../../client/dist')
// En desarrollo el puerto es fijo: PORT puede venir pensado para Vite.
const port = process.argv.includes('--dev') ? 3000 : Number(process.env.PORT ?? 3000)

const { httpServer } = createServer({ staticDir })
httpServer.listen(port, () => console.log(`MafioOcchi escuchando en http://localhost:${port}`))
