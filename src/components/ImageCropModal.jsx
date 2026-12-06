import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import toast from 'react-hot-toast'

const ImageCropModal = ({
  file,
  aspectRatio,
  outputWidth,
  outputHeight,
  title,
  onCancel,
  onApply,
}) => {
  const [imageUrl, setImageUrl] = useState('')
  const [imageSize, setImageSize] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [horizontalPosition, setHorizontalPosition] = useState(50)
  const [verticalPosition, setVerticalPosition] = useState(50)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    setImageUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const handleApply = () => {
    const image = new Image()
    image.onload = () => {
      const baseCropWidth = Math.min(image.naturalWidth, image.naturalHeight * aspectRatio)
      const cropWidth = baseCropWidth / zoom
      const cropHeight = cropWidth / aspectRatio
      const cropX = (image.naturalWidth - cropWidth) * horizontalPosition / 100
      const cropY = (image.naturalHeight - cropHeight) * verticalPosition / 100
      const canvas = document.createElement('canvas')
      canvas.width = outputWidth
      canvas.height = outputHeight
      const context = canvas.getContext('2d')

      if (!context) {
        toast.error('Could not prepare the cropped image')
        return
      }

      context.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, outputWidth, outputHeight)
      setProcessing(true)
      canvas.toBlob(async (blob) => {
        if (!blob) {
          setProcessing(false)
          toast.error('Could not prepare the cropped image')
          return
        }
        try {
          await onApply(blob)
        } finally {
          setProcessing(false)
        }
      }, 'image/jpeg', 0.9)
    }
    image.onerror = () => toast.error('Could not read this image')
    image.src = imageUrl
  }

  const cropWidth = imageSize
    ? Math.min(imageSize.width, imageSize.height * aspectRatio) / zoom
    : 1
  const cropHeight = cropWidth / aspectRatio
  const imageStyle = imageSize ? {
    width: `${imageSize.width / cropWidth * 100}%`,
    height: `${imageSize.height / cropHeight * 100}%`,
    left: `-${(imageSize.width - cropWidth) * horizontalPosition / 100 / cropWidth * 100}%`,
    top: `-${(imageSize.height - cropHeight) * verticalPosition / 100 / cropHeight * 100}%`,
  } : undefined

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="image-crop-title">
      <div className="max-h-[80vh] w-full max-w-xs overflow-y-auto rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-elevated)] p-3 shadow-2xl sm:p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="image-crop-title" className="text-lg font-bold text-[var(--text-primary)]">{title}</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Drag the sliders to position your image, then adjust the zoom.
            </p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close image editor" className="rounded-full p-2 text-[var(--text-secondary)] hover:bg-[var(--surface)]">
            <X size={20} />
          </button>
        </div>

        <div className="mx-auto mt-3 w-full max-w-[180px] overflow-hidden rounded-xl bg-black/10" style={{ aspectRatio }}>
          {imageUrl ? (
            <div className="relative h-full w-full overflow-hidden">
              <img
                src={imageUrl}
                alt="Image crop preview"
                onLoad={(event) => setImageSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
                className="absolute max-w-none"
                style={imageStyle}
              />
            </div>
          ) : null}
        </div>
        {imageSize ? (
          <p className="mt-2 text-center text-xs text-[var(--text-muted)]">
            Original: {imageSize.width} × {imageSize.height}px · Output: {outputWidth} × {outputHeight}px
          </p>
        ) : null}

        <div className="mt-3 space-y-2">
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Zoom
            <input type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="mt-2 block w-full accent-[var(--brand-blue)]" />
          </label>
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Horizontal position
            <input type="range" min="0" max="100" value={horizontalPosition} onChange={(event) => setHorizontalPosition(Number(event.target.value))} className="mt-2 block w-full accent-[var(--brand-blue)]" />
          </label>
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Vertical position
            <input type="range" min="0" max="100" value={verticalPosition} onChange={(event) => setVerticalPosition(Number(event.target.value))} className="mt-2 block w-full accent-[var(--brand-blue)]" />
          </label>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
          <button type="button" onClick={handleApply} disabled={!imageSize || processing} className="btn-primary">
            {processing ? 'Preparing image...' : 'Use this crop'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ImageCropModal
