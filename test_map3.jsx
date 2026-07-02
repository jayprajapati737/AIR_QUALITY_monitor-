const container = d3.select('#map-canvas');
const tooltip = d3.select('#map-tooltip');
const legend = d3.select('#map-legend');
const legendItemsContainer = d3.select('#legend-items');
const searchInput = d3.select('#legend-search');
const viewToggle = d3.select('#view-toggle');
const resetButton = d3.select('#legend-reset');
const infoMode = d3.select('#info-mode');
const infoSelected = d3.select('#info-selected');
const infoHover = d3.select('#info-hover');
const infoLat = d3.select('#info-lat');
const infoLon = d3.select('#info-lon');
const infoZoom = d3.select('#info-zoom');
const legendToggleBtn = d3.select('#legend-toggle');
const infoToggleBtn = d3.select('#info-toggle');
let width = container.node().clientWidth;
let height = container.node().clientHeight;
const MAX_ZOOM = 4; // max zoom level used for programmatic zooms

const svg = container
  .append('svg')
  .attr('width', width)
  .attr('height', height)
  .attr('viewBox', `0 0 ${width} ${height}`)
  .attr('preserveAspectRatio', 'xMidYMid meet');

svg
  .append('rect')
  .attr('width', width)
  .attr('height', height)
  .attr('fill', '#081829');

const mapGroup = svg.append('g');

const stateLabel = svg
  .append('text')
  .attr('class', 'map-label')
  .attr('x', 260)
  .attr('y', 30)
  .text('Loading India state map...');

const views = {
  district: { file: 'india_district.geojson', nameKey: 'NAME_2', label: 'district' },
  state: { file: 'india_states.geojson', nameKey: 'NAME_1', label: 'state' },
};

let currentView = 'district';
let currentPaths;
let currentColor = null;
let currentProjection = null;
let currentTransform = d3.zoomIdentity;
let selectedRegion = null;
let hoveredRegion = null;

const getName = (feature) =>
  feature.properties[views[currentView].nameKey] || feature.properties.NAME_1 || feature.properties.NAME_2 || feature.properties.DISTRICT || 'Unknown region';

const resetSearch = () => {
  searchInput.property('value', '');
  renderLegend('');
};

const updateToggleLabel = () => {
  viewToggle.text(currentView === 'district' ? 'Districts view' : 'States view');
  infoMode.text(currentView === 'district' ? 'Districts' : 'States');
};

// panel toggle behavior for legend and info
const setupPanelToggles = () => {
  // legend toggle
  if (!legendToggleBtn.empty()) {
    legendToggleBtn.on('click', () => {
      const isCollapsed = legend.classed('collapsed');
      legend.classed('collapsed', !isCollapsed);
      legendToggleBtn.attr('aria-expanded', String(!isCollapsed));
      legendToggleBtn.text(!isCollapsed ? 'Legend ▾' : 'Legend ▸');
    });
  }

  // info toggle
  if (!infoToggleBtn.empty()) {
    infoToggleBtn.on('click', () => {
      const infoEl = d3.select('#map-info');
      const isCollapsed = infoEl.classed('collapsed');
      infoEl.classed('collapsed', !isCollapsed);
      infoToggleBtn.attr('aria-expanded', String(!isCollapsed));
      infoToggleBtn.text(!isCollapsed ? 'Info ▾' : 'Info ▸');
    });
  }
};

const renderLegend = (filterText = '') => {
  const search = filterText.trim().toLowerCase();
  legendItemsContainer.selectAll('.legend-item').remove();

  const featureNames = currentPaths.data().map(getName);
    featureNames.forEach((name) => {
    const visible = !search || name.toLowerCase().includes(search);
    const item = legendItemsContainer
      .append('div')
      .attr('class', `legend-item${visible ? '' : ' hidden'}`)
      .style('opacity', visible ? 1 : 0);

    // Make the whole legend row a button that zooms to the feature
    const btn = item.append('button').attr('class', 'legend-btn');
    btn.append('div').attr('class', 'legend-swatch').style('background', currentColor(name));
    btn.append('div').text(name);

    if (visible) {
      btn.on('mouseenter', () => {
        currentPaths.classed('dimmed', (feature) => getName(feature) !== name);
      });
      btn.on('mouseleave', () => {
        currentPaths.classed('dimmed', false);
      });

      btn.on('click', () => {
        // find the feature geometry by name and zoom to bounds
        const feature = currentPaths.data().find((f) => getName(f) === name);
        if (!feature) return;
        // compute bounds in screen space and zoom/translate
        const path = d3.geoPath().projection(currentProjection);
        const bounds = path.bounds(feature);
        const dx = bounds[1][0] - bounds[0][0];
        const dy = bounds[1][1] - bounds[0][1];
        const x = (bounds[0][0] + bounds[1][0]) / 2;
        const y = (bounds[0][1] + bounds[1][1]) / 2;
        // padding in pixels around the feature when zooming
        const pad = Math.max(12, Math.min(60, Math.min(width, height) * 0.06));
        const scaleX = width / (dx + pad * 2);
        const scaleY = height / (dy + pad * 2);
        let scale = Math.min(scaleX, scaleY, MAX_ZOOM);
        scale = Math.max(1, scale);
        const translate = [width / 2 - scale * x, height / 2 - scale * y];
        svg.transition().duration(700).call(zoom.transform, d3.zoomIdentity.translate(translate[0], translate[1]).scale(scale));
        selectedRegion = name;
        updateInfoDisplay(null);
      });
    }
  });

  currentPaths.classed('dimmed', (feature) => {
    if (!search) return false;
    return !getName(feature).toLowerCase().includes(search);
  });
};

