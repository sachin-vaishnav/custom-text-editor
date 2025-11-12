
import React, { useState, useEffect } from 'react'
import Sidebar from './Sidebar'
import MultiPageEditor from './MultiPageEditor'
import TableModal from './TableModal'

const STORAGE_KEY = 'textEditorData'

function MainTextEditor() {
  // Load initial state from localStorage or use defaults
  const loadSavedData = () => {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY)
      if (savedData) {
        const parsed = JSON.parse(savedData)
        return {
          pages: parsed.pages || [{ id: 1, name: 'Page 1', content: '', images: [], shapes: [], tables: [], checkboxes: [], radios: [] }],
          currentPageId: parsed.currentPageId || 1
        }
      }
    } catch (error) {
      console.error('Error loading saved data:', error)
    }
    return {
      pages: [{ id: 1, name: 'Page 1', content: '', images: [], shapes: [], tables: [], checkboxes: [], radios: [] }],
      currentPageId: 1
    }
  }

  const initialData = loadSavedData()
  const [pages, setPages] = useState(initialData.pages)
  const [currentPageId, setCurrentPageId] = useState(initialData.currentPageId)
  const [activeTool, setActiveTool] = useState('text') // text, image, shape
  const [activeShape, setActiveShape] = useState(null) // rectangle, circle, line
  const [shapeZoom, setShapeZoom] = useState(1) // Zoom level for shapes (1 = 100%)
  const [shapeColor, setShapeColor] = useState('#000000') // Default black color
  const [shapeLineWidth, setShapeLineWidth] = useState(3)
  const [tableModalOpen, setTableModalOpen] = useState(false)
  const [tableModalPosition, setTableModalPosition] = useState({ x: 0, y: 0 })

  // Track active element continuously to preserve focus when clicking sidebar
  useEffect(() => {
    const handleFocusChange = () => {
      // Only track if it's a table cell or editor element
      const activeEl = document.activeElement
      if (activeEl && (
        activeEl.closest('[data-table-item]') ||
        activeEl.closest('td') ||
        activeEl.closest('th') ||
        activeEl.closest('.ql-editor')
      )) {
        window.lastActiveElement = activeEl
      }
    }

    document.addEventListener('focusin', handleFocusChange)
    document.addEventListener('click', handleFocusChange)
    
    return () => {
      document.removeEventListener('focusin', handleFocusChange)
      document.removeEventListener('click', handleFocusChange)
    }
  }, [])

  // Save function
  const saveToLocalStorage = () => {
    try {
      const dataToSave = {
        pages: pages.map(page => ({
          ...page,
          // Ensure content is saved as HTML string
          content: page.content || ''
        })),
        currentPageId
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave))
      // Save silently without alert
    } catch (error) {
      console.error('Error saving data:', error)
    }
  }

  // Auto-save on pages change
  useEffect(() => {
    // Debounce auto-save to avoid too frequent saves
    const timeoutId = setTimeout(() => {
      try {
        const dataToSave = {
          pages: pages.map(page => ({
            ...page,
            content: page.content || ''
          })),
          currentPageId
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave))
      } catch (error) {
        console.error('Error auto-saving data:', error)
      }
    }, 1000) // Auto-save after 1 second of inactivity

    return () => clearTimeout(timeoutId)
  }, [pages, currentPageId])

  const currentPage = pages.find(p => p.id === currentPageId) || pages[0]
  const currentPageImages = currentPage?.images || []
  const currentPageShapes = currentPage?.shapes || []

  const handleImagePaste = async (e) => {
    const items = e.clipboardData?.items
    if (!items) return

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile()
        const reader = new FileReader()
        
        reader.onload = (event) => {
          // Add image directly without modal
          const newImage = {
            id: Date.now(),
            url: event.target.result,
            x: 100,
            y: 100,
            width: 300,
            height: 200,
            rotation: 0
          }
          updatePageContent(currentPageId, { images: [...currentPageImages, newImage] })
        }
        
        reader.readAsDataURL(blob)
        break
      }
    }
  }

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      // Add image directly without modal
      const newImage = {
        id: Date.now(),
        url: event.target.result,
        x: 100,
        y: 100,
        width: 300,
        height: 200,
        rotation: 0
      }
      updatePageContent(currentPageId, { images: [...currentPageImages, newImage] })
    }
    reader.readAsDataURL(file)
  }

  const updatePageContent = (pageId, updates) => {
    setPages(prevPages => prevPages.map(page => 
      page.id === pageId ? { ...page, ...updates } : page
    ))
  }

  const handleShapeDrawn = (pageId, shape) => {
    setPages(prevPages => {
      const page = prevPages.find(p => p.id === pageId)
    if (page) {
        return prevPages.map(p => 
          p.id === pageId 
            ? { ...p, shapes: [...(p.shapes || []), { ...shape, id: Date.now() }] }
            : p
        )
      }
      return prevPages
    })
  }

  const updateImage = (pageId, id, updates) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      updatePageContent(pageId, { 
        images: (page.images || []).map(img => img.id === id ? { ...img, ...updates } : img) 
      })
    }
  }

  const deleteImage = (pageId, id) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      updatePageContent(pageId, { images: (page.images || []).filter(img => img.id !== id) })
    }
  }

  const deleteShape = (pageId, id) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      updatePageContent(pageId, { shapes: (page.shapes || []).filter(shape => shape.id !== id) })
    }
  }

  const updateShape = (pageId, id, updates) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      updatePageContent(pageId, { 
        shapes: (page.shapes || []).map(shape => shape.id === id ? { ...shape, ...updates } : shape) 
      })
    }
  }

  const handleContentChange = (pageId, content) => {
    updatePageContent(pageId, { content })
  }

  const addNewPage = () => {
    // Generate unique ID (use timestamp or max ID + 1)
    const newPageId = Math.max(...pages.map(p => p.id), 0) + 1
    // Page name should be based on position, not ID
    const newPageNumber = pages.length + 1
    setPages([...pages, { 
      id: newPageId, 
      name: `Page ${newPageNumber}`, 
      content: '', 
      images: [], 
      shapes: [],
      tables: [],
      checkboxes: [],
      radios: []
    }])
    setCurrentPageId(newPageId)
  }

  const deletePage = (pageId) => {
    if (pages.length === 1) {
      alert('Cannot delete the last page!')
      return
    }
    const filteredPages = pages.filter(p => p.id !== pageId)
    // Renumber pages after deletion
    const renumberedPages = filteredPages.map((page, index) => ({
      ...page,
      name: `Page ${index + 1}`
    }))
    setPages(renumberedPages)
    if (currentPageId === pageId) {
      setCurrentPageId(renumberedPages[0].id)
    }
  }

  const addPageAbove = (pageId) => {
    const currentIndex = pages.findIndex(p => p.id === pageId)
    const newPageId = Math.max(...pages.map(p => p.id), 0) + 1
    const newPage = {
      id: newPageId,
      name: `Page ${currentIndex + 1}`,
      content: '',
      images: [],
      shapes: [],
      tables: [],
      checkboxes: [],
      radios: []
    }
    // Insert before current page and renumber all pages
    const updatedPages = [...pages]
    updatedPages.splice(currentIndex, 0, newPage)
    const renumberedPages = updatedPages.map((page, index) => ({
      ...page,
      name: `Page ${index + 1}`
    }))
    setPages(renumberedPages)
    setCurrentPageId(newPageId)
  }

  const addPageBelow = (pageId) => {
    const currentIndex = pages.findIndex(p => p.id === pageId)
    const newPageId = Math.max(...pages.map(p => p.id), 0) + 1
    const newPage = {
      id: newPageId,
      name: `Page ${currentIndex + 2}`,
      content: '',
      images: [],
      shapes: [],
      tables: [],
      checkboxes: [],
      radios: []
    }
    // Insert after current page and renumber all pages
    const updatedPages = [...pages]
    updatedPages.splice(currentIndex + 1, 0, newPage)
    const renumberedPages = updatedPages.map((page, index) => ({
      ...page,
      name: `Page ${index + 1}`
    }))
    setPages(renumberedPages)
    setCurrentPageId(newPageId)
  }

  const handleAddTable = (e) => {
    // Get mouse position
    const x = e.clientX
    const y = e.clientY
    setTableModalPosition({ x, y })
    setTableModalOpen(true)
  }

  const handleTableInsert = (rows, cols) => {
    const currentPage = pages.find(p => p.id === currentPageId)
    if (!currentPage) return

    // Initialize cells with default names
    const cells = {}
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cellId = `cell${row}_${col}`
        cells[cellId] = `cell${row * cols + col + 1}`
      }
    }

    const newTable = {
      id: Date.now(),
      rows,
      cols,
      x: 100,
      y: 100,
      width: cols * 100 + 50, // Approximate width
      height: rows * 40 + 50, // Approximate height
      cells
    }

    updatePageContent(currentPageId, { 
      tables: [...(currentPage.tables || []), newTable] 
    })
    setTableModalOpen(false)
  }

  const updateTable = (pageId, id, updates) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      const table = page.tables.find(t => t.id === id)
      if (!table) return
      
      // Calculate delta if position changed
      const deltaX = updates.x !== undefined ? updates.x - table.x : 0
      const deltaY = updates.y !== undefined ? updates.y - table.y : 0
      
      // Update table
      updatePageContent(pageId, { 
        tables: (page.tables || []).map(t => t.id === id ? { ...t, ...updates } : t) 
      })
      
      // If table moved, also move checkboxes/radios that are within table bounds
      if ((deltaX !== 0 || deltaY !== 0) && (updates.x !== undefined || updates.y !== undefined)) {
        const newTableX = updates.x !== undefined ? updates.x : table.x
        const newTableY = updates.y !== undefined ? updates.y : table.y
        const tableWidth = updates.width !== undefined ? updates.width : table.width
        const tableHeight = updates.height !== undefined ? updates.height : table.height
        const tableRight = newTableX + tableWidth
        const tableBottom = newTableY + tableHeight
        
        // Move ONLY checkboxes that are ATTACHED to this table
        // Don't move items based on overlap - only move pre-attached items
        const updatedCheckboxes = (page.checkboxes || []).map(checkbox => {
          // Only move if explicitly attached to this table
          const isAttached = checkbox.attachedToTable === table.id
          
          if (isAttached) {
            return {
              ...checkbox,
              x: checkbox.x + deltaX,
              y: checkbox.y + deltaY
            }
          }
          return checkbox
        })
        
        // Move ONLY radios that are ATTACHED to this table
        // Don't move items based on overlap - only move pre-attached items
        const updatedRadios = (page.radios || []).map(radio => {
          // Only move if explicitly attached to this table
          const isAttached = radio.attachedToTable === table.id
          
          if (isAttached) {
            return {
              ...radio,
              x: radio.x + deltaX,
              y: radio.y + deltaY
            }
          }
          return radio
        })
        
        // Update page with moved checkboxes and radios
        if (updatedCheckboxes.some((cb, idx) => cb.x !== (page.checkboxes || [])[idx]?.x || cb.y !== (page.checkboxes || [])[idx]?.y) ||
            updatedRadios.some((r, idx) => r.x !== (page.radios || [])[idx]?.x || r.y !== (page.radios || [])[idx]?.y)) {
          updatePageContent(pageId, {
            checkboxes: updatedCheckboxes,
            radios: updatedRadios
          })
        }
      }
    }
  }

  const deleteTable = (pageId, id) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      updatePageContent(pageId, { tables: (page.tables || []).filter(table => table.id !== id) })
    }
  }

  const handleAddCheckbox = (e) => {
    const currentPage = pages.find(p => p.id === currentPageId)
    if (!currentPage) return

    // Try to get cursor position from table cell or editor
    let x = 100
    let y = 100
    
    // Store the active element before any focus changes
    const savedActiveElement = window.lastActiveElement || document.activeElement
    
    // Check if cursor is in a table cell - look for contentEditable div inside table
    let tableCell = null
    let cellElement = null
    
    // First check saved active element
    if (savedActiveElement) {
      cellElement = savedActiveElement.closest('[data-table-item] [contenteditable="true"]') ||
                    savedActiveElement.closest('td [contenteditable="true"]') ||
                    savedActiveElement.closest('th [contenteditable="true"]') ||
                    (savedActiveElement.contentEditable === 'true' && savedActiveElement.closest('[data-table-item]'))
      
      if (!cellElement) {
        tableCell = savedActiveElement.closest('td') || savedActiveElement.closest('th')
        if (tableCell) {
          cellElement = tableCell.querySelector('[contenteditable="true"]') || tableCell
        }
      }
    }
    
    // If not found, check current active element
    if (!cellElement) {
      const activeElement = document.activeElement
      cellElement = activeElement.closest('[data-table-item] [contenteditable="true"]') ||
                    activeElement.closest('td [contenteditable="true"]') ||
                    activeElement.closest('th [contenteditable="true"]') ||
                    (activeElement.contentEditable === 'true' && activeElement.closest('[data-table-item]'))
      
      if (!cellElement) {
        tableCell = activeElement.closest('td') || activeElement.closest('th')
        if (tableCell) {
          cellElement = tableCell.querySelector('[contenteditable="true"]') || tableCell
        }
      }
    }
    
    if (cellElement) {
      // Try to get exact cursor position within the cell
      let cursorX = 0
      let cursorY = 0
      let gotPosition = false
      
      // First try to use stored selection range (from before sidebar click)
      try {
        if (window.lastSelectionRange) {
          const range = window.lastSelectionRange.cloneRange()
          // Make sure range is still valid and within the cell
          if (range.commonAncestorContainer === cellElement || 
              cellElement.contains(range.commonAncestorContainer)) {
            range.collapse(true)
            
            // Use a more accurate method with temporary marker
            const marker = document.createElement('span')
            marker.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:inherit;font-family:inherit;line-height:inherit;'
            marker.textContent = '\u200b'
            
              try {
                range.insertNode(marker)
                const markerRect = marker.getBoundingClientRect()
                cursorX = markerRect.left
                // Position at text baseline (slightly below top for better alignment)
                cursorY = markerRect.top + (markerRect.height * 0.75)
                marker.remove()
                gotPosition = true
            } catch (err) {
              // Fallback to range rect
              const rect = range.getBoundingClientRect()
              if (rect.width > 0 || rect.height > 0) {
                cursorX = rect.left
                cursorY = rect.top + (rect.height * 0.75)
                gotPosition = true
              }
            }
          }
        }
      } catch (err) {}
      
      // If stored range didn't work, try current selection
      if (!gotPosition) {
        try {
          const selection = window.getSelection()
          if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0).cloneRange()
            if (range.commonAncestorContainer === cellElement || 
                cellElement.contains(range.commonAncestorContainer)) {
              range.collapse(true)
              
              const marker = document.createElement('span')
              marker.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:inherit;font-family:inherit;line-height:inherit;'
              marker.textContent = '\u200b'
              
              try {
                range.insertNode(marker)
                const markerRect = marker.getBoundingClientRect()
                cursorX = markerRect.left
                cursorY = markerRect.top + (markerRect.height / 2)
                marker.remove()
                gotPosition = true
              } catch (err) {
                const rect = range.getBoundingClientRect()
                if (rect.width > 0 || rect.height > 0) {
                  cursorX = rect.left
                  cursorY = rect.top + (rect.height * 0.75)
                  gotPosition = true
                }
              }
            }
          }
        } catch (err) {}
      }
      
      // If we still couldn't get cursor position, use cell position with better estimation
      if (!gotPosition || (cursorX === 0 && cursorY === 0)) {
        const cellRect = cellElement.getBoundingClientRect()
        const computedStyle = window.getComputedStyle(cellElement)
        const paddingLeft = parseFloat(computedStyle.paddingLeft) || 0
        const fontSize = parseFloat(computedStyle.fontSize) || 14
        
        cursorX = cellRect.left + paddingLeft
        cursorY = cellRect.top + (fontSize * 0.7) // Better vertical alignment
      }
      
      const pageElement = document.getElementById(`page-${currentPageId}`)
      if (pageElement) {
        const overlay = pageElement.querySelector('[data-page-id]')
        if (overlay) {
          const overlayRect = overlay.getBoundingClientRect()
          // Position relative to the exact cursor position
          // Position to the RIGHT of cursor (not centered)
          const checkboxSize = 20 // Default size
          const containerPadding = 20 // Padding around checkbox/radio
          const totalSize = checkboxSize + containerPadding
          // Add small offset to place it right after cursor
          x = cursorX - overlayRect.left + 5 // 5px to the right of cursor
          y = cursorY - overlayRect.top - (totalSize / 2) // Center vertically
        }
      }
    } else {
      // Try to get cursor position from Quill editor
      const quillEditor = window.activeQuillEditor
      if (quillEditor) {
        const selection = quillEditor.getSelection(true)
        if (selection) {
          const bounds = quillEditor.getBounds(selection.index)
          if (bounds) {
            const editorElement = quillEditor.container
            const editorRect = editorElement.getBoundingClientRect()
            const pageElement = document.getElementById(`page-${currentPageId}`)
            if (pageElement) {
              const overlay = pageElement.querySelector('[data-page-id]')
              if (overlay) {
                const overlayRect = overlay.getBoundingClientRect()
                // Position to the RIGHT of cursor (not centered)
                const checkboxSize = 20 // Default size
                const containerPadding = 20 // Padding around checkbox/radio
                const totalSize = checkboxSize + containerPadding
                // Add small offset to place it right after cursor
                x = editorRect.left + bounds.left - overlayRect.left + 5 // 5px to the right of cursor
                y = editorRect.top + bounds.top - overlayRect.top - (totalSize / 2) // Center vertically
              }
            }
          }
        }
      }
    }

    const newCheckbox = {
      id: Date.now(),
      x,
      y,
      width: 20,
      height: 20,
      checked: false
    }

    updatePageContent(currentPageId, { 
      checkboxes: [...(currentPage.checkboxes || []), newCheckbox] 
    })
  }

  const handleAddRadio = (e) => {
    const currentPage = pages.find(p => p.id === currentPageId)
    if (!currentPage) return

    // Try to get cursor position from table cell or editor
    let x = 100
    let y = 100
    
    // Store the active element before any focus changes
    const savedActiveElement = window.lastActiveElement || document.activeElement
    
    // Check if cursor is in a table cell - look for contentEditable div inside table
    let tableCell = null
    let cellElement = null
    
    // First check saved active element
    if (savedActiveElement) {
      cellElement = savedActiveElement.closest('[data-table-item] [contenteditable="true"]') ||
                    savedActiveElement.closest('td [contenteditable="true"]') ||
                    savedActiveElement.closest('th [contenteditable="true"]') ||
                    (savedActiveElement.contentEditable === 'true' && savedActiveElement.closest('[data-table-item]'))
      
      if (!cellElement) {
        tableCell = savedActiveElement.closest('td') || savedActiveElement.closest('th')
        if (tableCell) {
          cellElement = tableCell.querySelector('[contenteditable="true"]') || tableCell
        }
      }
    }
    
    // If not found, check current active element
    if (!cellElement) {
      const activeElement = document.activeElement
      cellElement = activeElement.closest('[data-table-item] [contenteditable="true"]') ||
                    activeElement.closest('td [contenteditable="true"]') ||
                    activeElement.closest('th [contenteditable="true"]') ||
                    (activeElement.contentEditable === 'true' && activeElement.closest('[data-table-item]'))
      
      if (!cellElement) {
        tableCell = activeElement.closest('td') || activeElement.closest('th')
        if (tableCell) {
          cellElement = tableCell.querySelector('[contenteditable="true"]') || tableCell
        }
      }
    }
    
    if (cellElement) {
      // Try to get exact cursor position within the cell
      let cursorX = 0
      let cursorY = 0
      let gotPosition = false
      
      // First try to use stored selection range (from before sidebar click)
      try {
        if (window.lastSelectionRange) {
          const range = window.lastSelectionRange.cloneRange()
          // Make sure range is still valid and within the cell
          if (range.commonAncestorContainer === cellElement || 
              cellElement.contains(range.commonAncestorContainer)) {
            range.collapse(true)
            
            // Use a more accurate method with temporary marker
            const marker = document.createElement('span')
            marker.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:inherit;font-family:inherit;line-height:inherit;'
            marker.textContent = '\u200b'
            
              try {
                range.insertNode(marker)
                const markerRect = marker.getBoundingClientRect()
                cursorX = markerRect.left
                // Position at text baseline (slightly below top for better alignment)
                cursorY = markerRect.top + (markerRect.height * 0.75)
                marker.remove()
                gotPosition = true
            } catch (err) {
              // Fallback to range rect
              const rect = range.getBoundingClientRect()
              if (rect.width > 0 || rect.height > 0) {
                cursorX = rect.left
                cursorY = rect.top + (rect.height * 0.75)
                gotPosition = true
              }
            }
          }
        }
      } catch (err) {}
      
      // If stored range didn't work, try current selection
      if (!gotPosition) {
        try {
          const selection = window.getSelection()
          if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0).cloneRange()
            if (range.commonAncestorContainer === cellElement || 
                cellElement.contains(range.commonAncestorContainer)) {
              range.collapse(true)
              
              const marker = document.createElement('span')
              marker.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:inherit;font-family:inherit;line-height:inherit;'
              marker.textContent = '\u200b'
              
              try {
                range.insertNode(marker)
                const markerRect = marker.getBoundingClientRect()
                cursorX = markerRect.left
                cursorY = markerRect.top + (markerRect.height / 2)
                marker.remove()
                gotPosition = true
              } catch (err) {
                const rect = range.getBoundingClientRect()
                if (rect.width > 0 || rect.height > 0) {
                  cursorX = rect.left
                  cursorY = rect.top + (rect.height * 0.75)
                  gotPosition = true
                }
              }
            }
          }
        } catch (err) {}
      }
      
      // If we still couldn't get cursor position, use cell position with better estimation
      if (!gotPosition || (cursorX === 0 && cursorY === 0)) {
        const cellRect = cellElement.getBoundingClientRect()
        const computedStyle = window.getComputedStyle(cellElement)
        const paddingLeft = parseFloat(computedStyle.paddingLeft) || 0
        const fontSize = parseFloat(computedStyle.fontSize) || 14
        
        cursorX = cellRect.left + paddingLeft
        cursorY = cellRect.top + (fontSize * 0.7) // Better vertical alignment
      }
      
      const pageElement = document.getElementById(`page-${currentPageId}`)
      if (pageElement) {
        const overlay = pageElement.querySelector('[data-page-id]')
        if (overlay) {
          const overlayRect = overlay.getBoundingClientRect()
          // Position relative to the exact cursor position
          // Position to the RIGHT of cursor (not centered)
          const checkboxSize = 20 // Default size
          const containerPadding = 20 // Padding around checkbox/radio
          const totalSize = checkboxSize + containerPadding
          // Add small offset to place it right after cursor
          x = cursorX - overlayRect.left + 5 // 5px to the right of cursor
          y = cursorY - overlayRect.top - (totalSize / 2) // Center vertically
        }
      }
    } else {
      // Try to get cursor position from Quill editor
      const quillEditor = window.activeQuillEditor
      if (quillEditor) {
        const selection = quillEditor.getSelection(true)
        if (selection) {
          const bounds = quillEditor.getBounds(selection.index)
          if (bounds) {
            const editorElement = quillEditor.container
            const editorRect = editorElement.getBoundingClientRect()
            const pageElement = document.getElementById(`page-${currentPageId}`)
            if (pageElement) {
              const overlay = pageElement.querySelector('[data-page-id]')
              if (overlay) {
                const overlayRect = overlay.getBoundingClientRect()
                // Position to the RIGHT of cursor (not centered)
                const checkboxSize = 20 // Default size
                const containerPadding = 20 // Padding around checkbox/radio
                const totalSize = checkboxSize + containerPadding
                // Add small offset to place it right after cursor
                x = editorRect.left + bounds.left - overlayRect.left + 5 // 5px to the right of cursor
                y = editorRect.top + bounds.top - overlayRect.top - (totalSize / 2) // Center vertically
              }
            }
          }
        }
      }
    }

    const newRadio = {
      id: Date.now(),
      x,
      y,
      width: 20,
      height: 20,
      checked: false
    }

    updatePageContent(currentPageId, { 
      radios: [...(currentPage.radios || []), newRadio] 
    })
  }

  const updateCheckbox = (pageId, id, updates) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      const checkbox = page.checkboxes?.find(cb => cb.id === id)
      if (!checkbox) return
      
      // If position is being updated, check if checkbox is over a table
      if (updates.x !== undefined || updates.y !== undefined) {
        const newX = updates.x !== undefined ? updates.x : checkbox.x
        const newY = updates.y !== undefined ? updates.y : checkbox.y
        const checkboxSize = (checkbox.width || 20) + 20
        const checkboxHeight = (checkbox.height || 20) + 20
        const checkboxRight = newX + checkboxSize
        const checkboxBottom = newY + checkboxHeight
        
        // Find table that checkbox overlaps with
        let attachedTableId = null
        for (const table of page.tables || []) {
          const tableRight = table.x + table.width
          const tableBottom = table.y + table.height
          
          const overlaps = newX < tableRight && 
                          checkboxRight > table.x &&
                          newY < tableBottom && 
                          checkboxBottom > table.y
          
          if (overlaps) {
            attachedTableId = table.id
            break
          }
        }
        
        // Update with attachment info
        updates.attachedToTable = attachedTableId
      }
      
      updatePageContent(pageId, { 
        checkboxes: (page.checkboxes || []).map(cb => cb.id === id ? { ...cb, ...updates } : cb) 
      })
    }
  }

  const deleteCheckbox = (pageId, id) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      updatePageContent(pageId, { checkboxes: (page.checkboxes || []).filter(cb => cb.id !== id) })
    }
  }

  const updateRadio = (pageId, id, updates) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      const radio = page.radios?.find(r => r.id === id)
      if (!radio) return
      
      // If position is being updated, check if radio is over a table
      if (updates.x !== undefined || updates.y !== undefined) {
        const newX = updates.x !== undefined ? updates.x : radio.x
        const newY = updates.y !== undefined ? updates.y : radio.y
        const radioSize = (radio.width || 20) + 20
        const radioHeight = (radio.height || 20) + 20
        const radioRight = newX + radioSize
        const radioBottom = newY + radioHeight
        
        // Find table that radio overlaps with
        let attachedTableId = null
        for (const table of page.tables || []) {
          const tableRight = table.x + table.width
          const tableBottom = table.y + table.height
          
          const overlaps = newX < tableRight && 
                          radioRight > table.x &&
                          newY < tableBottom && 
                          radioBottom > table.y
          
          if (overlaps) {
            attachedTableId = table.id
            break
          }
        }
        
        // Update with attachment info
        updates.attachedToTable = attachedTableId
      }
      
      updatePageContent(pageId, { 
        radios: (page.radios || []).map(r => r.id === id ? { ...r, ...updates } : r) 
      })
    }
  }

  const deleteRadio = (pageId, id) => {
    const page = pages.find(p => p.id === pageId)
    if (page) {
      updatePageContent(pageId, { radios: (page.radios || []).filter(radio => radio.id !== id) })
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 flex" onPaste={handleImagePaste}>
      {/* Sidebar */}
      <Sidebar
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        activeShape={activeShape}
        setActiveShape={setActiveShape}
        onImageUpload={handleImageUpload}
        shapeZoom={shapeZoom}
        setShapeZoom={setShapeZoom}
        shapeColor={shapeColor}
        setShapeColor={setShapeColor}
        shapeLineWidth={shapeLineWidth}
        setShapeLineWidth={setShapeLineWidth}
        pages={pages}
        currentPageId={currentPageId}
        setCurrentPageId={setCurrentPageId}
        onAddPage={addNewPage}
        onDeletePage={deletePage}
        onSave={saveToLocalStorage}
        onAddTable={handleAddTable}
        onAddCheckbox={handleAddCheckbox}
        onAddRadio={handleAddRadio}
      />

          {/* Main Content Area */}
          <div className="flex-1 ml-64 overflow-auto relative">
            {/* Fixed Toolbar Container - Outside pages like Google Docs */}
            <div className="fixed top-0 left-64 right-0 z-30 bg-white border-b border-gray-200 shadow-sm">
              <div className="max-w-5xl mx-auto px-4">
                <div id="global-toolbar-container" className="flex-1"></div>
              </div>
            </div>
            
            {/* Editor Content - Add padding top to account for fixed toolbar */}
            <div className="pt-16">
            <div className="max-w-5xl mx-auto py-8 px-4">
                <MultiPageEditor
                  pages={pages}
                  currentPageId={currentPageId}
                  activeTool={activeTool}
                  activeShape={activeShape}
                  shapeZoom={shapeZoom}
                  shapeColor={shapeColor}
                  shapeLineWidth={shapeLineWidth}
                  onContentChange={handleContentChange}
                  onImageUpdate={updateImage}
                  onImageDelete={deleteImage}
                  onShapeUpdate={updateShape}
                  onShapeDelete={deleteShape}
                  onShapeDrawn={handleShapeDrawn}
                  onTableUpdate={updateTable}
                  onTableDelete={deleteTable}
                  onCheckboxUpdate={updateCheckbox}
                  onCheckboxDelete={deleteCheckbox}
                  onRadioUpdate={updateRadio}
                  onRadioDelete={deleteRadio}
                  onPageClick={(pageId) => {
                    setCurrentPageId(pageId)
                    // Ensure text tool is active when clicking on a page
                    if (activeTool !== 'text') {
                      setActiveTool('text')
                    }
                  }}
                  onAddPageAbove={addPageAbove}
                  onAddPageBelow={addPageBelow}
                  onDeletePage={deletePage}
                />
              </div>
            </div>
          </div>

      {/* Table Modal */}
      <TableModal
        isOpen={tableModalOpen}
        onClose={() => setTableModalOpen(false)}
        onInsert={handleTableInsert}
        mousePosition={tableModalPosition}
      />
    </div>
  )
}

export default MainTextEditor


