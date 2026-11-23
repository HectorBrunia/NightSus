import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from './socket'

const here = path.dirname(fileURLToPath(import.meta.url))
const staticDir = path.resolve(here, '../../client/dist')
const port = Number(process.env.PORT ?? 3000)

const { httpServer } = createServer({ staticDir })
httpServer.listen(port, () => console.log(`MafioOcchi escuchando en http://localhost:${port}`))
