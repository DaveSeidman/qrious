import { createFixedExperiment } from '../src/qr/fixedExperiment.js'
import { advanceRoute, bridgeRoute } from '../src/maze/routeInteraction.js'
import { decodeMazeVisual } from '../src/qr/decodeMazeVisual.js'

const experiment = createFixedExperiment()
const degree = (value) => {
  const [x, y] = value.split(',').map(Number)
  return [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .filter(([dx, dy]) => experiment.maze.traversable.has(`${x + dx},${y + dy}`)).length
}
const routeValues = [...experiment.maze.traversable]
const gestureMatrix = experiment.locked.map((row) => [...row])
for (const cell of experiment.maze.solution) {
  for (const module of experiment.paintByCell.get(`${cell.x},${cell.y}`) || []) gestureMatrix[module.y][module.x] = true
}
experiment.finalLockModules.forEach(({ x, y }) => { gestureMatrix[y][x] = true })
let skippedEventPath = [experiment.maze.entrance]
for (let index = 5; index < experiment.maze.solution.length; index += 5) {
  skippedEventPath = advanceRoute(skippedEventPath, experiment.maze.solution[index], experiment.maze.traversable, 5)
}
skippedEventPath = advanceRoute(skippedEventPath, experiment.maze.target, experiment.maze.traversable, 5)
const backtrackedPath = advanceRoute(skippedEventPath, experiment.maze.solution[8], experiment.maze.traversable, 5)
const junctionValue = routeValues.find((value) => degree(value) >= 3)
const [junctionX, junctionY] = junctionValue.split(',').map(Number)
const junction = { x: junctionX, y: junctionY }
const junctionNeighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  .map(([dx, dy]) => ({ x: junctionX + dx, y: junctionY + dy }))
  .filter(({ x, y }) => experiment.maze.traversable.has(`${x},${y}`))
const routeToFirstBranch = bridgeRoute(experiment.maze.entrance, junctionNeighbors[0], experiment.maze.traversable, new Set(), 200)
const switchedBranch = advanceRoute(routeToFirstBranch, junctionNeighbors[1], experiment.maze.traversable, 5)
let firstEarlyVisualDecode = null
for (let length = 1; length < experiment.maze.solution.length; length += 1) {
  const decoded = decodeMazeVisual(experiment, experiment.maze.solution.slice(0, length))
  if (decoded) {
    firstEarlyVisualDecode = { length, decoded }
    break
  }
}
const exitResults = experiment.maze.exits.map((exit) => {
  const path = bridgeRoute(experiment.maze.entrance, exit, experiment.maze.traversable, new Set(), 500)
  return { ...exit, pathLength: path?.length ?? 0, decoded: path ? decodeMazeVisual(experiment, path) : null }
})
const result = {
  payload: experiment.payload,
  version: experiment.version,
  dimensions: `${experiment.size}x${experiment.size}`,
  mask: experiment.maskPattern,
  errorCorrection: experiment.errorCorrectionLevel,
  corridorWidth: experiment.maze.corridorWidth,
  solutionLength: experiment.maze.solution.length,
  branchModules: experiment.maze.branches.length,
  canonicalDecode: experiment.decodes.canonical,
  baseMazeDecode: experiment.decodes.locked,
  solvedDecode: experiment.decodes.solved,
  lockedChanges: experiment.changes.locked,
  solvedChanges: experiment.changes.solved,
  solvedChangePercent: Number((experiment.changes.solved / experiment.size ** 2 * 100).toFixed(2)),
  orthogonalRoute: experiment.maze.solution.slice(1).every((cell, index) => {
    const previous = experiment.maze.solution[index]
    return Math.abs(cell.x - previous.x) + Math.abs(cell.y - previous.y) === 1
  }),
  protectedModulesRestored: experiment.protectedMatrix.every((row, y) => row.every((isProtected, x) => (
    !isProtected || experiment.solved[y][x] === experiment.matrix[y][x]
  ))),
  finalLockModules: experiment.finalLockModules.length,
  finalLockModulesOrdinaryData: experiment.finalLockModules.every(({ x, y }) => (
    experiment.matrix[y][x] && !experiment.protectedMatrix[y][x]
  )),
  maximumPaintedAcrossCorridor: Math.max(...[...experiment.paintByCell.values()].map((targets) => targets.length)),
  maximumHighlightedAcrossCorridor: Math.max(...[...experiment.highlightByCell.values()].map((targets) => targets.length)),
  availableRouteModules: experiment.maze.traversable.size,
  corridorModules: experiment.maze.corridors.size,
  edgeGuideModules: experiment.maze.edgeBlocks.size,
  endpoints: routeValues.filter((value) => degree(value) === 1).length,
  junctions: routeValues.filter((value) => degree(value) >= 3).length,
  exactGestureReconstruction: JSON.stringify(gestureMatrix) === JSON.stringify(experiment.solved),
  baseMazeVisualDecode: decodeMazeVisual(experiment, []),
  solvedVisualDecode: decodeMazeVisual(experiment, experiment.maze.solution),
  firstEarlyVisualDecode,
  exitResults,
  entranceAtLeftEdge: experiment.maze.entrance.x === 0,
  allExitsAtRightEdge: experiment.maze.exits.length >= 3 && experiment.maze.exits.every(({ x }) => x === experiment.size - 1),
  protectedModulesVisibleFromStart: experiment.protectedMatrix.every((row, y) => row.every((isProtected, x) => (
    !isProtected || experiment.locked[y][x] === experiment.matrix[y][x]
  ))),
  centerAlignmentRouteClear: [...experiment.maze.corridors].every((value) => !experiment.centerAlignment.has(value)),
  centerAlignmentProtected: experiment.centerAlignment.size === 25,
  highlightedModulesVisualOnly: experiment.maze.solution.every((cell) => (
    (experiment.highlightByCell.get(`${cell.x},${cell.y}`) || []).every(({ x, y }) => !experiment.matrix[y][x])
  )),
  skippedPointerEventsRecovered: JSON.stringify(skippedEventPath) === JSON.stringify(experiment.maze.solution),
  multiCellBacktracking: backtrackedPath.length === 9,
  skippedJunctionSwitch: switchedBranch.at(-1).x === junctionNeighbors[1].x && switchedBranch.at(-1).y === junctionNeighbors[1].y && switchedBranch.some((cell) => cell.x === junction.x && cell.y === junction.y),
}

console.log(JSON.stringify(result, null, 2))
if (
  result.canonicalDecode !== experiment.payload ||
  result.baseMazeDecode !== null ||
  result.solvedDecode !== experiment.payload ||
  result.errorCorrection !== 'H' ||
  !result.orthogonalRoute ||
  !result.protectedModulesRestored ||
  result.maximumPaintedAcrossCorridor > 4 ||
  result.maximumHighlightedAcrossCorridor > 4 ||
  result.corridorWidth !== 2 ||
  result.solutionLength < 80 ||
  result.endpoints < 10 ||
  result.junctions < 10 ||
  !result.exactGestureReconstruction ||
  result.baseMazeVisualDecode !== null ||
  result.solvedVisualDecode !== experiment.payload ||
  result.firstEarlyVisualDecode !== null ||
  result.exitResults.some(({ winning, decoded }) => winning ? decoded !== experiment.payload : decoded !== null) ||
  !result.entranceAtLeftEdge ||
  !result.allExitsAtRightEdge ||
  !result.protectedModulesVisibleFromStart ||
  result.finalLockModules < 1 ||
  !result.finalLockModulesOrdinaryData ||
  !result.centerAlignmentRouteClear ||
  !result.centerAlignmentProtected ||
  !result.highlightedModulesVisualOnly ||
  !result.skippedPointerEventsRecovered ||
  !result.multiCellBacktracking ||
  !result.skippedJunctionSwitch
) process.exitCode = 1
