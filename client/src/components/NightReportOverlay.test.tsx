import { render, screen, fireEvent } from '@testing-library/react'
import { NightReportOverlay, reportLines } from './NightReportOverlay'

const base = { attacked: false, protected: false, investigated: false, killed: false }

it('arma los mensajes según lo que pasó', () => {
  expect(reportLines({ ...base, attacked: true, killed: true }).map((l) => l.kind)).toEqual(['killed'])
  expect(reportLines({ ...base, attacked: true, protected: true }).map((l) => l.kind)).toEqual(['saved'])
  expect(reportLines({ ...base, protected: true, investigated: true }).map((l) => l.kind)).toEqual(['protected', 'investigated'])
  expect(reportLines(base)).toEqual([])
})

it('muestra el aviso y se cierra al tocar', () => {
  render(<NightReportOverlay report={{ ...base, attacked: true, protected: true }} />)
  expect(screen.getByText(/el médico te salvó/i)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Seguir' }))
  expect(screen.queryByText(/el médico te salvó/i)).toBeNull()
})

it('no muestra nada si no pasó nada', () => {
  const { container } = render(<NightReportOverlay report={null} />)
  expect(container).toBeEmptyDOMElement()
})
