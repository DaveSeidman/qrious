const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]]
const key = ({ x, y }) => `${x},${y}`

function randomFrom(seed) {
  let state = seed >>> 0
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296)
}

function line(a, b) {
  const cells = []
  const dx = Math.sign(b.x - a.x)
  const dy = Math.sign(b.y - a.y)
  for (let x = a.x, y = a.y; x !== b.x || y !== b.y; x += dx, y += dy) cells.push({ x, y })
  return cells
}

export function buildWideMaze(size, seed, { spacing = 4, corridorWidth = 2, blockedCells = new Set() } = {}) {
  const random = randomFrom(seed)
  const positions = []
  for (let value = 9; value <= size - 10; value += spacing) positions.push(value)
  const isBlocked = (cell) => blockedCells.has(key(cell))
  const edgeIsOpen = (from, to) => [...line(from, to), to].every((cell) => !isBlocked(cell))
  const nodes = positions.flatMap((y) => positions.map((x) => ({ x, y }))).filter((cell) => !isBlocked(cell))
  const nodeKeys = new Set(nodes.map(key))
  const startNode = { x: positions[0], y: positions[Math.floor(positions.length * 0.65)] }
  const targetNode = { x: positions.at(-1), y: positions[1] }
  if (isBlocked(startNode) || isBlocked(targetNode)) return null

  const minimumBackboneNodes = Math.max(14, Math.floor(nodes.length * 0.34))
  const backbone = [startNode]
  const onBackbone = new Set([key(startNode)])
  let operations = 0
  const findBackbone = (current) => {
    operations += 1
    if (operations > 30000) return false
    if (key(current) === key(targetNode)) return backbone.length >= minimumBackboneNodes
    const options = DIRECTIONS
      .map(([dx, dy]) => ({ x: current.x + dx * spacing, y: current.y + dy * spacing }))
      .filter((cell) => nodeKeys.has(key(cell)) && !onBackbone.has(key(cell)))
      .filter((cell) => edgeIsOpen(current, cell))
      .filter((cell) => key(cell) !== key(targetNode) || backbone.length + 1 >= minimumBackboneNodes)
      .sort(() => random() - 0.5)
    for (const next of options) {
      backbone.push(next)
      onBackbone.add(key(next))
      if (findBackbone(next)) return true
      backbone.pop()
      onBackbone.delete(key(next))
    }
    return false
  }
  if (!findBackbone(startNode)) return null

  const visited = new Set(backbone.map(key))
  const parent = new Map()
  for (let index = 1; index < backbone.length; index += 1) parent.set(key(backbone[index]), backbone[index - 1])
  const frontier = []
  const addFrontier = (from) => {
    DIRECTIONS
      .map(([dx, dy]) => ({ x: from.x + dx * spacing, y: from.y + dy * spacing }))
      .filter((cell) => nodeKeys.has(key(cell)) && !visited.has(key(cell)))
      .filter((cell) => edgeIsOpen(from, cell))
      .forEach((to) => frontier.push({ from, to }))
  }
  backbone.forEach(addFrontier)
  while (frontier.length) {
    const index = Math.floor(random() * frontier.length)
    const [{ from, to }] = frontier.splice(index, 1)
    if (visited.has(key(to))) continue
    visited.add(key(to))
    parent.set(key(to), from)
    addFrontier(to)
  }

  const routeNodes = []
  for (let current = targetNode; current; current = parent.get(key(current))) routeNodes.push(current)
  routeNodes.reverse()
  const entrance = { x: 0, y: startNode.y }
  const target = { x: size - 1, y: targetNode.y }
  const exitRows = [positions[1], positions[Math.floor(positions.length * 0.6)], positions.at(-1)]
  const exits = exitRows.map((y) => ({ x: size - 1, y, winning: y === target.y }))
  const solution = line(entrance, startNode)
  for (let index = 0; index < routeNodes.length - 1; index += 1) solution.push(...line(routeNodes[index], routeNodes[index + 1]))
  solution.push(...line(targetNode, target))
  solution.push(target)

  const branchKeys = new Set()
  const routeEdges = new Set()
  for (let index = 1; index < routeNodes.length; index += 1) {
    routeEdges.add(`${key(routeNodes[index - 1])}>${key(routeNodes[index])}`)
  }
  for (const node of nodes) {
    const previous = parent.get(key(node))
    if (!previous || routeEdges.has(`${key(previous)}>${key(node)}`)) continue
    line(previous, node).forEach((cell) => branchKeys.add(key(cell)))
    branchKeys.add(key(node))
  }
  for (const exit of exits) {
    if (exit.winning) continue
    const exitNode = { x: positions.at(-1), y: exit.y }
    line(exitNode, exit).forEach((cell) => branchKeys.add(key(cell)))
    branchKeys.add(key(exit))
  }
  const branches = [...branchKeys].map((value) => {
    const [x, y] = value.split(',').map(Number)
    return { x, y }
  })

  const corridors = new Set()
  const startOffset = corridorWidth === 2 ? 0 : -1
  for (const cell of [...solution, ...branches]) {
    for (let oy = startOffset; oy <= 1; oy += 1) for (let ox = startOffset; ox <= 1; ox += 1) {
      const x = cell.x + ox
      const y = cell.y + oy
      if (x >= 0 && y >= 0 && x < size && y < size) corridors.add(`${x},${y}`)
    }
  }
  const edgeBlocks = new Set()
  for (const value of corridors) {
    const [x, y] = value.split(',').map(Number)
    for (const [dx, dy] of DIRECTIONS) {
      const edgeX = x + dx
      const edgeY = y + dy
      const edgeKey = `${edgeX},${edgeY}`
      if (edgeX >= 0 && edgeY >= 0 && edgeX < size && edgeY < size && !corridors.has(edgeKey)) edgeBlocks.add(edgeKey)
    }
  }

  return {
    solution,
    branches,
    corridors,
    edgeBlocks,
    traversable: new Set([...solution, ...branches].map(key)),
    entrance,
    target,
    exits,
    corridorWidth,
  }
}
