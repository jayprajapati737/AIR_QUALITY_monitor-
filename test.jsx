// Initialize and configure your MapLibre runtime instance
const map = new maplibregl.Map({
  container: 'map-canvas', // Must perfectly match the element ID in your HTML
  
  // Style URL pointing to a clean, open-source dark vector configuration layout
  style: 'https://tiles.openfreemap.org/styles/dark', 
  
  center: [78.9629, 20.5937], // Center coordinates target: [Longitude, Latitude] (Centers neatly on India)
  zoom: 4.5, // Sets the fallback default camera elevation tier
  attributionControl: false // Cleans up standard layout copyright text strings from the UI footer
});

// // Optional: Append native UI Zoom navigation controls in the top-right corner
