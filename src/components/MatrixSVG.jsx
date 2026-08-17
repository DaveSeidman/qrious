export default function MatrixSVG({ matrix, quiet = 4 }) {
  const size = matrix.length
  return (
    <svg viewBox={`${-quiet} ${-quiet} ${size + quiet * 2} ${size + quiet * 2}`} shapeRendering="crispEdges" aria-hidden="true">
      <rect x={-quiet} y={-quiet} width={size + quiet * 2} height={size + quiet * 2} fill="white" />
      {matrix.map((row, y) => row.map((black, x) => black && (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="black" />
      )))}
    </svg>
  )
}
