function shapesForCells(source, path) {
  const shapes = new Map()
  for (const cell of path) {
    for (const module of source.get(`${cell.x},${cell.y}`) || []) {
      const moduleKey = `${module.x},${module.y}`
      if (shapes.has(moduleKey)) continue
      shapes.set(moduleKey, { x: module.x, y: module.y, width: 1, height: 1 })
    }
  }
  return [...shapes.values()]
}

function finalLockShapes(experiment, path) {
  const target = experiment.maze.target
  const reachedWinningExit = path.at(-1)?.x === target.x && path.at(-1)?.y === target.y
  if (!reachedWinningExit) return []
  return experiment.finalLockModules.map(({ x, y }) => ({ x, y, width: 1, height: 1 }))
}

export function paintedShapesForPath(experiment, path) {
  return [...shapesForCells(experiment.paintByCell, path), ...finalLockShapes(experiment, path)]
}

export function highlightedShapesForPath(experiment, path) {
  return shapesForCells(experiment.highlightByCell, path)
}
