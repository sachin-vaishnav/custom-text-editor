import React, { useState, useRef } from 'react'
import ReactCrop from 'react-image-crop'
import { FaTimes, FaUndo, FaRedo, FaCheck } from 'react-icons/fa'

const ImageCropModal = ({ image, onCropComplete, onClose }) => {
  const [crop, setCrop] = useState({
    unit: '%',
    width: 90,
    height: 90,
    x: 5,
    y: 5
  })
  const [rotation, setRotation] = useState(0)
  const [completedCrop, setCompletedCrop] = useState(null)
  const imgRef = useRef(null)
  const canvasRef = useRef(null)

  const handleRotateLeft = () => {
    setRotation((prev) => (prev - 90) % 360)
  }

  const handleRotateRight = () => {
    setRotation((prev) => (prev + 90) % 360)
  }

  const getCroppedImg = async () => {
    if (!completedCrop || !imgRef.current) {
      // If no crop, just apply rotation
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = imgRef.current

      const rotRad = (rotation * Math.PI) / 180
      const { width, height } = img

      // Calculate new canvas size after rotation
      const sin = Math.abs(Math.sin(rotRad))
      const cos = Math.abs(Math.cos(rotRad))
      const newWidth = width * cos + height * sin
      const newHeight = width * sin + height * cos

      canvas.width = newWidth
      canvas.height = newHeight

      ctx.translate(newWidth / 2, newHeight / 2)
      ctx.rotate(rotRad)
      ctx.drawImage(img, -width / 2, -height / 2)

      return canvas.toDataURL('image/png')
    }

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = imgRef.current

    const scaleX = img.naturalWidth / img.width
    const scaleY = img.naturalHeight / img.height

    canvas.width = completedCrop.width * scaleX
    canvas.height = completedCrop.height * scaleY

    ctx.save()

    // Apply rotation
    if (rotation !== 0) {
      const rotRad = (rotation * Math.PI) / 180
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate(rotRad)
      ctx.translate(-canvas.width / 2, -canvas.height / 2)
    }

    ctx.drawImage(
      img,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height
    )

    ctx.restore()

    return canvas.toDataURL('image/png')
  }

  const handleSave = async () => {
    const croppedImageUrl = await getCroppedImg()
    onCropComplete(croppedImageUrl)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-xl font-semibold text-gray-800">Edit Image</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <FaTimes className="text-gray-600" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4 flex gap-4 justify-center">
            <button
              onClick={handleRotateLeft}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <FaUndo />
              Rotate Left
            </button>
            <button
              onClick={handleRotateRight}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <FaRedo />
              Rotate Right
            </button>
            <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg">
              <span className="text-sm text-gray-600">Rotation: {rotation}°</span>
            </div>
          </div>

          <div className="flex justify-center">
            <ReactCrop
              crop={crop}
              onChange={(c) => setCrop(c)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={undefined}
            >
              <img
                ref={imgRef}
                src={image}
                alt="Crop preview"
                style={{
                  maxWidth: '100%',
                  maxHeight: '60vh',
                  transform: `rotate(${rotation}deg)`
                }}
              />
            </ReactCrop>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              <FaCheck />
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ImageCropModal

