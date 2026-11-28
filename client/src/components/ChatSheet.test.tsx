import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { ChatMessage } from '@nightsus/shared'
import { ChatPanel } from './ChatSheet'

const msg = (id: string, text: string, channel: ChatMessage['channel'] = 'general'): ChatMessage => ({
  id, playerId: 'p2', name: 'Beto', avatarId: 'herrero', text, channel, at: 0,
})

it('muestra los mensajes y manda uno nuevo', async () => {
  const send = vi.fn(async () => ({ ok: true as const }))
  render(<ChatPanel messages={[msg('1', 'hola'), msg('2', 'buu', 'cementerio')]} meId="p1" ghost={false} send={send} />)
  expect(screen.getByText('hola')).toBeInTheDocument()
  expect(screen.getByText('buu').closest('.msg')).toHaveClass('ghost')
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '  sospecho de Beto ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
  expect(send).toHaveBeenCalledWith('sospecho de Beto')
  await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''))
})

it('un eliminado escribe al cementerio', () => {
  render(<ChatPanel messages={[]} meId="p1" ghost send={vi.fn()} />)
  expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', expect.stringMatching(/cementerio/i))
})
