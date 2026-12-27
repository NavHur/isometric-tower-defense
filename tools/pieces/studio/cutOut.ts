type Size = { readonly width: number; readonly height: number }

/** The smallest box around everything drawn in `pixels`. */
function drawnBox({ data, width, height }: ImageData) {
  let [left, right, top, bottom] = [width, 0, height, 0]
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    if (data[pixel * 4 + 3] > 0) {
      const [x, y] = [pixel % width, Math.floor(pixel / width)]
      left = Math.min(left, x)
      right = Math.max(right, x + 1)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y + 1)
    }
  }
  return { left, top, width: right - left, height: bottom - top }
}

function drawingOn({ width, height }: Size) {
  const canvas = document.createElement('canvas')
  Object.assign(canvas, { width, height })
  const pen = canvas.getContext('2d')
  if (!pen) throw new Error('This browser has no 2D canvas')
  return pen
}

/** `canvas` without the clear ground around its piece, `size` large. */
export function cutOut(canvas: HTMLCanvasElement, size: Size): string {
  const whole = drawingOn(canvas)
  whole.drawImage(canvas, 0, 0)
  const box = drawnBox(whole.getImageData(0, 0, canvas.width, canvas.height))
  const scale = Math.min(size.width / box.width, size.height / box.height)
  const [width, height] = [box.width * scale, box.height * scale]
  const picture = drawingOn(size)
  picture.imageSmoothingQuality = 'high'
  picture.drawImage(
    canvas,
    box.left,
    box.top,
    box.width,
    box.height,
    (size.width - width) / 2,
    size.height - height,
    width,
    height,
  )
  return picture.canvas.toDataURL('image/webp', 0.9)
}
