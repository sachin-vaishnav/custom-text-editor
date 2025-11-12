import React, { useState, useEffect } from 'react'
import TextEditor from './TextEditor'
import ImageItem from './ImageItem'
import ShapeItem from './ShapeItem'
import ShapeDrawer from './ShapeDrawer'
import TableItem from './TableItem'
import CheckboxItem from './CheckboxItem'
import RadioItem from './RadioItem'
import { FaArrowUp, FaArrowDown, FaTrash } from 'react-icons/fa'

const MultiPageEditor = ({ 
  pages, 
  currentPageId, 
  activeTool,
  activeShape,
  shapeZoom,
  shapeColor,
  shapeLineWidth,
  onContentChange,
  onImageUpdate,
  onImageDelete,
  onShapeUpdate,
  onShapeDelete,
  onShapeDrawn,
  onTableUpdate,
  onTableDelete,
  onCheckboxUpdate,
  onCheckboxDelete,
  onRadioUpdate,
  onRadioDelete,
  onPageClick,
  onAddPageAbove,
  onAddPageBelow,
  onDeletePage
}) => {
  // Force re-render when table is clicked/dragged to update z-index
  const [tableInteractionId, setTableInteractionId] = useState(null)
  
  useEffect(() => {
    const checkTableInteraction = () => {
      if (window.draggingTableId !== tableInteractionId) {
        setTableInteractionId(window.draggingTableId)
      }
    }
    
    // Check periodically for table interaction
    const interval = setInterval(checkTableInteraction, 50)
    
    return () => clearInterval(interval)
  }, [tableInteractionId])
  
  return (
    <div className="space-y-8 relative flex flex-col items-center">
      {pages.map((page, index) => {
        const isCurrentPage = page.id === currentPageId
        
        return (
          <div 
            key={page.id} 
            className="relative page-break flex flex-col items-center"
            id={`page-${page.id}`}
          >
            {/* Page Container - A4 Size */}
                <div 
                  className={`bg-white rounded-lg shadow-lg overflow-hidden relative transition-all ${
                    isCurrentPage ? 'ring-2 ring-blue-500' : 'hover:ring-1 hover:ring-gray-300 cursor-pointer'
                  }`}
                  style={{
                    width: '21cm',
                    height: '29.7cm',
                    minWidth: '21cm',
                    minHeight: '29.7cm',
                    maxWidth: '21cm',
                    maxHeight: '29.7cm'
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    return false
                  }}
                  onClick={(e) => {
                    // Don't trigger page click if in shape mode or if clicking on ShapeDrawer
                    if (activeTool === 'shape' || e.target.closest('[data-shape-drawer]')) {
                      return
                    }
                    // Don't trigger if clicking on toolbar or editor content
                    if (e.target.closest('.ql-toolbar') || e.target.closest('.ql-editor')) {
                      return
                    }
                    // Make page active when clicking on page container
                    if (!isCurrentPage) {
                      onPageClick && onPageClick(page.id)
                      // Also ensure text tool is active when clicking on a page
                      // This will be handled by the parent component if needed
                    }
                  }}
                >
              {/* Page Header with Page Count */}
              <div className="bg-gray-50 border-b border-gray-200 relative">
                <div className="px-6 py-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600 whitespace-nowrap">
                    {page.name} ({index + 1} of {pages.length})
                  </span>
                  {/* Page Controls - Show only for current page, positioned in top-right corner */}
                  {isCurrentPage && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onAddPageAbove && onAddPageAbove(page.id)
                        }}
                        className="p-1.5 bg-white border border-gray-300 rounded shadow-sm hover:bg-gray-50 transition-colors"
                        title="Add page above"
                      >
                        <FaArrowUp className="text-gray-600 text-xs" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onAddPageBelow && onAddPageBelow(page.id)
                        }}
                        className="p-1.5 bg-white border border-gray-300 rounded shadow-sm hover:bg-gray-50 transition-colors"
                        title="Add page below"
                      >
                        <FaArrowDown className="text-gray-600 text-xs" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onDeletePage && onDeletePage(page.id)
                        }}
                        className="p-1.5 bg-white border border-gray-300 rounded shadow-sm hover:bg-red-50 transition-colors"
                        title="Delete page"
                      >
                        <FaTrash className="text-red-500 text-xs" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

                  {/* Editor Content */}
                  <div 
                    className="relative"
                    onClick={(e) => {
                      // If clicking inside editor, make this page active
                      if (!isCurrentPage) {
                        e.stopPropagation()
                        onPageClick && onPageClick(page.id)
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      return false
                    }}
                    style={{ 
                      // Always allow text editor to be interactive
                      // ShapeDrawer will handle preventing drawing when clicking on editor
                      pointerEvents: 'auto' 
                    }}
                  >
                    <TextEditor
                      content={page.content || ''}
                      setContent={(content) => onContentChange(page.id, content)}
                      isActive={isCurrentPage} // Always active when page is current
                      // Always show toolbar when page is current - toolbar is for text editing
                      showToolbar={isCurrentPage} 
                      pageId={page.id}
                      isCurrentPage={isCurrentPage}
                      key={`editor-${page.id}-${isCurrentPage}`} // Force re-render when page becomes active/inactive
                      toolbarContainerId="global-toolbar-container"
                    />
                  </div>

              {/* Images and Shapes Overlay */}
              <div 
                className="absolute top-0 left-0 w-full h-full pointer-events-none"
                style={{ zIndex: 5 }}
                data-page-id={page.id}
                onClick={(e) => {
                  // If clicking on empty overlay area, make this page active
                  if (!isCurrentPage && e.target === e.currentTarget && activeTool !== 'shape') {
                    onPageClick && onPageClick(page.id)
                  }
                }}
              >
                {(page.images || []).map((image) => (
                  <div key={image.id} className="pointer-events-auto">
                    <ImageItem
                      image={image}
                      onUpdate={(id, updates) => onImageUpdate(page.id, id, updates)}
                      onDelete={(id) => onImageDelete(page.id, id)}
                    />
                  </div>
                ))}
                {(page.shapes || []).map((shape) => (
                  <div key={shape.id} className="pointer-events-auto">
                    <ShapeItem
                      shape={shape}
                      zoom={shapeZoom}
                      onUpdate={(id, updates) => onShapeUpdate(page.id, id, updates)}
                      onDelete={(id) => onShapeDelete(page.id, id)}
                      onDuplicate={(id) => {
                        // Find the shape to duplicate
                        const shapeToDuplicate = page.shapes.find(s => s.id === id)
                        if (shapeToDuplicate) {
                          // Create a copy with offset position
                          const newShape = {
                            ...shapeToDuplicate,
                            id: Date.now(),
                            x: shapeToDuplicate.x + 20,
                            y: shapeToDuplicate.y + 20
                          }
                          // Add the duplicated shape to the page
                          const updatedShapes = [...(page.shapes || []), newShape]
                          // Use onShapeDrawn or create a new handler - let's check App.jsx
                          // Actually, we need to add it via onShapeDrawn
                          if (onShapeDrawn) {
                            onShapeDrawn(page.id, newShape)
                          }
                        }
                      }}
                    />
                  </div>
                ))}
                {(page.tables || []).map((table) => (
                  <div key={table.id} className="pointer-events-auto">
                    <TableItem
                      table={table}
                      onUpdate={(id, updates) => onTableUpdate(page.id, id, updates)}
                      onDelete={(id) => onTableDelete(page.id, id)}
                    />
                  </div>
                ))}
                {(page.checkboxes || []).map((checkbox) => {
                  // Check if checkbox is attached to a table - if so, give it higher z-index than table
                  const isAttachedToTable = checkbox.attachedToTable !== undefined && checkbox.attachedToTable !== null
                  // Also check if checkbox overlaps with any table (for items on table but not attached)
                  let isOnTable = false
                  if (!isAttachedToTable) {
                    const checkboxSize = (checkbox.width || 20) + 20
                    const checkboxHeight = (checkbox.height || 20) + 20
                    const checkboxRight = checkbox.x + checkboxSize
                    const checkboxBottom = checkbox.y + checkboxHeight
                    
                    for (const table of page.tables || []) {
                      const tableRight = table.x + table.width
                      const tableBottom = table.y + table.height
                      // Add small margin to prevent items touching border from being considered "on table"
                      const margin = 5
                      const isCompletelyInside = checkbox.x >= (table.x + margin) && 
                                                checkboxRight <= (tableRight - margin) &&
                                                checkbox.y >= (table.y + margin) && 
                                                checkboxBottom <= (tableBottom - margin)
                      if (isCompletelyInside) {
                        isOnTable = true
                        break
                      }
                    }
                  }
                  
                  // Items on table should ALWAYS have z-index higher than table
                  // Table has z-index 10000 when dragging, 10 when not dragging
                  // Items on table should always be 10001 to stay above table
                  const zIndex = (isAttachedToTable || isOnTable) ? 10001 : 9999
                  
                  return (
                    <div key={checkbox.id} className="pointer-events-auto" style={{ zIndex }}>
                      <CheckboxItem
                        checkbox={checkbox}
                        onUpdate={(id, updates) => onCheckboxUpdate(page.id, id, updates)}
                        onDelete={(id) => onCheckboxDelete(page.id, id)}
                      />
                    </div>
                  )
                })}
                {(page.radios || []).map((radio) => {
                  // Check if radio is attached to a table - if so, give it higher z-index than table
                  const isAttachedToTable = radio.attachedToTable !== undefined && radio.attachedToTable !== null
                  // Also check if radio overlaps with any table (for items on table but not attached)
                  let isOnTable = false
                  if (!isAttachedToTable) {
                    const radioSize = (radio.width || 20) + 20
                    const radioHeight = (radio.height || 20) + 20
                    const radioRight = radio.x + radioSize
                    const radioBottom = radio.y + radioHeight
                    
                    for (const table of page.tables || []) {
                      const tableRight = table.x + table.width
                      const tableBottom = table.y + table.height
                      // Add small margin to prevent items touching border from being considered "on table"
                      const margin = 5
                      const isCompletelyInside = radio.x >= (table.x + margin) && 
                                                radioRight <= (tableRight - margin) &&
                                                radio.y >= (table.y + margin) && 
                                                radioBottom <= (tableBottom - margin)
                      if (isCompletelyInside) {
                        isOnTable = true
                        break
                      }
                    }
                  }
                  
                  // Items on table should ALWAYS have z-index higher than table
                  // Table has z-index 10000 when dragging, 10 when not dragging
                  // Items on table should always be 10001 to stay above table
                  const zIndex = (isAttachedToTable || isOnTable) ? 10001 : 9999
                  
                  return (
                    <div key={radio.id} className="pointer-events-auto" style={{ zIndex }}>
                      <RadioItem
                        radio={radio}
                        onUpdate={(id, updates) => onRadioUpdate(page.id, id, updates)}
                        onDelete={(id) => onRadioDelete(page.id, id)}
                      />
                    </div>
                  )
                })}

                {/* Shape Drawer - inside overlay so it can find the overlay container */}
                {activeTool === 'shape' && activeShape && isCurrentPage && (
                  <ShapeDrawer
                    activeShape={activeShape}
                    color={shapeColor}
                    lineWidth={shapeLineWidth}
                    onShapeDrawn={(shape) => onShapeDrawn && onShapeDrawn(page.id, shape)}
                    pageId={page.id}
                    isActive={isCurrentPage}
                  />
                )}
              </div>
            </div>

            {/* Page Break Indicator */}
            {index < pages.length - 1 && (
              <div className="w-full flex items-center justify-center py-4">
                <div className="flex items-center gap-2 text-gray-400">
                  <div className="h-px w-16 bg-gray-300"></div>
                  <span className="text-xs">Page Break</span>
                  <div className="h-px w-16 bg-gray-300"></div>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default MultiPageEditor

