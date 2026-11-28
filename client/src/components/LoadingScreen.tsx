import { useEffect, useState } from 'react'

const MESSAGES = ['El pueblo comienza a despertar…', 'Encendiendo los faroles…', 'Preparando los roles…', 'Las sombras esconden secretos…']

/** Precarga las imágenes y muestra el progreso real. Llama a onDone cuando terminó. */
export function useImagePreload(urls: string[]) {
  const [loaded, setLoaded] = useState(0)
  useEffect(() => {
    let alive = true
    for (const url of urls) {
      const img = new Image()
      const done = () => alive && setLoaded((n) => n + 1)
      img.onload = done
      img.onerror = done // una imagen rota no debe trabar la carga
      img.src = url
    }
    return () => {
      alive = false
    }
  }, [urls])
  return urls.length === 0 ? 1 : Math.min(1, loaded / urls.length)
}

export function LoadingScreen({ progress }: { progress: number }) {
  const msg = MESSAGES[Math.min(MESSAGES.length - 1, Math.floor(progress * MESSAGES.length))]
  return (
    <div className="loading" role="status" aria-live="polite">
      <div className="wood sign" style={{ marginBottom: 'auto', marginTop: '38vh' }}>
        <h1>Night Sus</h1>
        <p>Juego de deducción del pueblo</p>
      </div>
      <div className="bar" aria-hidden>
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      <p className="progress">{msg}</p>
    </div>
  )
}
