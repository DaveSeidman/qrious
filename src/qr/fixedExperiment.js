import { cloneMatrix, generateQR } from './generateQR.js'
import { decodeMatrix } from './decodeQR.js'
import { buildWideMaze } from '../maze/wideMaze.js'

export const PAYLOAD = 'https://hackernoon.com'

export function createFixedExperiment({ seed = 208, maskPattern = 0, decodeStates = true } = {}) {
  const qr = generateQR(PAYLOAD, { version: 7, maskPattern, errorCorrectionLevel: 'H' })
  const blockedCells = new Set()
  const center = Math.floor(qr.size / 2)
  const centerAlignment = new Set()
  qr.protectedMatrix.forEach((row, y) => row.forEach((isProtected, x) => {
    if (isProtected && Math.abs(x - center) <= 3 && Math.abs(y - center) <= 3) centerAlignment.add(`${x},${y}`)
  }))
  for (let y = 0; y < qr.size; y += 1) for (let x = 0; x < qr.size; x += 1) {
    const footprint = [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }]
    if (footprint.some((cell) => centerAlignment.has(`${cell.x},${cell.y}`))) blockedCells.add(`${x},${y}`)
  }
  const maze = buildWideMaze(qr.size, seed, { blockedCells })
  if (!maze) return null
  const finalLockCoordinates = [
    { x: 13, y: 14 },
    { x: 19, y: 18 },
    { x: 26, y: 24 },
    { x: 34, y: 15 },
    { x: 35, y: 13 },
    { x: 44, y: 14 },
    { x: 17, y: 1 },
    { x: 26, y: 2 },
    { x: 35, y: 12 },
    { x: 35, y: 14 },
    { x: 35, y: 15 },
    { x: 33, y: 12 },
    { x: 33, y: 11 },
    { x: 32, y: 12 },
    { x: 32, y: 14 },
    { x: 34, y: 17 },
    { x: 33, y: 9 },
    { x: 30, y: 12 },
    { x: 29, y: 13 },
    { x: 30, y: 14 },
    { x: 31, y: 15 },
    { x: 34, y: 18 },
    { x: 32, y: 9 },
    { x: 31, y: 10 },
  ]
  const finalLockModules = finalLockCoordinates
    .filter(({ x, y }) => x >= 0 && y >= 0 && x < qr.size && y < qr.size && qr.matrix[y][x] && !qr.protectedMatrix[y][x])
  const finalLockKeys = new Set(finalLockModules.map(({ x, y }) => `${x},${y}`))
  const locked = cloneMatrix(qr.matrix)
  finalLockModules.forEach(({ x, y }) => { locked[y][x] = false })
  for (const value of maze.corridors) {
    const [x, y] = value.split(',').map(Number)
    if (!qr.protectedMatrix[y][x]) locked[y][x] = false
  }
  const selectVoxels = (cell, direction) => {
    const corridorOffsets = [0, 1]
    const candidates = [
      cell,
      { x: cell.x + Math.abs(direction.y), y: cell.y + Math.abs(direction.x) },
      ...corridorOffsets.flatMap((oy) => corridorOffsets.map((ox) => ({ x: cell.x + ox, y: cell.y + oy }))),
    ].filter(({ x, y }) => x >= 0 && y >= 0 && x < qr.size && y < qr.size && !qr.protectedMatrix[y][x])
    const unique = [...new Map(candidates.map((candidate) => [`${candidate.x},${candidate.y}`, candidate])).values()]
    return {
      dark: unique.filter(({ x, y }) => qr.matrix[y][x]),
      light: unique.filter(({ x, y }) => !qr.matrix[y][x]),
    }
  }
  const paintByCell = new Map()
  const highlightByCell = new Map()
  for (const value of maze.traversable) {
    const [x, y] = value.split(',').map(Number)
    const cell = { x, y }
    const neighbor = [[1, 0], [0, 1], [-1, 0], [0, -1]]
      .map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
      .find((next) => maze.traversable.has(`${next.x},${next.y}`))
    const direction = neighbor ? { x: neighbor.x - x, y: neighbor.y - y } : { x: 0, y: 1 }
    const { dark, light } = selectVoxels(cell, direction)
    paintByCell.set(value, dark.filter(({ x, y }) => !finalLockKeys.has(`${x},${y}`)))
    highlightByCell.set(value, light)
  }
  const paintTargets = new Set()
  maze.solution.forEach((cell, index) => {
    const previous = maze.solution[Math.max(0, index - 1)]
    const next = maze.solution[Math.min(maze.solution.length - 1, index + 1)]
    const direction = index < maze.solution.length - 1
      ? { x: next.x - cell.x, y: next.y - cell.y }
      : { x: cell.x - previous.x, y: cell.y - previous.y }
    const selected = selectVoxels(cell, direction)
    paintByCell.set(`${cell.x},${cell.y}`, selected.dark.filter(({ x, y }) => !finalLockKeys.has(`${x},${y}`)))
    highlightByCell.set(`${cell.x},${cell.y}`, selected.light)
    selected.dark
      .filter(({ x, y }) => !finalLockKeys.has(`${x},${y}`))
      .forEach(({ x, y }) => paintTargets.add(`${x},${y}`))
  })
  const solved = cloneMatrix(locked)
  for (const value of paintTargets) {
    const [x, y] = value.split(',').map(Number)
    solved[y][x] = true
  }
  finalLockModules.forEach(({ x, y }) => { solved[y][x] = true })

  const differences = (matrix) => matrix.flat().filter((value, index) => value !== qr.matrix.flat()[index]).length
  return {
    ...qr,
    maze,
    blockedCells,
    centerAlignment,
    finalLockModules,
    paintByCell,
    highlightByCell,
    paintTargets,
    locked,
    solved,
    payload: PAYLOAD,
    decodes: decodeStates ? {
      canonical: decodeMatrix(qr.matrix),
      locked: decodeMatrix(locked),
      solved: decodeMatrix(solved),
    } : { canonical: null, locked: null, solved: null },
    changes: { locked: differences(locked), solved: differences(solved) },
  }
}
