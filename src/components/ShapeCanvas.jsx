import React, { useState, useRef, useEffect } from 'react'

const ShapeCanvas = ({ activeShape, onShapeDrawn }) => {
  const canvasRef = useRef(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [startPos, setStartPos] = useState({ canvas: { x: 0, y: 0 }, overlay: { x: 0, y: 0 } })
  const [currentPos, setCurrentPos] = useState({ canvas: { x: 0, y: 0 }, overlay: { x: 0, y: 0 } })
  const [color, setColor] = useState('#4285f4')
  const [lineWidth, setLineWidth] = useState(3)

  useEffect(() => {
    if (canvasRef.current) {
      const canvas = canvasRef.current
      const rect = canvas.parentElement.getBoundingClientRect()
      canvas.width = rect.width
      canvas.height = Math.max(800, rect.height)
    }
  }, [])

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  const getCanvasPosition = (clientX, clientY) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    }
  }

  const getOverlayPosition = (clientX, clientY) => {
    const overlay = document.getElementById('overlay-container')
    if (overlay) {
      const rect = overlay.getBoundingClientRect()
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      }
    }
    return { x: 0, y: 0 }
  }

  const handleMouseDown = (e) => {
    const canvasPos = getCanvasPosition(e.clientX, e.clientY)
    const overlayPos = getOverlayPosition(e.clientX, e.clientY)
    
    setIsDrawing(true)
    setStartPos({ canvas: canvasPos, overlay: overlayPos })
    setCurrentPos({ canvas: canvasPos, overlay: overlayPos })
  }

  const handleMouseMove = (e) => {
    if (!isDrawing) return

    const canvasPos = getCanvasPosition(e.clientX, e.clientY)
    const overlayPos = getOverlayPosition(e.clientX, e.clientY)
    setCurrentPos({ canvas: canvasPos, overlay: overlayPos })

    const canvas = canvasRef.current
    if (!canvas) return

    // Clear and draw preview using canvas coordinates
    const ctx = canvas.getContext('2d')
    clearCanvas()

    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.setLineDash([5, 5])

    const width = canvasPos.x - startPos.canvas.x
    const height = canvasPos.y - startPos.canvas.y

    if (activeShape === 'rectangle') {
      ctx.strokeRect(startPos.canvas.x, startPos.canvas.y, width, height)
    } else if (activeShape === 'circle') {
      const radius = Math.sqrt(Math.pow(width, 2) + Math.pow(height, 2)) / 2
      const centerX = startPos.canvas.x + width / 2
      const centerY = startPos.canvas.y + height / 2
      ctx.beginPath()
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI)
      ctx.stroke()
    } else if (activeShape === 'line') {
      ctx.beginPath()
      ctx.moveTo(startPos.canvas.x, startPos.canvas.y)
      ctx.lineTo(canvasPos.x, canvasPos.y)
      ctx.stroke()
    }

    ctx.setLineDash([])
  }

  const handleMouseUp = (e) => {
    if (!isDrawing) return

    const overlayPos = getOverlayPosition(e.clientX, e.clientY)
    const width = overlayPos.x - startPos.overlay.x
    const height = overlayPos.y - startPos.overlay.y

    if (Math.abs(width) > 5 || Math.abs(height) > 5) {
      const newShape = {
        type: activeShape,
        x: startPos.overlay.x,
        y: startPos.overlay.y,
        width,
        height,
        color,
        lineWidth,
        fill: false
      }

      onShapeDrawn(newShape)
    }

    setIsDrawing(false)
    clearCanvas()
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-4">
      <div className="mb-4 flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Color:</label>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-12 h-10 rounded cursor-pointer border-2 border-gray-300"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Line Width:</label>
          <input
            type="range"
            min="1"
            max="10"
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            className="w-32"
          />
          <span className="text-sm text-gray-600">{lineWidth}px</span>
        </div>
      </div>

      <div className="relative border-2 border-gray-300 rounded-lg overflow-hidden bg-white">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            setIsDrawing(false)
            clearCanvas()
          }}
          className="cursor-crosshair w-full"
          style={{ minHeight: '600px', cursor: isDrawing ? 'crosshair' : 'crosshair' }}
        />
      </div>

      <div className="mt-4 text-sm text-gray-600 bg-blue-50 px-4 py-3 rounded-lg">
        <p className="font-medium mb-1">How to draw {activeShape}:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Click and drag on the canvas to draw</li>
          <li>Adjust color and line width before drawing</li>
          <li>Switch back to Text mode to see all your shapes and delete them individually</li>
        </ul>
      </div>
    </div>
  )
}

export default ShapeCanvas

