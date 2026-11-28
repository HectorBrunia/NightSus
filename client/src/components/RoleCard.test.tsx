import { render, screen, fireEvent } from '@testing-library/react'
import { useState } from 'react'
import { RoleCard } from './RoleCard'

function Harness() {
  const [flipped, setFlipped] = useState(false)
  return <RoleCard roleId="ladron" flipped={flipped} onFlip={() => setFlipped(true)} />
}

it('la carta no tiene el rol en el DOM hasta que se da vuelta', () => {
  const { container } = render(<Harness />)
  expect(container.textContent).not.toContain('Mafia')
  fireEvent.click(screen.getByRole('button', { name: 'Tocá para ver tu rol' }))
  expect(screen.getByText('Mafia')).toBeInTheDocument()
  expect(screen.getByText('La mafia')).toBeInTheDocument()
})
