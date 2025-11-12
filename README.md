# Google Docs Clone

A feature-rich Google Docs clone built with React, Vite, and Tailwind CSS. This application provides a rich text editor with advanced image manipulation and shape drawing capabilities.

## Features

### ✨ Rich Text Editor
- Full-featured text formatting (bold, italic, underline, strikethrough)
- Headers, fonts, and text sizes
- Text colors and background colors
- Lists (ordered and unordered)
- Text alignment
- Blockquotes and code blocks
- Links
- Subscript and superscript

### 🖼️ Image Features
- **Paste images directly** from clipboard (Ctrl+V / Cmd+V)
- **Upload images** from your device
- **Rotate images** (90° increments left or right) - hover and click rotate buttons
- **Resize images** by dragging resize handles
- **Drag and position** images anywhere on the canvas
- Delete images with one click

### 🎨 Shape Drawing Tools
- **Rectangle**: Draw rectangles with customizable colors and line widths
- **Circle**: Draw circles with customizable colors and line widths
- **Line**: Draw straight lines with customizable colors and widths
- Adjustable color picker
- Adjustable line width (1-10px)
- Delete shapes individually

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:3000`

## Usage

### Text Editing Mode
1. Click the "Text" button in the toolbar
2. Use the rich text editor toolbar to format your text
3. Paste images directly with Ctrl+V or Cmd+V
4. Click "Image" button to upload an image from your device

### Image Editing
When you paste or upload an image:
1. The image appears directly in your document at the default position
2. Hover over the image to see control buttons
3. Click rotate buttons (🔄) to rotate 90° left or right
4. Drag the image to reposition it anywhere
5. Use the resize handle (bottom-right corner) to resize
6. Click the delete button (🗑️) to remove it

### Shape Drawing Mode
1. Click one of the shape buttons (Rectangle, Circle, or Line)
2. Adjust the color using the color picker
3. Adjust the line width using the slider
4. Click and drag on the canvas to draw the shape
5. Switch back to Text mode to see all your shapes
6. Hover over any shape and click delete button (🗑️) to remove it

## Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **React Quill** - Rich text editor
- **React Image Crop** - Image cropping functionality
- **React Icons** - Icon library

## Project Structure

```
TextEditor/
├── src/
│   ├── components/
│   │   ├── Toolbar.jsx          # Main toolbar with tool selection
│   │   ├── TextEditor.jsx       # Rich text editor component
│   │   ├── ImageCropModal.jsx   # Modal for cropping and rotating images
│   │   ├── ImageItem.jsx        # Individual image with drag/resize
│   │   ├── ShapeCanvas.jsx      # Canvas for drawing shapes
│   │   └── ShapeItem.jsx        # Individual shape renderer
│   ├── App.jsx                  # Main application component
│   ├── main.jsx                 # Application entry point
│   └── index.css                # Global styles
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Preview Production Build

```bash
npm run preview
```

## Tips

- **Image Pasting**: Simply copy any image (from browser, file manager, screenshot tool) and paste it directly into the editor - no modal, no hassle!
- **Direct Editing**: Hover over any image or shape to see control buttons for rotating, resizing, or deleting
- **Keyboard Shortcuts**: Use standard text formatting shortcuts (Ctrl/Cmd + B for bold, Ctrl/Cmd + I for italic, etc.)
- **Shape Drawing**: Hold down the mouse button and drag to create shapes. Larger drags create larger shapes
- **Color Customization**: Change shape colors before drawing to create colorful diagrams
- **Switch Modes**: Draw shapes in Shape mode, then switch to Text mode to see everything together

## License

MIT

