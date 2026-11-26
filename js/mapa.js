let map;
let markersLayer;
function iniciarMapa(center = {lat:-2.5307, lon:-44.3068}) {
  map = L.map('map', {zoomControl:true}).setView([center.lat, center.lon], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
  }).addTo(map);
  markersLayer = L.layerGroup().addTo(map);
}
function limparMarcadores() { if (markersLayer) markersLayer.clearLayers(); }
function adicionarMarcadores(items) {
  limparMarcadores();
  const bounds = [];
  items.forEach(place => {
    const marker = L.marker([place.lat, place.lon]).addTo(markersLayer);
    marker.bindPopup(`<strong>${escaparHTML(place.name)}</strong><br>${escaparHTML(place.category)}<br><small>${place.distance.toFixed(1)} km do ponto de busca</small>`);
    marker.on('click', () => abrirDetalhes(place.id));
    bounds.push([place.lat, place.lon]);
  });
  if (bounds.length) map.fitBounds(bounds, {padding:[28,28], maxZoom:15});
}
function centralizarMapa(lat, lon, zoom=14) { map.setView([lat,lon], zoom); }
function escaparHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
