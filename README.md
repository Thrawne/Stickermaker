# Stickerify - SVG Sticker Maker

A minimal, light-mode, and highly intuitive browser tool that turns transparent SVGs and PNG/JPG images into high-quality vector stickers with customizable borders and realistic drop shadows.

![Stickerify Mockup UI](https://raw.githubusercontent.com/taiwo/Stickermaker/main/preview.png) *(Placeholder or screenshot preview)*

## Features

- **Robust Silhouette Dilation**: Generates clean outlines around any vector or raster graphic by dilating the alpha channel.
- **Moore-Neighborhood Contour Tracing**: Extracts precise mathematical boundaries from transparent images.
- **Ramer-Douglas-Peucker (RDP) Simplification**: Cleans up pixel steps and noise to ensure smooth paths.
- **Cubic Bezier Spline Smoothing**: Renders fluid, rounded curves using localized tangents.
- **Figma Friendly Vector Exports**:
  - Embedded SVG layers inside a structured `<g>` group.
  - Keeps paths, fills, and drop shadows fully editable in tools like Figma.
- **Responsive Theme**: Minimalist light theme inspired by clean interface designs.

## File Structure

- `index.html` - App markup and user settings sidebar.
- `style.css` - Clean, minimalist light-themed styling and layout.
- `app.js` - Image processing, canvas dilation, tracing logic, and exports.

## How to Run Locally

You can run a local server in the project directory using any static file server:

### Using Node.js (npx)
```bash
npx serve -p 3000
```

### Using Python
```bash
python -m http.server 3000
```

Open your browser and navigate to `http://localhost:3000`.

## License

MIT License. Feel free to use and customize!
