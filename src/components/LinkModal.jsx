import React, { useState, useEffect, useRef } from 'react'
import { FaTimes, FaLink } from 'react-icons/fa'

const LinkModal = ({ isOpen, onClose, onSave, initialUrl = '', linkText = '' }) => {
  const [url, setUrl] = useState(initialUrl)
  const [text, setText] = useState(linkText)
  const urlInputRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      setUrl(initialUrl)
      setText(linkText)
      // Focus the URL input when modal opens
      setTimeout(() => {
        urlInputRef.current?.focus()
      }, 100)
    }
  }, [isOpen, initialUrl, linkText])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (url.trim()) {
      onSave(url.trim(), text.trim() || url.trim())
      onClose()
    }
  }

  const handleRemove = () => {
    onSave(null, null) // Remove link
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div 
        className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <FaLink />
            {initialUrl ? 'Edit Link' : 'Add Link'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            title="Close"
          >
            <FaTimes size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              URL
            </label>
            <input
              ref={urlInputRef}
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Link Text (optional)
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Display text"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            {initialUrl && (
              <button
                type="button"
                onClick={handleRemove}
                className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
              >
                Remove Link
              </button>
            )}
            <div className="flex gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors font-medium"
              >
                {initialUrl ? 'Update' : 'Add'} Link
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default LinkModal

