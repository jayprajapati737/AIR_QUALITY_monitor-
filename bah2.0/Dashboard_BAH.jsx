
  // Initialize the MapLibre Map centered on Bengaluru
  const map = new maplibregl.Map({
    container: 'live-tactical-map', // Container ID
    style: 'https://tiles.openfreemap.org/styles/dark', // High-contrast, slick dark ops style specification
    center: [77.5946, 12.9716], // [lng, lat] notation (Note: MapLibre uses X, Y order!)
    zoom: 12,
    attributionControl: false // Cleans up standard layout copyright text strings
  });

  // Create your glowing purple target radar ping using a native DOM element
  const el = document.createElement('div');
  el.className = 'tactical-ping';

  // Instantiate your marker point structure and secure it onto the map view frame
  new maplibregl.Marker({ element: el })
    .setLngLat([77.5946, 12.9716])
    .addTo(map);

  // Generate an accompanying persistent text tag label natively on the canvas
  const popup = new maplibregl.Popup({
    closeButton: false,
    closeOnClick: false,
    className: 'map-city-popup',
    anchor: 'left',
    offset: 12
  })
  .setLngLat([77.5946, 12.9716])
  .setHTML("<b>Bengaluru</b><br><span style='color:#64748b;'>ಬೆಂಗಳೂರು</span>")
  .addTo(map);