import { useEffect, useMemo, useRef } from 'react'
import { cloneMatrix } from '../qr/generateQR.js'
import { decodeMazeVisual } from '../qr/decodeMazeVisual.js'
import { advanceRoute, nearestRouteCell } from '../maze/routeInteraction.js'
import { highlightedShapesForPath, paintedShapesForPath } from '../maze/paintVisual.js'

const same = (a, b) => a.x === b.x && a.y === b.y

export function paintPath(locked, path, paintByCell) {
  const matrix = cloneMatrix(locked)
  path.forEach(({ x, y }) => {
    for (const module of paintByCell.get(`${x},${y}`) || []) matrix[module.y][module.x] = true
  })
  return matrix
}

export default function QRMaze({ experiment, drawnPath, setDrawnPath, solved, setSolved, debug }) {
  const svg = useRef(null)
  const drawing = useRef(false)
  const { maze, size } = experiment
  const cursor = drawnPath[drawnPath.length - 1]
  const paintedShapes = useMemo(() => paintedShapesForPath(experiment, drawnPath), [experiment, drawnPath])
  const highlightedShapes = useMemo(() => highlightedShapesForPath(experiment, drawnPath), [experiment, drawnPath])
  const debugFinalShapes = useMemo(() => paintedShapesForPath(experiment, maze.solution), [experiment, maze.solution])

  useEffect(() => {
    if (!solved && drawnPath.length && same(drawnPath[drawnPath.length - 1], maze.target)) {
      setSolved(decodeMazeVisual(experiment, drawnPath) === experiment.payload)
    }
  }, [drawnPath, experiment, maze.target, setSolved, solved])

  function guidePoint(event) {
    const box = svg.current.getBoundingClientRect()
    return {
      x: ((event.clientX - box.left) / box.width) * (size + 8) - 5,
      y: ((event.clientY - box.top) / box.height) * (size + 8) - 5,
    }
  }

  function start(event) {
    const point = guidePoint(event)
    if (solved) return

    if (drawnPath.length) {
      const resumeCell = nearestRouteCell(point.x, point.y, maze.traversable, 1.3)
      const resumeIndex = resumeCell
        ? drawnPath.findIndex((cell) => same(cell, resumeCell))
        : -1
      if (resumeIndex < 0) return
      setDrawnPath((path) => path.slice(0, resumeIndex + 1))
    } else {
      if (Math.hypot(point.x - maze.entrance.x, point.y - maze.entrance.y) > 1.3) return
      setDrawnPath([maze.entrance])
    }

    event.currentTarget.setPointerCapture(event.pointerId)
    drawing.current = true
  }

  function move(event) {
    if (!drawing.current || solved) return
    const point = guidePoint(event)
    const cell = nearestRouteCell(point.x, point.y, maze.traversable)
    if (!cell) return
    setDrawnPath((path) => advanceRoute(path, cell, maze.traversable, 5))
  }

  return (
    <div className="maze-wrap">
      {!solved && (
        <div
          className="start-marker"
          style={{
            left: `${((maze.entrance.x + 2.6) / (size + 8)) * 100}%`,
            top: `${((maze.entrance.y + 5) / (size + 8)) * 100}%`,
          }}
        >
          <b>→</b>
        </div>
      )}
      <svg
        ref={svg}
        data-testid="qr-maze"
        role="application"
        aria-label="QR code maze"
        viewBox={`-4 -4 ${size + 8} ${size + 8}`}
        shapeRendering="crispEdges"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={() => { drawing.current = false }}
        onPointerCancel={() => { drawing.current = false }}
      >
        <rect x="-4" y="-4" width={size + 8} height={size + 8} className="qr-board-background" />
        {[...maze.edgeBlocks].map((value) => {
          const [x, y] = value.split(',').map(Number)
          return <rect className="maze-edge-module" key={`edge-${value}`} x={x} y={y} width="1" height="1" />
        })}
        {[...maze.corridors].map((value) => {
          const [x, y] = value.split(',').map(Number)
          return <rect className="maze-corridor-module" key={`corridor-${value}`} x={x} y={y} width="1" height="1" />
        })}
        {experiment.locked.map((row, y) => row.map((black, x) => black && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="black" />))}
        {highlightedShapes.map((shape) => (
          <g className="path-voxel highlighted-voxel" key={`highlight-${shape.x}-${shape.y}`}>
            <rect className="highlighted-module" {...shape} />
          </g>
        ))}
        {paintedShapes.map((shape) => (
          <g className="path-voxel painted-voxel" key={`paint-${shape.x}-${shape.y}`}>
            <rect className="painted-module" {...shape} />
          </g>
        ))}
        {debug && !solved && [...maze.traversable].map((value) => {
          const [x, y] = value.split(',').map(Number)
          return <rect className="debug-route" key={`route-${value}`} x={x + 0.88} y={y + 0.88} width="0.24" height="0.24" />
        })}
        {debug && !solved && debugFinalShapes.map((shape, index) => (
          <rect className="debug-target" key={`target-${index}`} {...shape} />
        ))}
        {cursor && !solved && (
          <g className="drag-cursor" aria-hidden="true">
            <circle cx={cursor.x + 1} cy={cursor.y + 1} r="0.62" />
            <circle cx={cursor.x + 1} cy={cursor.y + 1} r="0.2" />
          </g>
        )}
        {!solved && maze.exits.map((exit) => (
          <g className={`exit-marker ${exit.winning ? 'winning' : ''}`} key={`exit-${exit.y}`} aria-hidden="true">
            {exit.winning && (
              <polygon
                className="goal-star"
                points={`${size + 2.42},${exit.y + 0.24} ${size + 2.62},${exit.y + 0.78} ${size + 3.2},${exit.y + 0.8} ${size + 2.74},${exit.y + 1.14} ${size + 2.9},${exit.y + 1.7} ${size + 2.42},${exit.y + 1.38} ${size + 1.94},${exit.y + 1.7} ${size + 2.1},${exit.y + 1.14} ${size + 1.64},${exit.y + 0.8} ${size + 2.22},${exit.y + 0.78}`}
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}
