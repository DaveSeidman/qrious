import { useEffect, useMemo, useState } from 'react'
import QRMaze from './components/QRMaze.jsx'
import { createFixedExperiment } from './qr/fixedExperiment.js'

export default function App() {
  const experiment = useMemo(() => createFixedExperiment(), [])
  const [drawnPath, setDrawnPath] = useState([])
  const [solved, setSolved] = useState(false)

  useEffect(() => {
    function completeFromKeyboard(event) {
      const target = event.target
      const isEditable = target instanceof HTMLElement && (
        target.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      )
      if (isEditable || event.key.toLowerCase() !== 'c') return
      setDrawnPath(experiment.maze.solution)
      setSolved(true)
    }

    window.addEventListener('keydown', completeFromKeyboard)
    return () => window.removeEventListener('keydown', completeFromKeyboard)
  }, [experiment])

  return (
    <main>
      <section className="game">
        <div className="board-column">
          <h1>complete the code</h1>
          <QRMaze
            experiment={experiment}
            drawnPath={drawnPath}
            setDrawnPath={setDrawnPath}
            solved={solved}
            setSolved={setSolved}
            debug={false}
          />
        </div>
      </section>
    </main>
  )
}
