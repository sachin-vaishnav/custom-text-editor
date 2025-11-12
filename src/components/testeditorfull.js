import React, { useMemo, useRef, useEffect, useState } from 'react'
import ReactQuill from 'react-quill'
import Quill from 'quill'
import LinkModal from './LinkModal'

// Create custom size format using style attributor for pixel values
const Parchment = Quill.import('parchment')

// Remove default size format
const SizeClass = Quill.import('formats/size')
Quill.register(SizeClass, false)

// Create style-based size attributor
const SizeStyle = new Parchment.Attributor.Style('size', 'font-size', {
  scope: Parchment.Scope.INLINE,
  whitelist: ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px']
})

// Register the style-based size format
Quill.register({
  'formats/size': SizeStyle
}, true)

const TextEditor = ({ content, setContent, isActive = true, showToolbar = true, pageId, isCurrentPage = false, toolbarContainerId }) => {
  const quillRef = useRef(null)
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const [linkData, setLinkData] = useState({ url: '', text: '' })
  const stateRef = useRef({ setLinkModalOpen, setLinkData })
  
  // Keep ref updated with latest state setters
  useEffect(() => {
    stateRef.current = { setLinkModalOpen, setLinkData }
  }, [])
  
  // Register this editor instance globally when it becomes active
  React.useEffect(() => {
    if (!quillRef.current) return
    
    const quill = quillRef.current.getEditor()
    
    // Register editor when it's the current page and active
    const registerEditor = () => {
      if (isCurrentPage && isActive) {
        window.activeQuillEditor = quill
        window.activeQuillPageId = pageId
        
        // Store current selection
        const range = quill.getSelection(true)
        if (range) {
          window.lastQuillSelection = range
        }
        
        // Focus the editor when it becomes active (but not if a prompt is open or table cell is focused)
        // Only auto-focus if there are no tables on the page to avoid interfering with table editing
        // Use multiple checks with delays to ensure tables are loaded
        const checkAndFocus = (attempt = 0) => {
          // Initialize flag if not exists
          if (typeof window.tableCellBeingEdited === 'undefined') {
            window.tableCellBeingEdited = false
          }
          
          // Check if there are any table items on the page (check multiple times as tables might load later)
          const hasTableItems = document.querySelector('[data-table-item]')
          
          // If tables exist, NEVER auto-focus on page load - let user explicitly click on editor
          if (hasTableItems) {
            // Never auto-focus when tables exist - this prevents focus stealing after refresh
            return
          }
          
          // If this is first attempt and no tables found, wait a bit more for tables to render
          if (attempt === 0) {
            setTimeout(() => checkAndFocus(1), 200)
            return
          }
          
          // Don't focus if a prompt/dialog is likely open or if a table cell is being edited
          const activeElement = document.activeElement
          
          // Check if active element is a table cell
          const isTableCellFocused = activeElement && (
            activeElement.closest('[data-table-item]') ||
            activeElement.closest('table') ||
            (activeElement.contentEditable === 'true' && activeElement.closest('[data-table-item]')) ||
            activeElement.hasAttribute('data-table-item') ||
            (activeElement.tagName === 'DIV' && activeElement.contentEditable === 'true' && activeElement.closest('table'))
          )
          
          // Check if any table cell is currently focused
          const anyTableCellFocused = document.querySelector('[data-table-item] [contenteditable="true"]:focus') ||
                                      document.querySelector('table [contenteditable="true"]:focus')
          
          // Don't auto-focus if:
          // 1. An input is focused
          // 2. A table cell is focused
          // 3. Any table cell is focused
          // 4. Global flag is set
          const shouldFocus = !document.querySelector('input[type="text"]:focus') && 
                             !isTableCellFocused && 
                             !anyTableCellFocused &&
                             !window.tableCellBeingEdited
          
          if (shouldFocus) {
            quill.focus()
          }
        }
        
        // Start checking after a delay
        setTimeout(() => checkAndFocus(0), 100)
      }
    }
    
    // Register immediately
    registerEditor()
    
    // Register on focus/click/selection change
    const handleFocus = (e) => {
      // Check global flag first
      if (window.tableCellBeingEdited) {
        e?.stopPropagation()
        e?.stopImmediatePropagation()
        e?.preventDefault()
        return
      }
      
      // Don't interfere with link prompt or other dialogs
      if (e && e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'PROMPT')) {
        return
      }
      
      // Don't interfere with table cell editing - check more thoroughly
      const target = e?.target || document.activeElement
      const activeElement = document.activeElement
      
      // Multiple checks for table cells
      const isTableRelated = (el) => {
        if (!el) return false
        return el.closest('[data-table-item]') || 
               el.closest('table') ||
               (el.contentEditable === 'true' && el.closest('[data-table-item]')) ||
               el.hasAttribute('data-table-item') ||
               el.tagName === 'TD' ||
               el.tagName === 'TH' ||
               el.tagName === 'TR' ||
               (el.contentEditable === 'true' && el.closest('table'))
      }
      
      if (isTableRelated(target) || isTableRelated(activeElement)) {
        window.tableCellBeingEdited = true
        e?.stopPropagation()
        e?.stopImmediatePropagation()
        e?.preventDefault()
        return
      }
      
      // Also check if any table cell is currently focused
      const anyTableCellFocused = document.querySelector('[data-table-item] [contenteditable="true"]:focus') ||
                                  document.querySelector('table [contenteditable="true"]:focus')
      if (anyTableCellFocused) {
        window.tableCellBeingEdited = true
        e?.stopPropagation()
        e?.stopImmediatePropagation()
        e?.preventDefault()
        return
      }
      
      if (isCurrentPage && isActive) {
        window.activeQuillEditor = quill
        window.activeQuillPageId = pageId
        
        // Store selection on focus
        const range = quill.getSelection(true)
        if (range) {
          window.lastQuillSelection = range
        }
      }
    }
    
    const handleSelectionChange = (range) => {
      // Check global flag first
      if (window.tableCellBeingEdited) {
        return
      }
      
      // Don't interfere when prompt is open
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        return
      }
      
      // Don't interfere with table cell editing
      const activeElement = document.activeElement
      if (activeElement && (
        activeElement.closest('[data-table-item]') ||
        activeElement.closest('table') ||
        (activeElement.contentEditable === 'true' && activeElement.closest('[data-table-item]'))
      )) {
        window.tableCellBeingEdited = true
        return
      }
      
      if (isCurrentPage && isActive) {
        window.activeQuillEditor = quill
        window.activeQuillPageId = pageId
        
        // Store selection globally
        if (range) {
          window.lastQuillSelection = range
        } else {
          const currentRange = quill.getSelection(true)
          if (currentRange) {
            window.lastQuillSelection = currentRange
          }
        }
      }
    }
    
    const handleTextChange = () => {
      if (isCurrentPage && isActive) {
        const range = quill.getSelection(true)
        if (range) {
          window.lastQuillSelection = range
        }
      }
    }
    
    // Use capture phase but check for dialogs and table cells
    const wrappedHandleFocus = (e) => {
      // Initialize flag if not exists
      if (typeof window.tableCellBeingEdited === 'undefined') {
        window.tableCellBeingEdited = false
      }
      
      // Check global flag first
      if (window.tableCellBeingEdited) {
        e?.stopPropagation()
        e?.stopImmediatePropagation()
        e?.preventDefault()
        return false
      }
      
      // Early return for table cells before any processing - check multiple ways
      const target = e?.target || e?.currentTarget || document.activeElement
      
      // Helper function to check if element is table-related
      const isTableElement = (el) => {
        if (!el) return false
        return el.closest('[data-table-item]') || 
               el.closest('table') ||
               el.hasAttribute('data-table-item') ||
               el.tagName === 'TD' ||
               el.tagName === 'TH' ||
               el.tagName === 'TR' ||
               (el.contentEditable === 'true' && (el.closest('[data-table-item]') || el.closest('table')))
      }
      
      // Check if target or any parent is a table cell
      if (target && isTableElement(target)) {
        window.tableCellBeingEdited = true
        e?.stopPropagation()
        e?.stopImmediatePropagation()
        e?.preventDefault()
        return false
      }
      
      // Check if activeElement is a table cell
      const activeEl = document.activeElement
      if (activeEl && isTableElement(activeEl)) {
        window.tableCellBeingEdited = true
        e?.stopPropagation()
        e?.stopImmediatePropagation()
        e?.preventDefault()
        return false
      }
      
      // Also check if any table cell is currently focused
      const anyTableCellFocused = document.querySelector('[data-table-item] [contenteditable="true"]:focus') ||
                                  document.querySelector('table [contenteditable="true"]:focus')
      if (anyTableCellFocused) {
        window.tableCellBeingEdited = true
        e?.stopPropagation()
        e?.stopImmediatePropagation()
        e?.preventDefault()
        return false
      }
      
      handleFocus(e)
    }
    
    quill.root.addEventListener('focus', wrappedHandleFocus, true)
    quill.root.addEventListener('click', wrappedHandleFocus, true)
    quill.root.addEventListener('mousedown', wrappedHandleFocus, true)
    quill.on('selection-change', handleSelectionChange)
    quill.on('text-change', handleTextChange)
    
    return () => {
      quill.root.removeEventListener('focus', wrappedHandleFocus, true)
      quill.root.removeEventListener('click', wrappedHandleFocus, true)
      quill.root.removeEventListener('mousedown', wrappedHandleFocus, true)
      quill.off('selection-change', handleSelectionChange)
      quill.off('text-change', handleTextChange)
    }
  }, [isCurrentPage, isActive, pageId])

  // Helper function to update size dropdown options (defined early so it can be used in handlers)
  const updateSizeDropdownOptionsRef = useRef(null)
  updateSizeDropdownOptionsRef.current = (sizeSelect) => {
    if (!sizeSelect || !sizeSelect.parentNode) return
    
    const sizes = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px']
    const currentValue = sizeSelect.value
    
    // Check if update is needed
    const options = Array.from(sizeSelect.options)
    const needsUpdate = options.length === 0 || options.some(opt => 
      (opt.textContent === 'Normal' && opt.value !== '' && opt.value !== 'false') ||
      (opt.value && !sizes.includes(opt.value) && opt.textContent !== opt.value)
    )
    
    if (!needsUpdate && options.length === sizes.length) {
      // Already correct, just verify
      let allCorrect = true
      for (let i = 0; i < options.length; i++) {
        if (options[i].value !== sizes[i] || options[i].textContent !== sizes[i]) {
          allCorrect = false
          break
        }
      }
      if (allCorrect) return
    }
    
    // Remove all existing options
    while (sizeSelect.options.length > 0) {
      sizeSelect.remove(0)
    }
    
    // Add size options with proper display text
    sizes.forEach(size => {
      const option = document.createElement('option')
      option.value = size
      option.textContent = size
      option.setAttribute('data-value', size)
      sizeSelect.appendChild(option)
    })
    
    // Restore selected value
    if (currentValue && sizes.includes(currentValue)) {
      sizeSelect.value = currentValue
    }
  }

  const modules = useMemo(() => {
    // Font size mapping
    const sizeOrder = [false, 'small', false, 'large', 'huge']
    const sizeMap = {
      false: 0, // normal
      'small': 1,
      'large': 2,
      'huge': 3
    }

    return {
      toolbar: showToolbar ? {
        container: [
          ['bold', 'italic', 'underline', 'strike'],
          [{ 'color': [] }, { 'background': [] }],
          [{ 'list': 'ordered'}, { 'list': 'bullet' }],
          [{ 'indent': '-1'}, { 'indent': '+1' }],
          [{ 'align': [] }],
          ['blockquote', 'code-block'],
          ['link'],
          ['clean']
        ],
        handlers: {
          size: function(value) {
            // Custom size handler to ensure proper formatting
            const quill = this.quill || quillRef.current?.getEditor()
            if (!quill) return
            
            const range = quill.getSelection(true)
            if (!range) return
            
            if (value) {
              quill.format('size', value, 'user')
            } else {
              quill.format('size', false, 'user')
            }
            
            // Update dropdown display after formatting
            setTimeout(() => {
              const toolbar = quill.getModule('toolbar')
              if (toolbar && toolbar.container) {
                const sizeSelect = toolbar.container.querySelector('select.ql-size')
                if (sizeSelect && updateSizeDropdownOptionsRef.current) {
                  updateSizeDropdownOptionsRef.current(sizeSelect)
                }
              }
            }, 10)
          },
          link: function(value) {
            const quill = this.quill || quillRef.current?.getEditor()
            if (!quill) return
            
            const range = quill.getSelection(true)
            const { setLinkData, setLinkModalOpen } = stateRef.current
            
            if (range && range.length > 0) {
              const format = quill.getFormat(range)
              if (format.link) {
                // Editing existing link
                const text = quill.getText(range.index, range.length)
                setLinkData({ url: format.link, text })
                setLinkModalOpen(true)
              } else {
                // Adding link to selected text
                const text = quill.getText(range.index, range.length)
                setLinkData({ url: '', text })
                setLinkModalOpen(true)
              }
            } else {
              // No selection - add link at cursor
              setLinkData({ url: '', text: '' })
              setLinkModalOpen(true)
            }
          },
          'font-size-increase': function() {
            const quill = this.quill || quillRef.current?.getEditor()
            if (!quill) return
            
            const range = quill.getSelection(true)
            if (!range) return
            
            const format = quill.getFormat(range)
            const currentSize = format.size || false
            
            const sizes = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px']
            const currentIndex = currentSize ? sizes.indexOf(currentSize) : 2 // default to 12px index
            
            if (currentIndex < sizes.length - 1) {
              quill.format('size', sizes[currentIndex + 1], 'user')
            }
          },
          'font-size-decrease': function() {
            const quill = this.quill || quillRef.current?.getEditor()
            if (!quill) return
            
            const range = quill.getSelection(true)
            if (!range) return
            
            const format = quill.getFormat(range)
            const currentSize = format.size || false
            
            const sizes = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px']
            const currentIndex = currentSize ? sizes.indexOf(currentSize) : 2 // default to 12px index
            
            if (currentIndex > 0) {
              quill.format('size', sizes[currentIndex - 1], 'user')
            } else {
              quill.format('size', false, 'user') // Remove size formatting
            }
          }
        }
      } : false,
    }
  }, [showToolbar])

  const formats = [
    'size',
    'bold', 'italic', 'underline', 'strike',
    'color', 'background',
    'list', 'bullet', 'indent',
    'align',
    'blockquote', 'code-block',
    'link'
  ]

  // Handle link modal save
  const handleLinkSave = (url, text) => {
    const quill = quillRef.current?.getEditor()
    if (!quill) return

    const range = quill.getSelection(true)
    
    if (url === null) {
      // Remove link
      if (range) {
        quill.format('link', false, 'user')
      }
      return
    }

    if (range && range.length > 0) {
      // Apply link to selected text
      quill.format('link', url, 'user')
      
      // If text is provided and different, update the text
      if (text && text !== quill.getText(range.index, range.length)) {
        quill.deleteText(range.index, range.length, 'user')
        quill.insertText(range.index, text, 'user')
        quill.setSelection(range.index, text.length, 'user')
        quill.format('link', url, 'user')
      }
    } else {
      // No selection - insert link at cursor
      const length = quill.getLength()
      const cursorPos = Math.max(0, length - 1)
      const insertText = text || url
      quill.insertText(cursorPos, insertText, 'user')
      quill.setSelection(cursorPos, insertText.length, 'user')
      quill.format('link', url, 'user')
    }
  }

  // Add custom font size dropdown and +/- buttons
  useEffect(() => {
    if (!quillRef.current || !showToolbar) return

    const quill = quillRef.current.getEditor()
    if (!quill) return

    const toolbarModule = quill.getModule('toolbar')
    if (!toolbarModule || !toolbarModule.container) return

    // Check if custom controls already exist
    if (toolbarModule.container.querySelector('.ql-font-size-increase')) {
      return
    }

    const sizes = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px']

    // Find and remove Quill's original size dropdown completely
    const originalSelect = toolbarModule.container.querySelector('select.ql-size')
    const originalSizeFormat = toolbarModule.container.querySelector('.ql-size')
    
    // Remove Quill's original size dropdown if it exists
    if (originalSelect && originalSelect.parentNode) {
      originalSelect.parentNode.removeChild(originalSelect)
    }
    if (originalSizeFormat && originalSizeFormat !== originalSelect && originalSizeFormat.parentNode) {
      originalSizeFormat.parentNode.removeChild(originalSizeFormat)
    }

    // Find where to insert our custom controls (before bold)
    const boldButton = toolbarModule.container.querySelector('.ql-bold')
    let insertAfter = boldButton ? boldButton.parentNode : toolbarModule.container.firstChild

    // Build our custom select
    const customSelect = document.createElement('select')
    customSelect.className = 'ql-size custom-font-size'
    customSelect.setAttribute('title', 'Font size')
    customSelect.style.cssText = 'width: auto; min-width: 80px;'

    // First option for Normal (no size)
    const normalOption = document.createElement('option')
    normalOption.value = ''
    normalOption.textContent = 'Normal'
    customSelect.appendChild(normalOption)

    sizes.forEach(sz => {
      const opt = document.createElement('option')
      opt.value = sz
      opt.textContent = sz
      customSelect.appendChild(opt)
    })

    // Handle change: apply size format (empty = remove)
    const handleCustomSelectChange = (e) => {
      const val = e.target.value
      const range = quill.getSelection(true)
      if (!range) return
      if (val) {
        quill.format('size', val, 'user')
      } else {
        quill.format('size', false, 'user')
      }
    }
    customSelect.addEventListener('change', handleCustomSelectChange)

    // Update select value based on current format
    const updateSelectValue = () => {
      const range = quill.getSelection(true)
      if (range) {
        const format = quill.getFormat(range)
        const currentSize = format.size || ''
        customSelect.value = currentSize || ''
      }
    }

    // Listen to selection changes to update the select
    quill.on('selection-change', updateSelectValue)

    // Create a container for the custom size controls
    const sizeFormatContainer = document.createElement('span')
    sizeFormatContainer.className = 'ql-formats'
    sizeFormatContainer.appendChild(customSelect)

    // Insert the custom select into the toolbar
    if (insertAfter && insertAfter.nextSibling) {
      insertAfter.parentNode.insertBefore(sizeFormatContainer, insertAfter.nextSibling)
    } else if (insertAfter) {
      insertAfter.parentNode.appendChild(sizeFormatContainer)
    } else {
      toolbarModule.container.appendChild(sizeFormatContainer)
    }

    // Create the + / - buttons
    const createButton = (className, innerSVG, title, onClick) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = className
      btn.title = title
      btn.innerHTML = innerSVG
      btn.style.cssText = 'width:24px;height:24px;padding:0;border:none;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;'
      btn.addEventListener('click', onClick)
      return btn
    }

    const decreaseBtn = createButton(
      'ql-font-size-decrease',
      '<svg viewBox="0 0 18 18"><line class="ql-stroke" x1="3" x2="15" y1="9" y2="9"></line></svg>',
      'Decrease Font Size',
      () => {
        const range = quill.getSelection(true)
        if (!range) return
        const format = quill.getFormat(range)
        const currentSize = format.size || ''
        const currentIndex = currentSize ? sizes.indexOf(currentSize) : 2 // default fallback to 12px index
        if (currentIndex > 0) {
          quill.format('size', sizes[currentIndex - 1], 'user')
        } else {
          quill.format('size', false, 'user')
        }
        updateSelectValue()
      }
    )

    const increaseBtn = createButton(
      'ql-font-size-increase',
      '<svg viewBox="0 0 18 18"><line class="ql-stroke" x1="9" x2="9" y1="3" y2="15"></line><line class="ql-stroke" x1="3" x2="15" y1="9" y2="9"></line></svg>',
      'Increase Font Size',
      () => {
        const range = quill.getSelection(true)
        if (!range) return
        const format = quill.getFormat(range)
        const currentSize = format.size || ''
        const currentIndex = currentSize ? sizes.indexOf(currentSize) : 2
        if (currentIndex < sizes.length - 1) {
          quill.format('size', sizes[currentIndex + 1], 'user')
        }
        updateSelectValue()
      }
    )

    // Add buttons to the same container as the select
    sizeFormatContainer.style.display = 'inline-flex'
    sizeFormatContainer.style.alignItems = 'center'
    sizeFormatContainer.style.gap = '4px'
    sizeFormatContainer.insertBefore(decreaseBtn, customSelect)
    sizeFormatContainer.insertBefore(increaseBtn, customSelect)

    // Add hover styles (only if not already added)
    let style = document.getElementById('quill-font-size-buttons-style')
    if (!style) {
      style = document.createElement('style')
      style.id = 'quill-font-size-buttons-style'
      style.textContent = `
        .ql-font-size-increase:hover,
        .ql-font-size-decrease:hover {
          background-color: #f0f0f0 !important;
          border-radius: 3px;
        }
        .ql-font-size-increase svg,
        .ql-font-size-decrease svg {
          stroke: currentColor;
          stroke-width: 2;
          width: 14px;
          height: 14px;
        }
      `
      document.head.appendChild(style)
    }

    // Cleanup function
    return () => {
      quill.off('selection-change', updateSelectValue)
      if (sizeFormatContainer.parentNode) {
        sizeFormatContainer.parentNode.removeChild(sizeFormatContainer)
      }
    }
  }, [showToolbar, isCurrentPage, pageId, isActive])

  // Move toolbar to page header if toolbarContainerId is provided
  useEffect(() => {
    if (!quillRef.current || !showToolbar || !toolbarContainerId || !isCurrentPage) return
    
    const moveToolbar = () => {
      const quill = quillRef.current?.getEditor()
      if (!quill) return
      
      const toolbarModule = quill.getModule('toolbar')
      if (!toolbarModule || !toolbarModule.container) return
      
      const toolbarContainer = document.getElementById(toolbarContainerId)
      if (!toolbarContainer) return
      
      // Move toolbar to the container
      const toolbar = toolbarModule.container
      if (toolbar && toolbar.parentNode !== toolbarContainer) {
        toolbarContainer.appendChild(toolbar)
      }
    }
    
    // Try multiple times to ensure toolbar is rendered
    const timeout1 = setTimeout(moveToolbar, 50)
    const timeout2 = setTimeout(moveToolbar, 200)
    const timeout3 = setTimeout(moveToolbar, 500)
    
    return () => {
      clearTimeout(timeout1)
      clearTimeout(timeout2)
      clearTimeout(timeout3)
    }
  }, [showToolbar, toolbarContainerId, isCurrentPage, pageId, isActive])

  // Force re-mount when isActive changes to ensure proper state
  const editorKey = `quill-${pageId}-${isActive}-${isCurrentPage}`
  
  return (
    <>
      <div className={`bg-white rounded-lg shadow-lg overflow-hidden ${!isActive ? 'opacity-60' : ''}`}>
        <ReactQuill
          key={editorKey}
          ref={quillRef}
          theme="snow"
          value={content}
          onChange={setContent}
          modules={modules}
          formats={formats}
          placeholder={isActive ? "Start writing your document..." : ""}
          className="min-h-[29.7cm]"
          readOnly={!isActive}
          onFocus={() => {
            // Ensure editor is registered when focused
            if (isCurrentPage && isActive && quillRef.current) {
              const quill = quillRef.current.getEditor()
              window.activeQuillEditor = quill
              window.activeQuillPageId = pageId
            }
          }}
          onClick={(e) => {
            // When user clicks on editor (not on table), focus it
            const target = e.target
            if (target && !target.closest('[data-table-item]') && !target.closest('table')) {
              const quill = quillRef.current?.getEditor()
              if (quill && isCurrentPage && isActive) {
                // Small delay to ensure click is processed
                setTimeout(() => {
                  if (!document.activeElement?.closest('[data-table-item]')) {
                    quill.focus()
                  }
                }, 10)
              }
            }
          }}
        />
      </div>
      
      <LinkModal
        isOpen={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        onSave={handleLinkSave}
        initialUrl={linkData.url}
        linkText={linkData.text}
      />
    </>
  )
}

export default TextEditor

