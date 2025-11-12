import React, { useState, useEffect, useRef } from 'react'

const TableModal = ({ isOpen, onClose, onInsert, mousePosition }) => {
  const [hoveredCell, setHoveredCell] = useState({ row: 0, col: 0 })
  const [selectedSize, setSelectedSize] = useState({ rows: 0, cols: 0 })
  const modalRef = useRef(null)

  const maxRows = 10
  const maxCols = 10

  useEffect(() => {
    if (isOpen && mousePosition) {
      // Position modal near mouse cursor (to the right)
      if (modalRef.current) {
        modalRef.current.style.left = `${mousePosition.x + 20}px`
        modalRef.current.style.top = `${mousePosition.y}px`
      }
    }
  }, [isOpen, mousePosition])

  const handleCellHover = (row, col) => {
    setHoveredCell({ row, col })
    setSelectedSize({ rows: row + 1, cols: col + 1 })
  }

  const handleCellClick = (row, col) => {
    const rows = row + 1
    const cols = col + 1
    onInsert(rows, cols)
    onClose()
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-40"
        onClick={onClose}
      />
      <div 
        ref={modalRef}
        className="fixed bg-white border border-gray-300 rounded-lg shadow-xl p-3 z-50"
        style={{
          left: mousePosition?.x ? `${mousePosition.x + 20}px` : '50%',
          top: mousePosition?.y ? `${mousePosition.y}px` : '50%',
          transform: mousePosition ? 'none' : 'translate(-50%, -50%)'
        }}
      >
        <div className="mb-2 text-xs text-gray-600 text-center">
          {selectedSize.rows > 0 && selectedSize.cols > 0 
            ? `${selectedSize.rows} × ${selectedSize.cols}`
            : 'Select table size'}
        </div>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${maxCols}, 1fr)` }}>
          {Array.from({ length: maxRows }).map((_, rowIndex) =>
            Array.from({ length: maxCols }).map((_, colIndex) => {
              const isHovered = rowIndex <= hoveredCell.row && colIndex <= hoveredCell.col
              return (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className="w-5 h-5 border border-gray-300 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isHovered ? 'rgb(58, 55, 128)' : 'white'
                  }}
                  onMouseEnter={() => handleCellHover(rowIndex, colIndex)}
                  onClick={() => handleCellClick(rowIndex, colIndex)}
                />
              )
            })
          )}
        </div>
      </div>
    </>
  )
}

export default TableModal

