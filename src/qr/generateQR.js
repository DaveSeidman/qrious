import QRCode from 'qrcode'

export function generateQR(payload, { version = 5, maskPattern = 0, errorCorrectionLevel = 'H' } = {}) {
  const qr = QRCode.create(payload, { version, maskPattern, errorCorrectionLevel })
  const size = qr.modules.size
  const matrix = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => Boolean(qr.modules.data[y * size + x])),
  )
  const protectedMatrix = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => Boolean(qr.modules.reservedBit[y * size + x])),
  )

  return { matrix, protectedMatrix, size, version: qr.version, maskPattern: qr.maskPattern, errorCorrectionLevel }
}

export function cloneMatrix(matrix) {
  return matrix.map((row) => [...row])
}

export function cellKey({ x, y }) {
  return `${x},${y}`
}
