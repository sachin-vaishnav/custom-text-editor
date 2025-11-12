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

  // keep ref updated
  useEffect(() => {
    stateRef.current = { setLinkModalOpen, setLinkData }
  }, [setLinkModalOpen, setLinkData])

  // Initialize global guards if missing
  useEffect(() => {
    if (typeof window.preventQuillAutoFocus === 'undefined') window.preventQuillAutoFocus = false
    if (typeof window.tableCellBeingEdited === 'undefined') window.tableCellBeingEdited = false
  }, [])

  // Register editor: do NOT auto-focus if any global guard is set
  useEffect(() => {
    if (!quillRef.current) return
    const quill = quillRef.current.getEditor()

    const handleSelectionChange = (range, oldRange, source) => {
      // Don't touch selection when table cell is being edited or auto-focus prevented
      if (window.tableCellBeingEdited || window.preventQuillAutoFocus) return

      // store selection for potential programmatic restores (but do not focus)
      if (range) {
        window.lastQuillSelection = range
      }
    }

    const handleTextChange = () => {
      if (window.tableCellBeingEdited || window.preventQuillAutoFocus) return
      // store last selection if available
      try {
        const r = quill.getSelection(true)
        if (r) window.lastQuillSelection = r
      } catch (e) {}
    }

    // set references when this editor becomes active, but avoid forcing focus
    const registerEditor = () => {
      if (isCurrentPage && isActive) {
        window.activeQuillEditor = quill
        window.activeQuillPageId = pageId
        // store selection if present
        try {
          const range = quill.getSelection(true)
          if (range) window.lastQuillSelection = range
        } catch (e) {}
      }
    }

    registerEditor()
    quill.on('selection-change', handleSelectionChange)
    quill.on('text-change', handleTextChange)

    return () => {
      quill.off('selection-change', handleSelectionChange)
      quill.off('text-change', handleTextChange)
    }
  }, [isCurrentPage, isActive, pageId])

  // Size dropdown helper (kept similar to your implementation)
  const updateSizeDropdownOptionsRef = useRef(null)
  updateSizeDropdownOptionsRef.current = (sizeSelect) => {
    if (!sizeSelect || !sizeSelect.parentNode) return
    const sizes = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px']
    const currentValue = sizeSelect.value
    // clear and repopulate
    while (sizeSelect.options.length > 0) sizeSelect.remove(0)
    const normalOption = document.createElement('option')
    normalOption.value = ''
    normalOption.textContent = 'Normal'
    sizeSelect.appendChild(normalOption)
    sizes.forEach(sz => {
      const option = document.createElement('option')
      option.value = sz
      option.textContent = sz
      option.setAttribute('data-value', sz)
      sizeSelect.appendChild(option)
    })
    if (currentValue && sizes.includes(currentValue)) sizeSelect.value = currentValue
  }

  const modules = useMemo(() => {
    const sizes = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px']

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
            const quill = this.quill || quillRef.current?.getEditor()
            if (!quill) return
            const range = quill.getSelection(true)
            if (!range) return
            if (value) quill.format('size', value, 'user')
            else quill.format('size', false, 'user')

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
          link: function() {
            const quill = this.quill || quillRef.current?.getEditor()
            if (!quill) return
            const range = quill.getSelection(true)
            const { setLinkData, setLinkModalOpen } = stateRef.current
            if (range && range.length > 0) {
              const format = quill.getFormat(range)
              if (format.link) {
                const text = quill.getText(range.index, range.length)
                setLinkData({ url: format.link, text })
                setLinkModalOpen(true)
              } else {
                const text = quill.getText(range.index, range.length)
                setLinkData({ url: '', text })
                setLinkModalOpen(true)
              }
            } else {
              setLinkData({ url: '', text: '' })
              setLinkModalOpen(true)
            }
          }
        }
      } : false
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

  // Add custom font size and +/- controls in toolbar (safe – not focusing)
  useEffect(() => {
    if (!quillRef.current || !showToolbar) return
    const quill = quillRef.current.getEditor()
    if (!quill) return
    const toolbarModule = quill.getModule('toolbar')
    if (!toolbarModule || !toolbarModule.container) return
    if (toolbarModule.container.querySelector('.ql-font-size-increase')) return

    const sizes = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px']

    // remove original ql-size select if present
    const originalSelect = toolbarModule.container.querySelector('select.ql-size')
    if (originalSelect && originalSelect.parentNode) originalSelect.parentNode.removeChild(originalSelect)

    const customSelect = document.createElement('select')
    customSelect.className = 'ql-size custom-font-size'
    customSelect.setAttribute('title', 'Font size')
    customSelect.style.cssText = 'width:auto;min-width:80px;'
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
    customSelect.addEventListener('change', (e) => {
      const val = e.target.value
      const range = quill.getSelection(true)
      if (!range) return
      if (val) quill.format('size', val, 'user')
      else quill.format('size', false, 'user')
    })

    const sizeFormatContainer = document.createElement('span')
    sizeFormatContainer.className = 'ql-formats'
    sizeFormatContainer.appendChild(customSelect)

    const boldButton = toolbarModule.container.querySelector('.ql-bold')
    const insertPoint = boldButton ? (boldButton.parentNode.nextSibling || boldButton.parentNode) : toolbarModule.container
    if (insertPoint && insertPoint.parentNode) insertPoint.parentNode.insertBefore(sizeFormatContainer, insertPoint)

    // buttons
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

    const decreaseBtn = createButton('ql-font-size-decrease', '<svg viewBox="0 0 18 18"><line class="ql-stroke" x1="3" x2="15" y1="9" y2="9"></line></svg>', 'Decrease Font Size', () => {
      const range = quill.getSelection(true)
      if (!range) return
      const format = quill.getFormat(range)
      const currentSize = format.size || ''
      const idx = currentSize ? sizes.indexOf(currentSize) : 2
      if (idx > 0) quill.format('size', sizes[idx - 1], 'user')
      else quill.format('size', false, 'user')
    })

    const increaseBtn = createButton('ql-font-size-increase', '<svg viewBox="0 0 18 18"><line class="ql-stroke" x1="9" x2="9" y1="3" y2="15"></line><line class="ql-stroke" x1="3" x2="15" y1="9" y2="9"></line></svg>', 'Increase Font Size', () => {
      const range = quill.getSelection(true)
      if (!range) return
      const format = quill.getFormat(range)
      const currentSize = format.size || ''
      const idx = currentSize ? sizes.indexOf(currentSize) : 2
      if (idx < sizes.length - 1) quill.format('size', sizes[idx + 1], 'user')
    })

    sizeFormatContainer.insertBefore(decreaseBtn, customSelect)
    sizeFormatContainer.insertBefore(increaseBtn, customSelect)

    return () => {
      // remove our controls
      try {
        decreaseBtn.remove()
        increaseBtn.remove()
        if (sizeFormatContainer.parentNode) sizeFormatContainer.parentNode.removeChild(sizeFormatContainer)
      } catch (e) {}
    }
  }, [showToolbar])

  // Move toolbar to page header if requested
  useEffect(() => {
    if (!quillRef.current || !showToolbar || !toolbarContainerId || !isCurrentPage) return
    const moveToolbar = () => {
      const quill = quillRef.current?.getEditor()
      if (!quill) return
      const toolbarModule = quill.getModule('toolbar')
      if (!toolbarModule || !toolbarModule.container) return
      const toolbarContainer = document.getElementById(toolbarContainerId)
      if (!toolbarContainer) return
      const toolbar = toolbarModule.container
      if (toolbar && toolbar.parentNode !== toolbarContainer) {
        toolbarContainer.appendChild(toolbar)
      }
    }
    const t1 = setTimeout(moveToolbar, 50)
    const t2 = setTimeout(moveToolbar, 250)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [showToolbar, toolbarContainerId, isCurrentPage])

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
            // only register active editor; don't force focus if tables are being edited
            if (isCurrentPage && isActive && quillRef.current) {
              const quill = quillRef.current.getEditor()
              window.activeQuillEditor = quill
              window.activeQuillPageId = pageId
            }
          }}
          onClick={(e) => {
            // When clicking inside editor and no table cell is being edited, focus the editor
            if (window.tableCellBeingEdited || window.preventQuillAutoFocus) return
            const target = e.target
            if (target && !target.closest('[data-table-item]') && !target.closest('table')) {
              const quill = quillRef.current?.getEditor()
              if (quill && isCurrentPage && isActive) {
                // small delay to let browser set activeElement if needed
                setTimeout(() => {
                  if (!document.activeElement?.closest('[data-table-item]')) {
                    try { quill.focus() } catch (e) {}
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
        onSave={(url, text) => {
          const quill = quillRef.current?.getEditor()
          if (!quill) return
          const range = quill.getSelection(true)
          if (url === null) {
            if (range) quill.format('link', false, 'user')
            return
          }
          if (range && range.length > 0) {
            quill.format('link', url, 'user')
            if (text && text !== quill.getText(range.index, range.length)) {
              quill.deleteText(range.index, range.length, 'user')
              quill.insertText(range.index, text, 'user')
              quill.setSelection(range.index, text.length, 'user')
              quill.format('link', url, 'user')
            }
          } else {
            const cursorPos = Math.max(0, (quill.getLength ? quill.getLength() : 1) - 1)
            const insertText = text || url
            quill.insertText(cursorPos, insertText, 'user')
            quill.setSelection(cursorPos, insertText.length, 'user')
            quill.format('link', url, 'user')
          }
        }}
        initialUrl={linkData.url}
        linkText={linkData.text}
      />
    </>
  )
}

export default TextEditor
