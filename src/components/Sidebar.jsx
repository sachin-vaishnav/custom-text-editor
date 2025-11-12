import React, { useRef } from 'react'
import { 
  FaImage, 
  FaSquare, 
  FaCircle, 
  FaMinus, 
  FaFont,
  FaPlus,
  FaTrash,
  FaFileAlt,
  FaSave,
  FaTable,
  FaCheckSquare,
  FaDotCircle
} from 'react-icons/fa'

const Sidebar = ({ 
  activeTool, 
  setActiveTool, 
  activeShape, 
  setActiveShape, 
  onImageUpload, 
  shapeZoom, 
  setShapeZoom,
  shapeColor,
  setShapeColor,
  shapeLineWidth,
  setShapeLineWidth,
  pages,
  currentPageId,
  setCurrentPageId,
  onAddPage,
  onDeletePage,
  onSave,
  onAddTable,
  onAddCheckbox,
  onAddRadio
}) => {
  const fileInputRef = useRef(null)

  const handleImageClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-white shadow-lg border-r border-gray-200 z-40 overflow-y-auto">
      <div className="p-4 border-b border-gray-200">
        {/* <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-3">
          <FaFileAlt />
          Document Editor
        </h2> */}
        <button
          onClick={onSave}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-white font-medium transition-colors shadow-md hover:shadow-lg"
          style={{ backgroundColor: '#48459E' }}
          onMouseEnter={(e) => e.target.style.backgroundColor = '#3a3780'}
          onMouseLeave={(e) => e.target.style.backgroundColor = '#48459E'}
          title="Save Document"
        >
          <FaSave />
          <span>Save</span>
        </button>
      </div>

      {/* Pages Section */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-700 uppercase">Pages</h3>
          <button
            onClick={onAddPage}
            className="p-1.5 text-white rounded transition-colors"
            style={{ backgroundColor: '#48459E' }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#3a3780'}
            onMouseLeave={(e) => e.target.style.backgroundColor = '#48459E'}
            title="Add New Page"
          >
            <FaPlus size={12} />
          </button>
        </div>
        <div className="space-y-2">
          {pages.map((page) => (
            <div
              key={page.id}
              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                currentPageId === page.id
                  ? 'bg-blue-50 border border-blue-200'
                  : 'hover:bg-gray-50'
              }`}
              onClick={() => {
                setCurrentPageId(page.id)
                // Scroll to page in editor
                setTimeout(() => {
                  const pageElement = document.getElementById(`page-${page.id}`)
                  if (pageElement) {
                    pageElement.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                }, 100)
              }}
            >
              <span className="text-sm text-gray-700 flex-1 truncate">{page.name}</span>
              {pages.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onDeletePage(page.id)
                  }}
                  className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                  title="Delete Page"
                >
                  <FaTrash size={10} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tools Section */}
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700 uppercase mb-3">Tools</h3>
        
        {/* Text Editor Tool */}
          <button
            onClick={() => setActiveTool('text')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors mb-2 ${
              activeTool === 'text'
                ? 'text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
            }`}
            style={activeTool === 'text' ? { backgroundColor: '#48459E' } : {}}
            title="Text Editor"
          >
            <FaFont className="text-lg" />
            <span className="font-medium">Text Editor</span>
          </button>

        {/* Image Tool */}
        <div className="mb-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={onImageUpload}
            className="hidden"
          />
          <button
            onClick={handleImageClick}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-gray-50 text-gray-700 hover:bg-gray-100 transition-colors"
            title="Upload Image"
          >
            <FaImage className="text-lg" />
            <span className="font-medium">Upload Image</span>
          </button>
        </div>

        {/* Checkbox and Radio Tools - In one row */}
        <div className="mb-2 flex gap-2">
          <button
            onMouseDown={(e) => {
              // Store active element and selection before focus changes
              window.lastActiveElement = document.activeElement
              // Store selection range if exists
              try {
                const selection = window.getSelection()
                if (selection && selection.rangeCount > 0) {
                  window.lastSelectionRange = selection.getRangeAt(0).cloneRange()
                }
              } catch (err) {}
            }}
            onClick={(e) => {
              e.stopPropagation()
              if (onAddCheckbox) {
                onAddCheckbox(e)
              }
              // Restore focus and selection to saved element after a short delay
              setTimeout(() => {
                if (window.lastActiveElement && window.lastActiveElement.focus) {
                  try {
                    window.lastActiveElement.focus()
                    // Restore selection if we have it
                    if (window.lastSelectionRange) {
                      const selection = window.getSelection()
                      selection.removeAllRanges()
                      selection.addRange(window.lastSelectionRange)
                    }
                  } catch (err) {}
                }
              }, 50)
            }}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-3 rounded-lg bg-gray-50 text-gray-700 hover:bg-gray-100 transition-colors"
            title="Add Checkbox"
          >
            <FaCheckSquare className="text-lg" />
            <span className="font-medium text-sm">Checkbox</span>
          </button>
          <button
            onMouseDown={(e) => {
              // Store active element and selection before focus changes
              window.lastActiveElement = document.activeElement
              // Store selection range if exists
              try {
                const selection = window.getSelection()
                if (selection && selection.rangeCount > 0) {
                  window.lastSelectionRange = selection.getRangeAt(0).cloneRange()
                }
              } catch (err) {}
            }}
            onClick={(e) => {
              e.stopPropagation()
              if (onAddRadio) {
                onAddRadio(e)
              }
              // Restore focus and selection to saved element after a short delay
              setTimeout(() => {
                if (window.lastActiveElement && window.lastActiveElement.focus) {
                  try {
                    window.lastActiveElement.focus()
                    // Restore selection if we have it
                    if (window.lastSelectionRange) {
                      const selection = window.getSelection()
                      selection.removeAllRanges()
                      selection.addRange(window.lastSelectionRange)
                    }
                  } catch (err) {}
                }
              }, 50)
            }}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-3 rounded-lg bg-gray-50 text-gray-700 hover:bg-gray-100 transition-colors"
            title="Add Radio Button"
          >
            <FaDotCircle className="text-lg" />
            <span className="font-medium text-sm">Radio</span>
          </button>
        </div>

        {/* Table Tool */}
        <div className="mb-2">
          <button
            onClick={(e) => {
              if (onAddTable) {
                onAddTable(e)
              }
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-gray-50 text-gray-700 hover:bg-gray-100 transition-colors"
            title="Add Table"
          >
            <FaTable className="text-lg" />
            <span className="font-medium">Add Table</span>
          </button>
        </div>
      </div>

      {/* Shapes Section */}
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700 uppercase mb-3">Shapes</h3>
        
        <div className="space-y-2">
          <button
            onClick={() => {
              setActiveTool('shape')
              setActiveShape('rectangle')
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTool === 'shape' && activeShape === 'rectangle'
                ? 'text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
            }`}
            style={activeTool === 'shape' && activeShape === 'rectangle' ? { backgroundColor: '#48459E' } : {}}
            title="Draw Rectangle"
          >
            <FaSquare className="text-lg" />
            <span className="font-medium">Rectangle</span>
          </button>

          <button
            onClick={() => {
              setActiveTool('shape')
              setActiveShape('circle')
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTool === 'shape' && activeShape === 'circle'
                ? 'text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
            }`}
            style={activeTool === 'shape' && activeShape === 'circle' ? { backgroundColor: '#48459E' } : {}}
            title="Draw Circle"
          >
            <FaCircle className="text-lg" />
            <span className="font-medium">Circle</span>
          </button>

          <button
            onClick={() => {
              setActiveTool('shape')
              setActiveShape('line')
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTool === 'shape' && activeShape === 'line'
                ? 'text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
            }`}
            style={activeTool === 'shape' && activeShape === 'line' ? { backgroundColor: '#48459E' } : {}}
            title="Draw Line"
          >
            <FaMinus className="text-lg" />
            <span className="font-medium">Line</span>
          </button>
        </div>
      </div>

      {/* Shape Controls */}
      {activeTool === 'shape' && activeShape && (
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 uppercase mb-3">Shape Settings</h3>
          
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 flex-shrink-0">Color:</label>
              <input
                type="color"
                value={shapeColor}
                onChange={(e) => setShapeColor(e.target.value)}
                className="w-full h-10 rounded cursor-pointer border-2 border-gray-300"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 flex-shrink-0">Width:</label>
              <input
                type="range"
                min="1"
                max="10"
                value={shapeLineWidth}
                onChange={(e) => setShapeLineWidth(Number(e.target.value))}
                className="flex-1"
              />
              <span className="text-sm text-gray-600 w-10">{shapeLineWidth}px</span>
            </div>
          </div>
        </div>
      )}


      {/* Tips Section */}
      {/* <div className="p-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-xs text-blue-800 font-medium mb-2">💡 Tips:</p>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>• Paste images: Ctrl+V / Cmd+V</li>
            <li>• Hover shapes/images to edit</li>
            <li>• Drag to move, resize handles to resize</li>
            <li>• Add pages for multi-page docs</li>
          </ul>
        </div>
      </div> */}
    </div>
  )
}

export default Sidebar