const updateInfoDisplay = (coords) => {
  infoSelected.text(selectedRegion || 'None');
  infoHover.text(hoveredRegion || 'None');
  infoLat.text(coords ? coords[1].toFixed(4) : '--');
  infoLon.text(coords ? coords[0].toFixed(4) : '--');
  infoZoom.text(currentTransform.k.toFixed(2));
};

const loadView = (view) => {
  currentView = view;
  updateToggleLabel();
  stateLabel.text(`Interactive India ${views[view].label} map`);

  d3.json(views[view].file).then((indiaGeo) => {
    currentProjection = d3.geoMercator().fitSize([width, height], indiaGeo);
    const pathGenerator = d3.geoPath().projection(currentProjection);

    const featureNames = indiaGeo.features.map(getName);
    currentColor = d3.scaleOrdinal(d3.schemeTableau10).domain(featureNames);

    mapGroup.selectAll('path').remove();

    currentPaths = mapGroup
      .selectAll('path')
      .data(indiaGeo.features)
      .join('path')
      .attr('class', 'india-path')
      .attr('d', pathGenerator)
      .attr('fill', (feature) => currentColor(getName(feature)))
      .on('mousemove', (event, feature) => {
        const name = getName(feature);
        hoveredRegion = name;
        tooltip
          .classed('hidden', false)
          .style('left', `${event.pageX + 12}px`)
          .style('top', `${event.pageY + 12}px`)
          .html(`<strong>${name}</strong>`);
        currentPaths.classed('hovered', (pathFeature) => pathFeature === feature);
        const [x, y] = d3.pointer(event, svg.node());
        const [tx, ty] = currentTransform.invert([x, y]);
        const coords = currentProjection ? currentProjection.invert([tx, ty]) : null;
        updateInfoDisplay(coords);
      })
      .on('mouseout', () => {
        hoveredRegion = null;
        tooltip.classed('hidden', true);
        currentPaths.classed('hovered', false);
        updateInfoDisplay(null);
      })
      .on('click', (event, feature) => {
        const name = getName(feature);
        selectedRegion = name;
        updateInfoDisplay(null);
        alert(`You clicked on ${name}.`);
      });

    currentColor.domain(featureNames);
    renderLegend(searchInput.property('value'));
  }).catch((error) => {
    stateLabel.text(`Failed to load India ${views[view].label} map`);
    console.error('GeoJSON load error:', error);
  });
};

// handle window resize: recalc sizes and reload current view to re-fit projection
window.addEventListener('resize', () => {
  const newWidth = container.node().clientWidth;
  const newHeight = container.node().clientHeight;
  if (newWidth === width && newHeight === height) return;
  width = newWidth;
  height = newHeight;
  svg.attr('width', width).attr('height', height).attr('viewBox', `0 0 ${width} ${height}`);
  svg.select('rect').attr('width', width).attr('height', height);
  // reload view to re-fit projection; keep currentView
  loadView(currentView);
});

searchInput.on('input', () => {
  renderLegend(searchInput.property('value'));
});

svg.on('mousemove', (event) => {
  const [x, y] = d3.pointer(event, svg.node());
  const [tx, ty] = currentTransform.invert([x, y]);
  const coords = currentProjection ? currentProjection.invert([tx, ty]) : null;
  updateInfoDisplay(coords);
});

resetButton.on('click', () => {
  resetSearch();
  svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity);
  selectedRegion = null;
  hoveredRegion = null;
  updateInfoDisplay(null);
});

viewToggle.on('click', () => {
  const nextView = currentView === 'district' ? 'state' : 'district';
  resetSearch();
  loadView(nextView);
});

updateToggleLabel();
setupPanelToggles();
loadView(currentView);

const zoom = d3.zoom().scaleExtent([1, 4]).on('zoom', (event) => {
  currentTransform = event.transform;
  mapGroup.attr('transform', event.transform);
  updateInfoDisplay(null);
});

svg.call(zoom);

// --- Gas Filter Button Logic ---

// --- Gas Filter Button Logic ---

const gasFilterButtons = d3.selectAll('.gas-filter-btn');
const coordSearchBtn = d3.select('#coord-search-btn');

/**
 * Handles clicks on the gas filter buttons.
 * Adds the 'active' class to the clicked button and removes it from others.
 */
gasFilterButtons.on('click', function() {
  // 'this' refers to the clicked button element
  const clickedButton = d3.select(this);

  // Deactivate all buttons
  gasFilterButtons.classed('active', false);

  // Activate the one that was clicked
  clickedButton.classed('active', true);
});

// Reset the filter when the "Go" button is clicked
coordSearchBtn.on('click', () => {
  // Simulate getting a result and then resetting the filter
  setTimeout(() => {
    gasFilterButtons.classed('active', false);
    // You can also reset the lat/lon input fields here if you want
    // d3.select('#lat-search').property('value', '');
    // d3.select('#lon-search').property('value', '');
  }, 1000); // Reset after 1 second (1000ms)
});

