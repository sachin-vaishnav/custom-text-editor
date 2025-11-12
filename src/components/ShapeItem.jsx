import React, { useState, useRef, useEffect } from 'react'
import { FaTrash, FaExpand } from 'react-icons/fa'

const ShapeItem = ({ shape, zoom = 1, onUpdate, onDelete, onDuplicate }) => {
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 })
  const shapeRef = useRef(null)

  const getContainerBounds = () => {
    // Find the overlay container for this shape's page
    const shapeElement = shapeRef.current
    if (shapeElement) {
      const overlay = shapeElement.closest('[data-page-id]')
      if (overlay) {
        const rect = overlay.getBoundingClientRect()
        return { 
          left: rect.left, 
          top: rect.top,
          width: rect.width,
          height: rect.height
        }
      }
    }
    // Fallback to overlay-container if exists
    const overlay = document.getElementById('overlay-container')
    if (overlay) {
      const rect = overlay.getBoundingClientRect()
      return { 
        left: rect.left, 
        top: rect.top,
        width: rect.width,
        height: rect.height
      }
    }
    return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
  }

  const handleMouseDown = (e) => {
    if (e.target.closest('button') || e.target.classList.contains('resize-handle')) {
      return
    }
    
    setIsDragging(true)
    const containerBounds = getContainerBounds()
    setDragOffset({
      x: (e.clientX - containerBounds.left) / zoom - shape.x,
      y: (e.clientY - containerBounds.top) / zoom - shape.y
    })
  }

  const handleResizeMouseDown = (e) => {
    e.stopPropagation()
    setIsResizing(true)
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: shape.width,
      height: shape.height
    })
  }

  useEffect(() => {
    if (!isDragging && !isResizing) return

    const handleMouseMove = (e) => {
      if (isDragging) {
        const containerBounds = getContainerBounds()
        let newX = (e.clientX - containerBounds.left) / zoom - dragOffset.x
        let newY = (e.clientY - containerBounds.top) / zoom - dragOffset.y
        
        // Get toolbar and page header position relative to overlay container to prevent dragging under them
        const overlay = shapeRef.current?.closest('[data-page-id]')
        let minY = 0
        if (overlay) {
          const overlayRect = overlay.getBoundingClientRect()
          
          // Find page header (the gray header above editor)
          const pageHeader = overlay.parentElement?.querySelector('.bg-gray-50')
          let headerBottom = 0
          if (pageHeader) {
            const headerRect = pageHeader.getBoundingClientRect()
            headerBottom = (headerRect.bottom - overlayRect.top) / zoom
          }
          
          // Find toolbar
          const toolbar = overlay.parentElement?.querySelector('.ql-toolbar')
          let toolbarBottom = 0
          if (toolbar) {
            const toolbarRect = toolbar.getBoundingClientRect()
            toolbarBottom = (toolbarRect.bottom - overlayRect.top) / zoom
          }
          
          // Use the maximum of header bottom and toolbar bottom
          minY = Math.max(0, Math.max(headerBottom, toolbarBottom))
          
          // For circles, account for the radius offset in the rendered position
          if (shape.type === 'circle') {
            const radius = Math.sqrt(Math.pow(shape.width, 2) + Math.pow(shape.height, 2)) / 2
            // The circle's top is rendered at shape.y + shape.height/2 - radius
            // So we need to ensure shape.y + shape.height/2 - radius >= minY
            // Which means shape.y >= minY - shape.height/2 + radius
            minY = minY - shape.height / 2 + radius
          }
        }
        
        // Constrain to container boundaries (accounting for shape size and toolbar)
        const shapeWidth = Math.abs(shape.width)
        const shapeHeight = Math.abs(shape.height)
        const maxX = Math.max(0, (containerBounds.width / zoom) - shapeWidth)
        const maxY = Math.max(0, (containerBounds.height / zoom) - shapeHeight)
        
        newX = Math.max(0, Math.min(maxX, newX))
        newY = Math.max(minY, Math.min(maxY, newY))
        
        onUpdate(shape.id, {
          x: newX,
          y: newY
        })
      } else if (isResizing) {
        const deltaX = (e.clientX - resizeStart.x) / zoom
        const deltaY = (e.clientY - resizeStart.y) / zoom
        
        let newWidth = resizeStart.width + deltaX
        let newHeight = resizeStart.height + deltaY
        
        // Minimum size constraints
        if (shape.type === 'line') {
          const minLength = 10
          const currentLength = Math.sqrt(newWidth ** 2 + newHeight ** 2)
          if (currentLength < minLength) {
            const scale = minLength / currentLength
            newWidth *= scale
            newHeight *= scale
          }
        } else {
          newWidth = Math.max(20, newWidth)
          newHeight = Math.max(20, newHeight)
        }
        
        onUpdate(shape.id, {
          width: newWidth,
          height: newHeight
        })
      }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
      setIsResizing(false)
    }
    
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, isResizing, dragOffset, resizeStart, shape.id, shape.type, zoom, onUpdate])

  const renderShape = () => {
    const style = {
      position: 'absolute',
      left: `${shape.x * zoom}px`,
      top: `${shape.y * zoom}px`,
      width: `${Math.abs(shape.width) * zoom}px`,
      height: `${Math.abs(shape.height) * zoom}px`,
      border: `${Math.max(1, shape.lineWidth * zoom)}px solid ${shape.color}`,
      background: shape.fill ? shape.color : 'transparent',
      pointerEvents: 'auto'
    }

    if (shape.type === 'rectangle') {
      return (
        <div
          ref={shapeRef}
          data-shape-item="true"
          className="group relative"
          style={{
            ...style,
            cursor: isDragging ? 'grabbing' : isResizing ? 'nwse-resize' : 'grab',
            zIndex: (isDragging || isResizing) ? 10000 : 100
          }}
          onMouseDown={handleMouseDown}
          onDoubleClick={(e) => {
            e.stopPropagation()
            if (onDuplicate) {
              onDuplicate(shape.id)
            }
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete(shape.id)
            }}
            className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
            title="Delete shape"
          >
            <FaTrash size={10} />
          </button>
          
          {/* Resize handle */}
          <div
            className="resize-handle absolute bottom-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-nwse-resize"
            onMouseDown={handleResizeMouseDown}
            title="Resize"
            style={{
              width: '12px',
              height: '12px',
              background: shape.color,
              border: '2px solid white',
              borderRadius: '2px',
              zIndex: 20
            }}
          >
            <FaExpand className="text-white" size={8} style={{ position: 'absolute', bottom: '1px', right: '1px' }} />
          </div>
        </div>
      )
    } else if (shape.type === 'circle') {
      const radius = Math.sqrt(Math.pow(shape.width, 2) + Math.pow(shape.height, 2)) / 2
      return (
        <div
          ref={shapeRef}
          data-shape-item="true"
          className="group relative"
          style={{
            ...style,
            borderRadius: '50%',
            width: `${radius * 2 * zoom}px`,
            height: `${radius * 2 * zoom}px`,
            left: `${(shape.x + shape.width / 2 - radius) * zoom}px`,
            top: `${(shape.y + shape.height / 2 - radius) * zoom}px`,
            cursor: isDragging ? 'grabbing' : isResizing ? 'nwse-resize' : 'grab',
            zIndex: (isDragging || isResizing) ? 10000 : 100
          }}
          onMouseDown={handleMouseDown}
          onDoubleClick={(e) => {
            e.stopPropagation()
            if (onDuplicate) {
              onDuplicate(shape.id)
            }
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete(shape.id)
            }}
            className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
            title="Delete shape"
          >
            <FaTrash size={10} />
          </button>
          
          {/* Resize handle */}
          <div
            className="resize-handle absolute bottom-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-nwse-resize"
            onMouseDown={handleResizeMouseDown}
            title="Resize"
            style={{
              width: '12px',
              height: '12px',
              background: shape.color,
              border: '2px solid white',
              borderRadius: '50%',
              zIndex: 20
            }}
          >
            <FaExpand className="text-white" size={8} style={{ position: 'absolute', bottom: '1px', right: '1px' }} />
          </div>
        </div>
      )
    } else if (shape.type === 'line') {
      const angle = Math.atan2(shape.height, shape.width) * 180 / Math.PI
      const length = Math.sqrt(shape.width ** 2 + shape.height ** 2)
      
      return (
        <div
          ref={shapeRef}
          data-shape-item="true"
          className="group relative"
          style={{
            position: 'absolute',
            left: `${shape.x * zoom}px`,
            top: `${shape.y * zoom}px`,
            width: `${length * zoom}px`,
            height: `${Math.max(1, shape.lineWidth * zoom)}px`,
            background: shape.color,
            transform: `rotate(${angle}deg)`,
            transformOrigin: 'left center',
            pointerEvents: 'auto',
            cursor: isDragging ? 'grabbing' : isResizing ? 'nwse-resize' : 'grab',
            zIndex: (isDragging || isResizing) ? 10000 : 100
          }}
          onMouseDown={handleMouseDown}
          onDoubleClick={(e) => {
            e.stopPropagation()
            if (onDuplicate) {
              onDuplicate(shape.id)
            }
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete(shape.id)
            }}
            className="absolute -top-2 right-0 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
            title="Delete shape"
          >
            <FaTrash size={10} />
          </button>
          
          {/* Resize handle at the end of the line */}
          <div
            className="resize-handle absolute top-1/2 right-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-nwse-resize"
            onMouseDown={handleResizeMouseDown}
            title="Resize"
            style={{
              width: '12px',
              height: '12px',
              background: shape.color,
              border: '2px solid white',
              borderRadius: '50%',
              transform: 'translate(50%, -50%)',
              zIndex: 20
            }}
          >
            <FaExpand className="text-white" size={8} style={{ position: 'absolute', bottom: '1px', right: '1px' }} />
          </div>
        </div>
      )
    }
  }

  return renderShape()
}

export default ShapeItem

