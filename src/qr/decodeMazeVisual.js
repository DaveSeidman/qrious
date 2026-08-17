import jsQR from 'jsqr'
import { highlightedShapesForPath, paintedShapesForPath } from '../maze/paintVisual.js'

function fillRect(data, pixels, scale, quiet, shape, color = [0, 0, 0]) {
  const left = Math.floor((shape.x + quiet) * scale)
  const top = Math.floor((shape.y + quiet) * scale)
  const right = Math.ceil((shape.x + shape.width + quiet) * scale)
  const bottom = Math.ceil((shape.y + shape.height + quiet) * scale)
  for (let y = top; y < bottom; y += 1) for (let x = left; x < right; x += 1) {
    const index = (y * pixels + x) * 4
    data[index] = color[0]
    data[index + 1] = color[1]
    data[index + 2] = color[2]
    data[index + 3] = 255
  }
}

export function mazeVisualImageData(experiment, path, scale = 16, quiet = 4) {
  const pixels = (experiment.size + quiet * 2) * scale
  const data = new Uint8ClampedArray(pixels * pixels * 4)
  for (let index = 0; index < data.length; index += 4) {
    data[index] = 243
    data[index + 1] = 243
    data[index + 2] = 243
    data[index + 3] = 255
  }

  experiment.maze.edgeBlocks.forEach((value) => {
    const [x, y] = value.split(',').map(Number)
    fillRect(data, pixels, scale, quiet, { x, y, width: 1, height: 1 }, [230, 230, 230])
  })
  experiment.maze.corridors.forEach((value) => {
    const [x, y] = value.split(',').map(Number)
    fillRect(data, pixels, scale, quiet, { x, y, width: 1, height: 1 }, [255, 255, 255])
  })
  experiment.locked.forEach((row, y) => row.forEach((black, x) => {
    if (black) fillRect(data, pixels, scale, quiet, { x, y, width: 1, height: 1 })
  }))
  highlightedShapesForPath(experiment, path).forEach((shape) => fillRect(data, pixels, scale, quiet, shape, [255, 211, 78]))
  paintedShapesForPath(experiment, path).forEach((shape) => fillRect(data, pixels, scale, quiet, shape, [34, 4, 5]))
  return { data, width: pixels, height: pixels }
}

export function decodeMazeVisual(experiment, path) {
  const image = mazeVisualImageData(experiment, path)
  return jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })?.data ?? null
}
