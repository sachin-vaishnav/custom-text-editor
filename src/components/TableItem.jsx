import React, { useState, useRef, useEffect } from 'react'
import { FaTrash, FaGripVertical } from 'react-icons/fa'

const TableItem = ({ table, onUpdate, onDelete }) => {
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 })
  const tableRef = useRef(null)
  const focusedCellRef = useRef(null)
  const cellRefs = useRef({})

  useEffect(() => {
    if (typeof window.tableCellBeingEdited === 'undefined') window.tableCellBeingEdited = false
    if (typeof window.preventQuillAutoFocus === 'undefined') window.preventQuillAutoFocus = false
  }, [])

  const [cellContents, setCellContents] = useState(() => {
    const contents = {}
    for (let row = 0; row < table.rows; row++) {
      for (let col = 0; col < table.cols; col++) {
        const cellId = `cell${row}_${col}`
        contents[cellId] = table.cells?.[cellId] ?? `cell${row * table.cols + col + 1}`
      }
    }
    return contents
  })

  useEffect(() => {
    // ensure DOM cell content matches state for non-focused cells
    Object.keys(cellContents).forEach(cellId => {
      const el = cellRefs.current[cellId]
      if (!el) return
      if (focusedCellRef.current !== cellId && document.activeElement !== el) {
        const cur = el.textContent || ''
        const should = cellContents[cellId] || ''
        if (cur !== should) el.textContent = should
      }
      // ensure attributes
      if (el.contentEditable !== 'true') el.contentEditable = 'true'
      if (!el.hasAttribute('contenteditable')) el.setAttribute('contenteditable', 'true')
    })
  }, [cellContents])

  useEffect(() => {
    if (table.cells) {
      setCellContents(prev => {
        const next = { ...prev }
        Object.keys(table.cells).forEach(cellId => {
          if (focusedCellRef.current !== cellId) next[cellId] = table.cells[cellId]
        })
        return next
      })
    }
  }, [table.cells])

  const handleCellChange = (cellId, value) => {
    setCellContents(prev => ({ ...prev, [cellId]: value }))
    if (handleCellChange.timeout) clearTimeout(handleCellChange.timeout)
    handleCellChange.timeout = setTimeout(() => {
      onUpdate(table.id, { cells: { ...cellContents, [cellId]: value } })
    }, 300)
  }

  const handleMouseDown = (e) => {
    // Store which table is being interacted with (for z-index management)
    window.draggingTableId = table.id
    
    if (e.target.closest('.drag-handle')) {
      setIsDragging(true)
      setDragStart({ x: e.clientX - table.x, y: e.clientY - table.y })
      e.preventDefault()
      return
    }
    if (e.target.closest('.resize-handle')) {
      setIsResizing(true)
      setResizeStart({ x: e.clientX, y: e.clientY, width: table.width, height: table.height })
      e.preventDefault()
      return
    }
  }

  useEffect(() => {
    if (!isDragging && !isResizing) return
    const handleMouseMove = (e) => {
      if (isDragging) {
        const newX = e.clientX - dragStart.x
        const newY = e.clientY - dragStart.y
        const container = tableRef.current?.closest('[data-page-id]')
        if (!container) return
        const containerRect = container.getBoundingClientRect()
        const tableRect = tableRef.current?.getBoundingClientRect()
        if (!tableRect) return
        const minX = 0
        const minY = (() => {
          const pageHeader = container.querySelector('.bg-gray-50')
          const toolbar = container.querySelector('.ql-toolbar')
          return (pageHeader?.offsetHeight || 0) + (toolbar?.offsetHeight || 0)
        })()
        const maxX = containerRect.width - tableRect.width
        const maxY = containerRect.height - tableRect.height
        const constrainedX = Math.max(minX, Math.min(maxX, newX))
        const constrainedY = Math.max(minY, Math.min(maxY, newY))
        onUpdate(table.id, { x: constrainedX, y: constrainedY })
      } else if (isResizing) {
        const deltaX = e.clientX - resizeStart.x
        const deltaY = e.clientY - resizeStart.y
        const newWidth = Math.max(200, resizeStart.width + deltaX)
        const newHeight = Math.max(100, resizeStart.height + deltaY)
        onUpdate(table.id, { width: newWidth, height: newHeight })
      }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
      setIsResizing(false)
      // Clear dragging table ID
      if (window.draggingTableId === table.id) {
        window.draggingTableId = null
      }
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, isResizing, dragStart, resizeStart, table, onUpdate])

  
  return (
    <div
      ref={tableRef}
      data-table-item="true"
      className="absolute border-2 border-gray-400 bg-white shadow-xl rounded-lg"
      style={{
        left: `${table.x}px`,
        top: `${table.y}px`,
        width: `${table.width}px`,
        height: `${table.height}px`,
        zIndex: (isDragging || isResizing || window.draggingTableId === table.id) ? 10000 : 10,
        overflow: 'visible'
      }}
      onMouseDown={handleMouseDown}
    >
      <div
        className="drag-handle absolute top-0 left-0 w-full h-7 bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-300 flex items-center justify-between px-3 cursor-move hover:from-gray-100 hover:to-gray-200 transition-colors"
      >
        <FaGripVertical className="text-gray-400" />
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete(table.id)
          }}
          className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
          title="Delete Table"
        >
          <FaTrash size={12} />
        </button>
      </div>

      <div className="mt-7 overflow-hidden" style={{ height: `calc(100% - 28px)` }}>
        <table className="w-full border-collapse bg-white" style={{ fontSize: '14px', tableLayout: 'fixed', width: '100%' }}>
          <colgroup>
            {Array.from({ length: table.cols }).map((_, colIndex) => (
              <col key={colIndex} style={{ width: `${100 / table.cols}%` }} />
            ))}
          </colgroup>
          <tbody>
            {Array.from({ length: table.rows }).map((_, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50 transition-colors">
                {Array.from({ length: table.cols }).map((_, colIndex) => {
                  const cellId = `cell${rowIndex}_${colIndex}`
                  return (
                    <td 
                      key={colIndex} 
                      className="border border-gray-300 bg-white align-top transition-all" 
                      style={{ 
                        width: `${100 / table.cols}%`,
                        minHeight: '45px',
                        padding: '10px 14px',
                        verticalAlign: 'top',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        ref={(el) => {
                          if (el) {
                            cellRefs.current[cellId] = el
                            const initialContent = cellContents[cellId] || ''
                            if (el.textContent !== initialContent && focusedCellRef.current !== cellId) el.textContent = initialContent
                            if (el.contentEditable !== 'true') el.contentEditable = 'true'
                          }
                        }}
                        contentEditable
                        suppressContentEditableWarning
                        className="outline-none min-h-[24px] w-full focus:bg-blue-50 rounded px-1 py-0.5 transition-colors"
                        style={{
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          overflowWrap: 'break-word',
                          lineHeight: '1.6',
                          fontSize: '14px'
                        }}
                        onInput={(e) => {
                          // Live update (debounced upstream)
                          const newValue = e.target.textContent || ''
                          handleCellChange(cellId, newValue)
                        }}
                        onMouseDown={(e) => {
                          // immediately mark editing to prevent Quill from stealing focus
                          window.tableCellBeingEdited = true
                          window.preventQuillAutoFocus = true
                          // stop propagation so parent editors don't react
                          e.stopPropagation()
                          // focus immediately
                          try {
                            e.target.focus()
                          } catch (err) {}
                        }}
                        onClick={(e) => {
                          window.tableCellBeingEdited = true
                          window.preventQuillAutoFocus = true
                          e.stopPropagation()
                          try { e.target.focus() } catch (err) {}
                        }}
                        onFocus={(e) => {
                          window.tableCellBeingEdited = true
                          window.preventQuillAutoFocus = true
                          focusedCellRef.current = cellId
                          e.stopPropagation()
                        }}
                        onBlur={(e) => {
                          // clear flags only on blur of this cell
                          focusedCellRef.current = null
                          const final = e.target.textContent || ''
                          setCellContents(prev => ({ ...prev, [cellId]: final }))
                          handleCellChange(cellId, final)
                          // allow Quill to auto-focus again after small delay
                          setTimeout(() => {
                            window.tableCellBeingEdited = false
                            window.preventQuillAutoFocus = false
                          }, 50)
                        }}
                        suppressHydrationWarning
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        className="resize-handle absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
        style={{
          background: 'linear-gradient(-45deg, transparent 30%, #999 30%, #999 35%, transparent 35%, transparent 65%, #999 65%, #999 70%, transparent 70%)'
        }}
      />
    </div>
  )
}

export default TableItem
