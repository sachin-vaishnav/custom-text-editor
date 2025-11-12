import React, { useState, useRef, useEffect } from 'react'

const ShapeDrawer = ({ 
  activeShape, 
  color = '#4285f4',
  lineWidth = 3,
  onShapeDrawn, 
  pageId,
  isActive 
}) => {
  const [isDrawing, setIsDrawing] = useState(false)
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 })
  const drawerRef = useRef(null)
  const isDrawingRef = useRef(false)
  const startPosRef = useRef({ x: 0, y: 0 })

  const getOverlayPosition = (clientX, clientY) => {
    // Get position relative to the overlay container (which matches where shapes are rendered)
    const overlay = drawerRef.current?.closest('[data-page-id]')
    if (overlay) {
      const rect = overlay.getBoundingClientRect()
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      }
    }
    // Fallback to page container
    const pageContainer = drawerRef.current?.closest('.bg-white.rounded-lg')
    if (pageContainer) {
      const rect = pageContainer.getBoundingClientRect()
      const headerHeight = pageContainer.querySelector('.bg-gray-50')?.offsetHeight || 0
      return {
        x: clientX - rect.left,
        y: clientY - rect.top - headerHeight
      }
    }
    return { x: 0, y: 0 }
  }

  const handleMouseDown = (e) => {
    if (!isActive || !activeShape) return
    
    // Don't draw if clicking on toolbar buttons, editor content, or existing shapes/images/checkboxes/radios/tables
    if (e.target.closest('button') || 
        e.target.closest('.ql-toolbar') ||
        e.target.closest('.ql-editor') ||
        e.target.closest('.ql-container') ||
        e.target.closest('.control-buttons') ||
        e.target.closest('.resize-handle') ||
        e.target.closest('.bg-gray-50') || // Don't draw on page header
        e.target.closest('[data-shape-item]') || // Don't draw when clicking existing shapes
        e.target.closest('[data-image-item]') || // Don't draw when clicking existing images
        e.target.closest('[data-checkbox-item]') || // Don't draw when clicking checkboxes
        e.target.closest('[data-radio-item]') || // Don't draw when clicking radios
        e.target.closest('[data-table-item]')) { // Don't draw when clicking tables
      return
    }
    
    // Allow drawing on empty areas
    e.preventDefault()
    e.stopPropagation()
    
    const overlayPos = getOverlayPosition(e.clientX, e.clientY)
    isDrawingRef.current = true
    startPosRef.current = overlayPos
    setIsDrawing(true)
    setStartPos(overlayPos)
    setCurrentPos(overlayPos)
  }

  useEffect(() => {
    if (!isDrawing) return

    const handleMove = (e) => {
      if (!isDrawingRef.current || !isActive || !activeShape) return
      
      e.preventDefault()
      const overlayPos = getOverlayPosition(e.clientX, e.clientY)
      setCurrentPos(overlayPos)
    }

    const handleUp = (e) => {
      if (!isDrawingRef.current || !isActive) return

      e.preventDefault()
      const overlayPos = getOverlayPosition(e.clientX, e.clientY)
      const width = overlayPos.x - startPosRef.current.x
      const height = overlayPos.y - startPosRef.current.y

      if (Math.abs(width) > 5 || Math.abs(height) > 5) {
        const newShape = {
          type: activeShape,
          x: startPosRef.current.x,
          y: startPosRef.current.y,
          width,
          height,
          color: color,
          lineWidth: lineWidth,
          fill: false
        }
        onShapeDrawn(newShape)
      }

      isDrawingRef.current = false
      setIsDrawing(false)
    }
    
    document.addEventListener('mousemove', handleMove, { passive: false })
    document.addEventListener('mouseup', handleUp, { passive: false })
    
    return () => {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleUp)
    }
  }, [isDrawing, isActive, activeShape, color, lineWidth, onShapeDrawn])

  if (!activeShape || !isActive) return null

  return (
    <div
      ref={drawerRef}
      data-shape-drawer="true"
      className="absolute inset-0"
      style={{ 
        zIndex: 10000, 
        cursor: 'crosshair', 
        pointerEvents: 'auto',
        backgroundColor: 'transparent'
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Drawing preview */}
      {isDrawing && (
        <svg
          className="absolute inset-0 pointer-events-none"
          style={{ 
            zIndex: 10001,
            width: '100%',
            height: '100%'
          }}
          width="100%"
          height="100%"
        >
          {activeShape === 'rectangle' && (
            <rect
              x={Math.min(startPos.x, currentPos.x)}
              y={Math.min(startPos.y, currentPos.y)}
              width={Math.abs(currentPos.x - startPos.x)}
              height={Math.abs(currentPos.y - startPos.y)}
              stroke={color}
              strokeWidth={lineWidth}
              fill="none"
              strokeDasharray="5,5"
            />
          )}
          {activeShape === 'circle' && (
            <ellipse
              cx={(startPos.x + currentPos.x) / 2}
              cy={(startPos.y + currentPos.y) / 2}
              rx={Math.abs(currentPos.x - startPos.x) / 2}
              ry={Math.abs(currentPos.y - startPos.y) / 2}
              stroke={color}
              strokeWidth={lineWidth}
              fill="none"
              strokeDasharray="5,5"
            />
          )}
          {activeShape === 'line' && (
            <line
              x1={startPos.x}
              y1={startPos.y}
              x2={currentPos.x}
              y2={currentPos.y}
              stroke={color}
              strokeWidth={lineWidth}
              strokeDasharray="5,5"
            />
          )}
        </svg>
      )}
    </div>
  )
}

export default ShapeDrawer

