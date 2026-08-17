import jsQR from 'jsqr'

export function matrixToImageData(matrix, scale = 8, quiet = 4) {
  const size = matrix.length
  const pixels = (size + quiet * 2) * scale
  const data = new Uint8ClampedArray(pixels * pixels * 4)
  data.fill(255)

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!matrix[y][x]) continue
      const startX = (x + quiet) * scale
      const startY = (y + quiet) * scale
      for (let py = 0; py < scale; py += 1) {
        for (let px = 0; px < scale; px += 1) {
          const index = ((startY + py) * pixels + startX + px) * 4
          data[index] = 0
          data[index + 1] = 0
          data[index + 2] = 0
          data[index + 3] = 255
        }
      }
    }
  }
  return { data, width: pixels, height: pixels }
}

export function decodeMatrix(matrix) {
  const image = matrixToImageData(matrix)
  const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })
  return result?.data ?? null
}
