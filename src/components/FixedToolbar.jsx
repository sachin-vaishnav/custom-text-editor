import React, { useRef, useEffect, useState } from 'react'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'

const FixedToolbar = () => {
  const [dummyContent, setDummyContent] = useState('')
  const quillRef = useRef(null)
  const lastSelectionRef = useRef(null)

  useEffect(() => {
    if (!quillRef.current) return

    const quill = quillRef.current.getEditor()
    
    // Hide the editor container, only show toolbar
    // Use setTimeout to ensure DOM is ready
    setTimeout(() => {
      const wrapper = document.getElementById('fixed-toolbar-wrapper')
      if (wrapper) {
        const container = wrapper.querySelector('.ql-container')
        if (container) {
          container.style.display = 'none'
        }
        
        // Add click handlers to toolbar buttons to maintain editor focus
        const toolbar = wrapper.querySelector('.ql-toolbar')
        if (toolbar) {
          // Store selection before any click happens - use capture phase
          // This runs BEFORE the button's default behavior
          toolbar.addEventListener('mousedown', (e) => {
            if (window.activeQuillEditor && e.target.closest('button')) {
              // Store current selection BEFORE any focus changes
              const range = window.activeQuillEditor.getSelection(true)
              if (range) {
                // Store even if length is 0 (cursor position)
                lastSelectionRef.current = { index: range.index, length: range.length }
                window.lastQuillSelection = { index: range.index, length: range.length }
                console.log('Stored selection on mousedown:', lastSelectionRef.current)
              } else {
                // Try to get from window selection as fallback
                const winRange = window.lastQuillSelection
                if (winRange) {
                  lastSelectionRef.current = { index: winRange.index, length: winRange.length }
                  console.log('Using window selection:', lastSelectionRef.current)
                }
              }
            }
          }, true) // Use capture phase to run before button's handler
          
          // Also store on mouseenter to catch selection before click
          toolbar.addEventListener('mouseenter', (e) => {
            if (window.activeQuillEditor && e.target.closest('button')) {
              const range = window.activeQuillEditor.getSelection(true)
              if (range && range.length > 0) {
                lastSelectionRef.current = { index: range.index, length: range.length }
                window.lastQuillSelection = { index: range.index, length: range.length }
                console.log('Stored selection on mouseenter:', lastSelectionRef.current)
              }
            }
          }, true)
        }
      }
    }, 100)

    // Override toolbar handlers to use active editor
    const toolbar = quill.getModule('toolbar')
    
    // Override all handlers to use active editor
    Object.keys(toolbar.handlers).forEach(key => {
      const originalHandler = toolbar.handlers[key]
      
      toolbar.handlers[key] = function(value) {
        // Prevent default behavior
        const activeEditor = window.activeQuillEditor
        if (!activeEditor) {
          console.warn('No active editor found')
          // Don't call original handler if no active editor
          return
        }
        
        // Get selection - prioritize stored selection from mousedown
        let range = lastSelectionRef.current || window.lastQuillSelection
        
        // If no stored selection, try to get current selection
        if (!range) {
          range = activeEditor.getSelection(true)
        }
        if (!range) {
          range = activeEditor.getSelection()
        }
        
        // Fallback: get cursor at end
        if (!range) {
          const length = activeEditor.getLength()
          range = { index: Math.max(0, length - 1), length: 0 }
        }
        
        // Store selection with explicit copy
        const savedRange = { index: range.index, length: range.length }
        lastSelectionRef.current = savedRange
        window.lastQuillSelection = savedRange
        
        console.log('Applying format to range:', savedRange, 'key:', key, 'value:', value)
        
        // Ensure editor has focus
        activeEditor.focus()
        
        // Set selection immediately
        activeEditor.setSelection(savedRange.index, savedRange.length, 'user')
        
        // Apply formatting synchronously
        if (key === 'link') {
          if (!savedRange || savedRange.length === 0) {
            const url = prompt('Enter URL:')
            if (url) {
              activeEditor.format('link', url, 'user')
            }
          } else {
            const format = activeEditor.getFormat(savedRange)
            if (format.link) {
              activeEditor.format('link', false, 'user')
            } else {
              const url = prompt('Enter URL:')
              if (url) {
                activeEditor.format('link', url, 'user')
              }
            }
          }
        }
        // For boolean formats (bold, italic, underline, strike)
        else if (key === 'bold' || key === 'italic' || key === 'underline' || key === 'strike') {
          const currentFormat = activeEditor.getFormat(savedRange)
          const isActive = currentFormat[key] === true
          const newValue = !isActive
          console.log(`Formatting ${key}:`, savedRange, 'isActive:', isActive, 'newValue:', newValue)
          activeEditor.format(key, newValue, 'user')
          console.log('Format applied')
        } 
        // For formats with specific values
        else if (value !== undefined && value !== null && value !== false && value !== '') {
          activeEditor.format(key, value, 'user')
        }
        // For formats that can be removed
        else if (value === false || value === null) {
          activeEditor.format(key, false, 'user')
        }
        // Default: toggle or apply
        else {
          const currentFormat = activeEditor.getFormat(savedRange)
          const isActive = currentFormat[key]
          activeEditor.format(key, !isActive, 'user')
        }
        
        // Restore selection after formatting
        setTimeout(() => {
          activeEditor.setSelection(savedRange.index, savedRange.length, 'user')
          updateToolbarState(activeEditor, toolbar)
        }, 10)
      }
    })

    // Update toolbar state based on active editor
    const updateToolbarState = (editor, toolbar) => {
      if (!editor) return
      const range = editor.getSelection(true)
      if (!range) return

      const formats = editor.getFormat(range)
      
      // Update button states
      Object.keys(formats).forEach(format => {
        // Find button in the fixed toolbar
        const wrapper = document.getElementById('fixed-toolbar-wrapper')
        if (wrapper) {
          const toolbarElement = wrapper.querySelector('.ql-toolbar')
          if (toolbarElement) {
            const button = toolbarElement.querySelector(`.ql-${format}`)
            if (button) {
              if (formats[format]) {
                button.classList.add('ql-active')
              } else {
                button.classList.remove('ql-active')
              }
            }
          }
        }
      })
    }

    // Listen for selection changes
    let selectionChangeHandler = null
    
    const attachSelectionListener = () => {
      if (window.activeQuillEditor && !selectionChangeHandler) {
        selectionChangeHandler = (range) => {
          if (range) {
            lastSelectionRef.current = range
          }
          updateToolbarState(window.activeQuillEditor, toolbar)
        }
        window.activeQuillEditor.on('selection-change', selectionChangeHandler)
        window.activeQuillEditor.on('text-change', selectionChangeHandler)
      }
    }

    // Attach listener immediately
    attachSelectionListener()

    // Check for active editor changes periodically
    const interval = setInterval(() => {
      attachSelectionListener()
    }, 200)

    return () => {
      clearInterval(interval)
      if (window.activeQuillEditor && selectionChangeHandler) {
        window.activeQuillEditor.off('selection-change', selectionChangeHandler)
        window.activeQuillEditor.off('text-change', selectionChangeHandler)
      }
    }
  }, [])

  const modules = {
    toolbar: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'font': ['Outfit', 'Arial', 'Times New Roman', 'Courier New', 'Georgia', 'Verdana', 'Comic Sans MS', 'Impact', 'Trebuchet MS'] }],
      [{ 'size': ['small', false, 'large', 'huge'] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'script': 'sub'}, { 'script': 'super' }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'indent': '-1'}, { 'indent': '+1' }],
      [{ 'align': [] }],
      ['blockquote', 'code-block'],
      ['link'],
      ['clean']
    ]
  }

  return (
    <div className="py-3" id="fixed-toolbar-wrapper">
      <ReactQuill
        ref={quillRef}
        value={dummyContent}
        onChange={() => {}} // No-op, toolbar only
        modules={modules}
        theme="snow"
        readOnly={false}
      />
    </div>
  )
}

export default FixedToolbar

