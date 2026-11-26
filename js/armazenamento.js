const STORAGE_KEY = 'radar-comercial-leads-v1';
function obterSalvos() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch { return []; }
}
function salvarLista(lista) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
}
function estaSalvo(id) { return obterSalvos().some(item => item.id === id); }
function alternarSalvo(place) {
  const list = obterSalvos();
  const exists = list.some(item => item.id === place.id);
  const updated = exists ? list.filter(item => item.id !== place.id) : [...list, {...place, savedAt: new Date().toISOString()}];
  salvarLista(updated);
  return !exists;
}
function exportarCSV(items) {
  if (!items.length) { mostrarToast('Não há clientes para exportar.'); return; }
  const headers = ['Nome','Categoria','Telefone','WhatsApp','Site','Instagram','Endereço','Distância (km)','Latitude','Longitude','ID OpenStreetMap'];
  const rows = items.map(p => [
    p.name, p.category, p.phone, p.whatsapp, p.website, p.instagram, p.address,
    Number(p.distance || 0).toFixed(2), p.lat, p.lon, p.id
  ]);
  const csv = [headers, ...rows].map(row => row.map(value => `"${String(value ?? '').replaceAll('"','""')}"`).join(';')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'radar-comercial-clientes.csv'; a.click();
  URL.revokeObjectURL(url);
  mostrarToast('Arquivo CSV exportado.');
}
