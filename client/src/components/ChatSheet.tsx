import { useEffect, useRef, useState } from 'react'
import { Ghost, Send } from 'lucide-react'
import { ERROR_MESSAGES, type ChatMessage, type ErrorCode, type PlayerId } from '@nightsus/shared'
import { avatarSrc } from '../assets'

type SendResult = { ok: true } | { ok: false; error: ErrorCode }

/** Mensajes + caja para escribir. Los eliminados escriben al cementerio. */
export function ChatPanel({
  messages,
  meId,
  ghost,
  send,
}: {
  messages: ChatMessage[]
  meId: PlayerId
  ghost: boolean
  send: (text: string) => Promise<SendResult>
}) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length])

  const submit = async () => {
    const clean = text.trim()
    if (!clean) return
    const r = await send(clean)
    if (r.ok) {
      setText('')
      setError(null)
    } else setError(ERROR_MESSAGES[r.error])
  }

  return (
    <div className="chat">
      <ol className="chat-list" ref={listRef} aria-live="polite">
        {messages.length === 0 && <li className="muted center">Todavía nadie dijo nada.</li>}
        {messages.map((m) => (
          <li key={m.id} className={`msg${m.channel === 'cementerio' ? ' ghost' : ''}${m.playerId === meId ? ' mine' : ''}`}>
            <img className="msg-avatar" src={avatarSrc(m.avatarId)} alt="" />
            <div className="msg-body">
              <span className="msg-name">
                {m.name}
                {m.channel === 'cementerio' && (
                  <span className="msg-tag">
                    <Ghost size={12} /> cementerio
                  </span>
                )}
              </span>
              <span className="msg-text">{m.text}</span>
            </div>
          </li>
        ))}
      </ol>
      {ghost && <p className="muted" style={{ fontSize: 13 }}>Estás en el cementerio: lo que escribas solo lo leen los eliminados.</p>}
      {error && <p className="error">{error}</p>}
      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <input
          className="ginput"
          value={text}
          maxLength={200}
          enterKeyHint="send"
          placeholder={ghost ? 'Escribí al cementerio…' : 'Escribí un mensaje…'}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="icon-btn" type="submit" aria-label="Enviar" disabled={!text.trim()}>
          <Send size={20} />
        </button>
      </form>
    </div>
  )
}
