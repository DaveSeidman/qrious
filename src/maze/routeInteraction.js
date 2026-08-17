const key = ({ x, y }) => `${x},${y}`
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]]

export function bridgeRoute(start, target, traversable, blocked = new Set(), maxSteps = 8) {
  if (key(start) === key(target)) return [start]
  const queue = [start]
  const previous = new Map([[key(start), null]])
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head]
    const distance = previousDistance(current, previous)
    if (distance >= maxSteps) continue
    for (const [dx, dy] of directions) {
      const next = { x: current.x + dx, y: current.y + dy }
      const nextKey = key(next)
      if (!traversable.has(nextKey) || blocked.has(nextKey) || previous.has(nextKey)) continue
      previous.set(nextKey, current)
      if (nextKey === key(target)) {
        const route = [next]
        for (let cell = current; cell; cell = previous.get(key(cell))) route.push(cell)
        return route.reverse()
      }
      queue.push(next)
    }
  }
  return null
}

function previousDistance(cell, previous) {
  let distance = 0
  for (let current = cell; previous.get(key(current)); current = previous.get(key(current))) distance += 1
  return distance
}

export function advanceRoute(path, target, traversable, maxSteps = 5) {
  if (!path.length) return [target]
  const existingIndex = path.findIndex((cell) => key(cell) === key(target))
  if (existingIndex >= 0) return path.slice(0, existingIndex + 1)

  const bridge = bridgeRoute(path[path.length - 1], target, traversable, new Set(), maxSteps)
  if (!bridge) return path

  // The shortest tree route may travel backward through the current stroke to
  // a junction before entering a different branch. Keep everything through
  // that shared junction, discard the abandoned branch, then append the turn.
  let pivotOnBridge = 0
  let pivotOnPath = path.length - 1
  for (let index = 1; index < bridge.length; index += 1) {
    const pathIndex = path.findIndex((cell) => key(cell) === key(bridge[index]))
    if (pathIndex < 0) break
    pivotOnBridge = index
    pivotOnPath = pathIndex
  }
  return [...path.slice(0, pivotOnPath + 1), ...bridge.slice(pivotOnBridge + 1)]
}

export function nearestRouteCell(rawX, rawY, traversable, radius = 1.05) {
  const centerX = Math.round(rawX)
  const centerY = Math.round(rawY)
  let best = null
  for (let y = centerY - 1; y <= centerY + 1; y += 1) {
    for (let x = centerX - 1; x <= centerX + 1; x += 1) {
      if (!traversable.has(`${x},${y}`)) continue
      const distance = Math.hypot(x - rawX, y - rawY)
      if (distance <= radius && (!best || distance < best.distance)) best = { x, y, distance }
    }
  }
  return best ? { x: best.x, y: best.y } : null
}
