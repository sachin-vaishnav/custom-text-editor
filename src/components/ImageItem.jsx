import React, { useState, useRef } from 'react'
import { FaTrash, FaExpand, FaUndo, FaRedo } from 'react-icons/fa'

const ImageItem = ({ image, onUpdate, onDelete }) => {
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 })
  const imageRef = useRef(null)

  const getContainerBounds = () => {
    // Find the overlay container for this image's page
    const imageElement = imageRef.current
    if (imageElement) {
      const overlay = imageElement.closest('[data-page-id]')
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
    if (e.target.classList.contains('resize-handle') || 
        e.target.closest('button') || 
        e.target.closest('.control-buttons')) {
      return
    }
    
    setIsDragging(true)
    const containerBounds = getContainerBounds()
    setDragOffset({
      x: e.clientX - containerBounds.left - image.x,
      y: e.clientY - containerBounds.top - image.y
    })
  }

  const handleResizeMouseDown = (e) => {
    e.stopPropagation()
    setIsResizing(true)
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: image.width,
      height: image.height
    })
  }

  const handleMouseMove = (e) => {
    if (isDragging) {
      const containerBounds = getContainerBounds()
      let newX = e.clientX - containerBounds.left - dragOffset.x
      let newY = e.clientY - containerBounds.top - dragOffset.y
      
      // Get toolbar and page header position relative to overlay container to prevent dragging under them
      const overlay = imageRef.current?.closest('[data-page-id]')
      let minY = 0
      if (overlay) {
        const overlayRect = overlay.getBoundingClientRect()
        
        // Find page header (the gray header above editor)
        const pageHeader = overlay.parentElement?.querySelector('.bg-gray-50')
        let headerBottom = 0
        if (pageHeader) {
          const headerRect = pageHeader.getBoundingClientRect()
          headerBottom = headerRect.bottom - overlayRect.top
        }
        
        // Find toolbar
        const toolbar = overlay.parentElement?.querySelector('.ql-toolbar')
        let toolbarBottom = 0
        if (toolbar) {
          const toolbarRect = toolbar.getBoundingClientRect()
          toolbarBottom = toolbarRect.bottom - overlayRect.top
        }
        
        // Use the maximum of header bottom and toolbar bottom
        minY = Math.max(0, Math.max(headerBottom, toolbarBottom))
      }
      
      // Constrain to container boundaries (accounting for image size and toolbar)
      const maxX = Math.max(0, containerBounds.width - image.width)
      const maxY = Math.max(0, containerBounds.height - image.height)
      
      newX = Math.max(0, Math.min(maxX, newX))
      newY = Math.max(minY, Math.min(maxY, newY))
      
      onUpdate(image.id, {
        x: newX,
        y: newY
      })
    } else if (isResizing) {
      const deltaX = e.clientX - resizeStart.x
      const deltaY = e.clientY - resizeStart.y
      
      onUpdate(image.id, {
        width: Math.max(50, resizeStart.width + deltaX),
        height: Math.max(50, resizeStart.height + deltaY)
      })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
    setIsResizing(false)
  }

  React.useEffect(() => {
    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, isResizing, dragOffset, resizeStart])

  return (
    <div
      ref={imageRef}
      data-image-item="true"
      className="absolute group"
      style={{
        left: `${image.x}px`,
        top: `${image.y}px`,
        width: `${image.width}px`,
        height: `${image.height}px`,
        cursor: isDragging ? 'grabbing' : 'grab',
        zIndex: isDragging ? 1000 : 5
      }}
      onMouseDown={handleMouseDown}
    >
      <img
        src={image.url}
        alt="Document image"
        className="w-full h-full object-contain border-2 border-transparent hover:border-blue-400 rounded transition-colors"
        style={{
          transform: `rotate(${image.rotation}deg)`
        }}
        draggable={false}
      />

      {/* Control buttons */}
      <div className="control-buttons absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 z-10">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onUpdate(image.id, { rotation: image.rotation - 90 })
          }}
          className="p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 shadow-lg"
          title="Rotate Left"
        >
          <FaUndo size={12} />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onUpdate(image.id, { rotation: image.rotation + 90 })
          }}
          className="p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 shadow-lg"
          title="Rotate Right"
        >
          <FaRedo size={12} />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete(image.id)
          }}
          className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg"
          title="Delete"
        >
          <FaTrash size={12} />
        </button>
      </div>

      {/* Resize handle */}
      <div
        className="resize-handle absolute bottom-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity"
        onMouseDown={handleResizeMouseDown}
        title="Resize"
      >
        <FaExpand className="text-blue-500" size={16} />
      </div>
    </div>
  )
}

export default ImageItem

