import React, { useState, useRef } from 'react'
import { FaTrash } from 'react-icons/fa'

const CheckboxItem = ({ checkbox, onUpdate, onDelete }) => {
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 })
  const checkboxRef = useRef(null)

  const getContainerBounds = () => {
    const checkboxElement = checkboxRef.current
    if (checkboxElement) {
      const overlay = checkboxElement.closest('[data-page-id]')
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
    return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
  }

  const handleMouseDown = (e) => {
    // Don't start drag if clicking on resize handle, buttons, or directly on input
    if (e.target.classList.contains('resize-handle') || 
        e.target.closest('button') || 
        e.target.closest('.control-buttons') ||
        e.target.tagName === 'INPUT') {
      return
    }
    
    // Allow drag when clicking on the container div, not the input
    setIsDragging(true)
    const containerBounds = getContainerBounds()
    setDragOffset({
      x: e.clientX - containerBounds.left - checkbox.x,
      y: e.clientY - containerBounds.top - checkbox.y
    })
    e.preventDefault()
  }

  const handleResizeMouseDown = (e) => {
    e.stopPropagation()
    setIsResizing(true)
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: checkbox.width,
      height: checkbox.height
    })
  }

  const handleMouseMove = (e) => {
    if (isDragging) {
      const containerBounds = getContainerBounds()
      let newX = e.clientX - containerBounds.left - dragOffset.x
      let newY = e.clientY - containerBounds.top - dragOffset.y
      
      const overlay = checkboxRef.current?.closest('[data-page-id]')
      let minY = 0
      if (overlay) {
        const overlayRect = overlay.getBoundingClientRect()
        const pageHeader = overlay.parentElement?.querySelector('.bg-gray-50')
        let headerBottom = 0
        if (pageHeader) {
          const headerRect = pageHeader.getBoundingClientRect()
          headerBottom = headerRect.bottom - overlayRect.top
        }
        const toolbar = overlay.parentElement?.querySelector('.ql-toolbar')
        let toolbarBottom = 0
        if (toolbar) {
          const toolbarRect = toolbar.getBoundingClientRect()
          toolbarBottom = toolbarRect.bottom - overlayRect.top
        }
        minY = Math.max(0, Math.max(headerBottom, toolbarBottom))
      }
      
      const containerWidth = checkbox.width + 20
      const containerHeight = checkbox.height + 20
      const maxX = Math.max(0, containerBounds.width - containerWidth)
      const maxY = Math.max(0, containerBounds.height - containerHeight)
      
      newX = Math.max(0, Math.min(maxX, newX))
      newY = Math.max(minY, Math.min(maxY, newY))
      
      onUpdate(checkbox.id, {
        x: newX,
        y: newY
      })
    } else if (isResizing) {
      const deltaX = e.clientX - resizeStart.x
      const deltaY = e.clientY - resizeStart.y
      
      const newSize = Math.max(16, Math.min(resizeStart.width + deltaX, resizeStart.height + deltaY))
      
      onUpdate(checkbox.id, {
        width: newSize,
        height: newSize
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
      ref={checkboxRef}
      data-checkbox-item="true"
      className="absolute group"
      style={{
        left: `${checkbox.x}px`,
        top: `${checkbox.y}px`,
        width: `${checkbox.width + 20}px`,
        height: `${checkbox.height + 20}px`,
        cursor: isDragging ? 'grabbing' : 'grab',
        zIndex: 9999
      }}
      onMouseDown={handleMouseDown}
    >
      <div 
        className="w-full h-full flex items-center justify-center border-2 border-transparent hover:border-blue-400 rounded transition-colors p-2"
      >
        <input
          type="checkbox"
          checked={checkbox.checked || false}
          onChange={(e) => {
            e.stopPropagation()
            onUpdate(checkbox.id, { checked: e.target.checked })
          }}
          onMouseDown={(e) => {
            // Prevent drag when clicking directly on input, but allow checkbox toggle
            e.stopPropagation()
          }}
          style={{
            width: `${checkbox.width}px`,
            height: `${checkbox.height}px`,
            cursor: 'pointer',
            pointerEvents: 'auto'
          }}
          className="cursor-pointer"
        />
      </div>

      {/* Control buttons */}
      <div className="control-buttons absolute -top-8 right-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 z-10">
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete(checkbox.id)
          }}
          className="p-1 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg"
          title="Delete"
        >
          <FaTrash size={10} />
        </button>
      </div>

      {/* Resize handle */}
      <div
        className="resize-handle absolute bottom-0 right-0 w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity cursor-se-resize bg-blue-500 rounded-tl"
        onMouseDown={handleResizeMouseDown}
        title="Resize"
      />
    </div>
  )
}

export default CheckboxItem

