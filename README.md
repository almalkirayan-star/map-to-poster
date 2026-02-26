<p align="center">
  <img src="public/logo.webp" alt="MapToPoster JS Logo" width="200">
</p>

# MapToPoster JS

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML) [![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS) [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/) [![Leaflet](https://img.shields.io/badge/Leaflet-199903?style=for-the-badge&logo=Leaflet&logoColor=white)](https://leafletjs.com/) [![MapLibre](https://img.shields.io/badge/MapLibre-212121?style=for-the-badge&logo=maplibre&logoColor=white)](https://maplibre.org/) [![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

MapToPoster JS is a client-side web application designed to generate high-resolution map posters. It allows users to search for any location in the world and transform it into a piece of art with customizable themes, layouts, and export formats.

![MapToPoster JS Preview](public/screenshot.webp)

## ✨ Changes in This Fork

This fork extends the original [MapToPoster JS](https://github.com/dimartarmizi/map-to-poster) with the following additions:

### Arabic / RTL Support
- **10 Arabic fonts** added via Google Fonts: Amiri, Cairo, Tajawal, Scheherazade New, Aref Ruqaa, Reem Kufi, Mirza, El Messiri, Markazi Text, Noto Naskh Arabic.
- All three font selectors (City, Country, Coordinates) now include an **Arabic — عربي** optgroup.
- **Text Direction toggle** (LTR / RTL) in the Typography section. In RTL mode, `text-transform`, `letter-spacing`, and padding are stripped so Arabic script renders correctly — both in the live preview and in the exported PNG.

### Coordinates Override
- New **Coordinates** free-text input in the Typography section lets you type any string (e.g. `٢٤°٤١′ ش — ٤٦°٤٣′ ش`) instead of the auto-generated decimal coordinates.

### Continuous Typography Size Slider
- The four-button Overlay Size selector (None / Small / Medium / Large) is replaced by a **continuous 0–100 slider**, giving fine-grained control over the overlay text scale.
- A labelled badge (Hidden / XS / Small / Medium / Large / XL) reflects the current position.
- Backwards-compatible: existing saved settings using the old `overlaySize` field are automatically migrated to the new `overlayScale` value on load.

### Fractional Zoom
- The Perspective Zoom slider now uses **step 0.1** (was step 1), enabling sub-integer zoom levels supported by both Leaflet and MapLibre GL.

### Display Text Reorganization
- City and Country override inputs moved from the **Define Location** section into a new **Display Text** group at the top of the **Typography** section, alongside the new Coordinates override.

---

## 🚀 Key Features

- **Dual Rendering Engine**: 
  - **Standard Mode**: Efficient tile-based mapping powered by Leaflet, supporting various base map styles (Minimal, Dark, Satellite, Voyager).
  - **Artistic Mode**: Vector-based procedural themes powered by MapLibre GL, offering unique styles like Arctic Frost, Aurora Glow, Cyber Glitch, and more.
- **Global Search**: Find any city or landmark worldwide via Nominatim API.
- **Dynamic Composition**: 
  - Real-time perspective and zoom controls.
  - Customizable poster overlays (Size, Background opacity).
  - Geographic coordinate display.
- **High-Resolution Export**: Export your creations as high-quality PNG files with preset sizes (A4, Instagram, Stories) or custom pixel dimensions.
- **Persistent Settings**: Your preferences and last viewed location are automatically saved to local storage.
- **Privacy Focused**: All rendering and data processing happen entirely on the client-side.

## 🎨 Themes

MapToPoster JS offers two distinct ways to style your maps:

### Standard Themes (Leaflet)
Based on high-quality raster tiles from established providers:
- **Minimal White**: Clean and modern (CartoDB Positron).
- **Midnight Dark**: Sleek dark mode (CartoDB Dark Matter).
- **Classic Street**: Standard OpenStreetMap cartography.
- **Modern Voyager**: Colorful and detailed (CartoDB Voyager).
- **Satellite View**: High-resolution imagery (Esri World Imagery).

### Artistic Themes (MapLibre GL)
Hand-crafted vector styles with procedural colors:
- **Arctic Frost**: Pale blues and crisp whites.
- **Aurora Glow**: Iridescent greens and pinks.
- **Cyber Glitch**: Neon accents for a digital look.
- **Paper Heritage**: Vintage sepia tones and inked roads.
- **Volcanic Ash**: Deep charcoal with glowing ember accents.

### Customizing Themes
You can easily add your own artistic themes by editing [src/core/artistic-themes.js](src/core/artistic-themes.js):

1. Open `artistic-themes.js`.
2. Add a new object to the `artisticThemes` export:
```javascript
your_theme_key: {
    name: "Your Theme Name",
    description: "Brief description of the style",
    bg: "#HEXCODE",           // Page/Background color
    text: "#HEXCODE",         // Labels and text color
    water: "#HEXCODE",        // Rivers, lakes, and oceans
    parks: "#HEXCODE",        // Green spaces and forests
    road_motorway: "#HEXCODE",
    road_primary: "#HEXCODE",
    road_secondary: "#HEXCODE",
    road_default: "#HEXCODE"
}
```
The application will automatically pick up the new theme and display it in the selection menu.

## 🛠️ Tech Stack

- **Framework**: Vanilla JavaScript (ES Modules)
- **Bundler**: [Vite](https://vitejs.dev/)
- **Mapping**: [Leaflet](https://leafletjs.com/) & [MapLibre GL](https://maplibre.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Rendering**: [html2canvas](https://html2canvas.hertzen.com/)
- **Typography**: Outfit, Playfair Display, Cormorant Garamond (Google Fonts)

## 📦 Getting Started

Follow these steps to get a local copy up and running.

### Prerequisites

* **Node.js**: Version 18.0.0 or higher
* **npm**: Usually comes with Node.js

### Installation & Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/dimartarmizi/map-to-poster.git
   cd map-to-poster
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:5173`.

4. **Build for production**
   ```bash
   npm run build
   ```
   Optimized files will be generated in the `dist/` folder.

## 📜 Technical Overview

1. **State Management**: A reactive state store in `src/core/state.js` synchronizes changes between the UI and both map engines.
2. **Synchronized Viewports**: The Leaflet and MapLibre viewports are bidirectionally synced, ensuring consistency regardless of which interface is being manipulated.
3. **Capture Logic**: High-fidelity exports are achieved by scaling the map containers to the target resolution before rendering with `html2canvas` or internal GL buffers.

## 📧 Contact

If you have any questions, suggestions, or just want to reach out, feel free to contact me at [dimartarmizi@gmail.com](mailto:dimartarmizi@gmail.com).

## ⚖️ License

This project is open-source and available under the [MIT License](LICENSE).
