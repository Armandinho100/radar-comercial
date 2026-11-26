async function buscarEstabelecimentos({lat, lon}, radius, category) {
  const query = montarConsulta(category, radius, lat, lon);
  const elements = await consultarOverpass(query);
  const unique = new Map();
  elements.forEach(element => {
    const place = normalizarEstabelecimento(element, {lat, lon});
    if (!place) return;
    const key = place.name.toLowerCase() + '|' + place.lat.toFixed(5) + '|' + place.lon.toFixed(5);
    if (!unique.has(key)) unique.set(key, place);
  });
  return [...unique.values()].sort((a,b) => a.distance - b.distance);
}
