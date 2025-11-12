import React, { useRef } from 'react'
import { 
  FaImage, 
  FaSquare, 
  FaCircle, 
  FaMinus, 
  FaFont,
  FaFileAlt,
  FaSearchPlus,
  FaSearchMinus
} from 'react-icons/fa'

const Toolbar = ({ activeTool, setActiveTool, activeShape, setActiveShape, onImageUpload, shapeZoom, setShapeZoom }) => {
  const fileInputRef = useRef(null)

  const handleImageClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="bg-white border-b shadow-sm sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center gap-4">
          {/* Text Editor Tool */}
          <button
            onClick={() => setActiveTool('text')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              activeTool === 'text'
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
            title="Text Editor"
          >
            <FaFont />
            <span>Text</span>
          </button>

          {/* Image Tool */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onImageUpload}
              className="hidden"
            />
            <button
              onClick={handleImageClick}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
              title="Upload Image"
            >
              <FaImage />
              <span>Image</span>
            </button>
          </div>

          <div className="w-px h-8 bg-gray-300"></div>

          {/* Shape Tools */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600 font-medium">Shapes:</span>
            
            <button
              onClick={() => {
                setActiveTool('shape')
                setActiveShape('rectangle')
              }}
              className={`p-2 rounded-lg transition-colors ${
                activeTool === 'shape' && activeShape === 'rectangle'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              title="Draw Rectangle"
            >
              <FaSquare />
            </button>

            <button
              onClick={() => {
                setActiveTool('shape')
                setActiveShape('circle')
              }}
              className={`p-2 rounded-lg transition-colors ${
                activeTool === 'shape' && activeShape === 'circle'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              title="Draw Circle"
            >
              <FaCircle />
            </button>

            <button
              onClick={() => {
                setActiveTool('shape')
                setActiveShape('line')
              }}
              className={`p-2 rounded-lg transition-colors ${
                activeTool === 'shape' && activeShape === 'line'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              title="Draw Line"
            >
              <FaMinus />
            </button>
          </div>

          {/* Zoom Controls for Shapes */}
          {activeTool === 'shape' && (
            <div className="flex items-center gap-2 ml-4 px-3 py-1 bg-gray-100 rounded-lg">
              <button
                onClick={() => setShapeZoom(Math.max(0.5, shapeZoom - 0.1))}
                className="p-1 hover:bg-gray-200 rounded transition-colors"
                title="Zoom Out"
              >
                <FaSearchMinus />
              </button>
              <span className="text-sm text-gray-700 font-medium min-w-[60px] text-center">
                {Math.round(shapeZoom * 100)}%
              </span>
              <button
                onClick={() => setShapeZoom(Math.min(2, shapeZoom + 0.1))}
                className="p-1 hover:bg-gray-200 rounded transition-colors"
                title="Zoom In"
              >
                <FaSearchPlus />
              </button>
            </div>
          )}

          <div className="ml-auto text-sm text-gray-500">
            <span className="flex items-center gap-2">
              <FaFileAlt />
              {activeTool === 'text' ? 'Text Editor Mode' : 'Shape Drawing Mode'}
            </span>
          </div>
        </div>

        {activeTool === 'text' && (
          <div className="mt-2 text-sm text-gray-600 bg-blue-50 px-3 py-2 rounded">
            💡 Tip: Paste images with Ctrl+V / Cmd+V. Hover over images/shapes to rotate, resize, or delete them.
          </div>
        )}
      </div>
    </div>
  )
}

export default Toolbar

