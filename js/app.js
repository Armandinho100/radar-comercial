const DEFAULT_LOCATION = {lat:-2.5307, lon:-44.3068, label:'São Luís, MA (posição aproximada)'};
let currentLocation = {...DEFAULT_LOCATION};
let currentResults = [];
let visibleResults = [];
let currentView = 'search';
let selectedPlace = null;
let toastTimer;

document.addEventListener('DOMContentLoaded', () => {
  iniciarMapa(currentLocation);
  atualizarContadores();
  bindEvents();
  renderList([]);
});

function bindEvents() {
  document.getElementById('searchBtn').addEventListener('click', executarBusca);
  document.getElementById('locateBtn').addEventListener('click', usarLocalizacao);
  document.getElementById('filterInput').addEventListener('input', aplicarFiltros);
  document.getElementById('sortSelect').addEventListener('change', aplicarFiltros);
  document.getElementById('exportBtn').addEventListener('click', () => exportarCSV(currentView === 'saved' ? obterSalvos() : visibleResults));
  document.getElementById('navSearch').addEventListener('click', mostrarBusca);
  document.getElementById('navSaved').addEventListener('click', mostrarSalvos);
  document.getElementById('closeDetail').addEventListener('click', fecharDetalhes);
  document.getElementById('detailBackdrop').addEventListener('click', e => { if(e.target.id === 'detailBackdrop') fecharDetalhes(); });
  document.getElementById('saveDetailBtn').addEventListener('click', () => {
    if (!selectedPlace) return;
    const saved = alternarSalvo(selectedPlace);
    atualizarContadores();
    atualizarBotaoSalvar(selectedPlace);
    renderList(currentView === 'saved' ? obterSalvos() : currentResults);
    mostrarToast(saved ? 'Potencial cliente salvo!' : 'Cliente removido dos salvos.');
  });
  document.getElementById('menuToggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
  document.addEventListener('keydown', e => { if(e.key === 'Escape') fecharDetalhes(); });
}

async function executarBusca() {
  const button = document.getElementById('searchBtn');
  const radius = Number(document.getElementById('radius').value);
  const category = document.getElementById('category').value;
  button.disabled = true; button.innerHTML = '<span class="spinner"></span> Buscando...';
  document.getElementById('resultsTitle').textContent = 'Buscando estabelecimentos';
  document.getElementById('resultsSubtitle').textContent = 'Consultando dados públicos do OpenStreetMap';
  renderLoading();
  try {
    currentResults = await buscarEstabelecimentos(currentLocation, radius, category);
    currentView = 'search';
    document.getElementById('pageTitle').textContent = 'Buscar estabelecimentos';
    document.getElementById('resultsTitle').textContent = 'Resultados';
    document.getElementById('resultsSubtitle').textContent = `${currentResults.length} estabelecimento(s) encontrados`;
    document.getElementById('mapCounter').textContent = `${currentResults.length} locais`;
    adicionarMarcadores(currentResults);
    atualizarStats(currentResults);
    aplicarFiltros();
    if (!currentResults.length) mostrarToast('Nenhum local encontrado. Tente aumentar o raio ou mudar a categoria.');
  } catch (error) {
    console.error(error);
    renderErro('Não foi possível concluir a busca. Os servidores públicos podem estar ocupados. Aguarde um pouco e tente novamente.');
    mostrarToast('Falha na consulta. Tente novamente em instantes.');
  } finally {
    button.disabled = false; button.innerHTML = '<span>⌕</span> Buscar negócios';
  }
}

function usarLocalizacao() {
  if (!navigator.geolocation) { mostrarToast('Seu navegador não oferece geolocalização.'); return; }
  const btn = document.getElementById('locateBtn');
  btn.disabled = true;
  navigator.geolocation.getCurrentPosition(position => {
    currentLocation = {lat:position.coords.latitude, lon:position.coords.longitude, label:'Sua localização atual'};
    centralizarMapa(currentLocation.lat, currentLocation.lon, 14);
    document.getElementById('locationNote').textContent = 'Área de busca: sua localização atual. Clique em “Buscar negócios” para pesquisar.';
    btn.disabled = false;
    mostrarToast('Localização atualizada.');
  }, error => {
    btn.disabled = false;
    const msg = error.code === 1 ? 'Permita o acesso à localização nas configurações do navegador.' : 'Não foi possível obter sua localização. Verifique o GPS/conexão.';
    mostrarToast(msg);
  }, {enableHighAccuracy:true, timeout:12000, maximumAge:60000});
}

function aplicarFiltros() {
  const source = currentView === 'saved' ? obterSalvos() : currentResults;
  const term = document.getElementById('filterInput').value.trim().toLocaleLowerCase('pt-BR');
  const sort = document.getElementById('sortSelect').value;
  visibleResults = source.filter(p => [p.name,p.category,p.address].join(' ').toLocaleLowerCase('pt-BR').includes(term));
  visibleResults.sort((a,b) => sort === 'distance' ? (a.distance||0)-(b.distance||0) : a.name.localeCompare(b.name,'pt-BR'));
  renderList(visibleResults);
  if (currentView === 'search') adicionarMarcadores(visibleResults);
}

function renderList(items) {
  const list = document.getElementById('businessList');
  if (!items.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">${currentView === 'saved' ? '☆' : '⌕'}</div><strong>${currentView === 'saved' ? 'Sua lista está vazia' : 'Nenhum resultado para mostrar'}</strong><p>${currentView === 'saved' ? 'Salve estabelecimentos interessantes para montar sua carteira de potenciais clientes.' : 'Faça uma busca ou ajuste os filtros para encontrar negócios.'}</p></div>`;
    return;
  }
  list.innerHTML = items.map(p => {
    const saved = estaSalvo(p.id);
    const site = Boolean(p.website);
    return `<article class="business-item" data-id="${escaparHTML(p.id)}" tabindex="0">
      <div class="business-avatar">${iconeCategoria(p.category)}</div>
      <div class="business-main"><div class="business-title-row"><span class="business-title">${escaparHTML(p.name)}</span><span class="tiny-status ${site?'has-site':''}">${site?'Site cadastrado':'Site não identificado'}</span></div>
      <div class="business-category">${escaparHTML(p.category)}</div><div class="business-meta"><span>⌖ ${(p.distance||0).toFixed(1)} km</span><span>${p.phone?'✆ Telefone':'Telefone indisponível'}</span></div></div>
      <button class="save-mini ${saved?'saved':''}" data-save="${escaparHTML(p.id)}" title="${saved?'Remover dos salvos':'Salvar cliente'}">${saved?'★':'☆'}</button>
    </article>`;
  }).join('');
  list.querySelectorAll('.business-item').forEach(card => {
    const open = () => abrirDetalhes(card.dataset.id);
    card.addEventListener('click', e => { if (!e.target.closest('[data-save]')) open(); });
    card.addEventListener('keydown', e => { if(e.key==='Enter') open(); });
  });
  list.querySelectorAll('[data-save]').forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    const place = encontrarPorId(btn.dataset.save);
    if (!place) return;
    const saved = alternarSalvo(place);
    atualizarContadores();
    btn.textContent = saved ? '★' : '☆';
    btn.classList.toggle('saved', saved);
    mostrarToast(saved ? 'Potencial cliente salvo!' : 'Cliente removido dos salvos.');
    if (currentView === 'saved' && !saved) aplicarFiltros();
  }));
}

function encontrarPorId(id) {
  return currentResults.find(p => p.id === id) || obterSalvos().find(p => p.id === id);
}
function abrirDetalhes(id) {
  const place = encontrarPorId(id);
  if (!place) return;
  selectedPlace = place;
  document.getElementById('detailName').textContent = place.name;
  document.getElementById('detailCategory').textContent = place.category;
  document.getElementById('detailAddress').textContent = place.address;
  const status = document.getElementById('detailSiteStatus');
  status.textContent = place.website ? 'Site cadastrado' : 'Site não identificado';
  status.classList.toggle('confirmed', Boolean(place.website));
  document.getElementById('detailCover').style.backgroundImage = place.image ? `linear-gradient(#14233aaa,#14233aaa),url("${place.image}")` : '';
  const actions = [];
  const wa = linkWhatsApp(place);
  if (wa) actions.push(`<a href="${wa}" target="_blank" rel="noopener">◉ WhatsApp</a>`);
  if (place.phone) actions.push(`<a href="tel:${escaparHTML(telefoneLimpo(place.phone))}">✆ Ligar</a>`);
  if (place.email) actions.push(`<a href="mailto:${escaparHTML(place.email)}">✉ E-mail</a>`);
  document.getElementById('detailActions').innerHTML = actions.join('') || '<span class="subtle-note">Nenhum contato cadastrado na fonte consultada.</span>';
  const fields = [
    ['Telefone',place.phone || 'Não informado'],['WhatsApp',place.whatsapp || (wa ? 'Possível pelo telefone' : 'Não informado')],
    ['Site',place.website || 'Não identificado na base'],['Instagram',place.instagram || 'Não informado'],
    ['Horário',place.openingHours || 'Não informado'],['E-mail',place.email || 'Não informado'],
    ['Distância',`${(place.distance||0).toFixed(2)} km`],['ID OSM',place.id]
  ];
  document.getElementById('detailInfo').innerHTML = fields.map(([k,v])=>`<div class="info-cell"><small>${escaparHTML(k)}</small><strong>${escaparHTML(v)}</strong></div>`).join('');
  const links = [];
  if (place.website) links.push(`<a href="${escaparHTML(linkSite(place.website))}" target="_blank" rel="noopener">Abrir site ↗</a>`);
  if (place.instagram) links.push(`<a href="${escaparHTML(linkInstagram(place.instagram))}" target="_blank" rel="noopener">Instagram ↗</a>`);
  links.push(`<a href="https://www.google.com/search?q=${encodeURIComponent('"'+place.name+'" '+place.address)}" target="_blank" rel="noopener">Pesquisar empresa ↗</a>`);
  links.push(`<a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(place.name+' '+place.address)}" target="_blank" rel="noopener">Buscar fotos ↗</a>`);
  document.getElementById('digitalLinks').innerHTML = links.join('');
  document.getElementById('mapsLink').href = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lon}`;
  atualizarBotaoSalvar(place);
  document.getElementById('detailBackdrop').classList.add('open');
}
function atualizarBotaoSalvar(place) {
  const saved = estaSalvo(place.id);
  document.getElementById('saveDetailBtn').textContent = saved ? '★ Remover dos salvos' : '☆ Salvar potencial cliente';
}
function fecharDetalhes() { document.getElementById('detailBackdrop').classList.remove('open'); }
function mostrarBusca() {
  currentView = 'search';
  document.getElementById('pageTitle').textContent = 'Buscar estabelecimentos';
  document.getElementById('resultsTitle').textContent = 'Resultados';
  document.getElementById('resultsSubtitle').textContent = `${currentResults.length} estabelecimento(s) encontrados`;
  document.getElementById('navSearch').classList.add('active');
  document.getElementById('navSaved').classList.remove('active');
  document.getElementById('filterInput').value = '';
  aplicarFiltros();
  document.getElementById('sidebar').classList.remove('open');
}
function mostrarSalvos() {
  currentView = 'saved';
  document.getElementById('pageTitle').textContent = 'Clientes salvos';
  document.getElementById('resultsTitle').textContent = 'Sua carteira de oportunidades';
  document.getElementById('resultsSubtitle').textContent = `${obterSalvos().length} potencial(is) cliente(s)`;
  document.getElementById('navSaved').classList.add('active');
  document.getElementById('navSearch').classList.remove('active');
  document.getElementById('filterInput').value = '';
  aplicarFiltros();
  document.getElementById('sidebar').classList.remove('open');
}
function atualizarContadores() {
  const saved = obterSalvos().length;
  document.getElementById('statSaved').textContent = saved;
  document.getElementById('savedNavCount').textContent = saved;
}
function atualizarStats(items) {
  document.getElementById('statFound').textContent = items.length;
  document.getElementById('statWeb').textContent = items.filter(p=>p.website).length;
  document.getElementById('statPhone').textContent = items.filter(p=>p.phone || p.whatsapp).length;
  atualizarContadores();
}
function renderLoading() {
  document.getElementById('businessList').innerHTML = '<div class="empty-state"><div class="empty-icon">◌</div><strong>Procurando estabelecimentos...</strong><p>A consulta pode levar alguns segundos, dependendo do raio e da disponibilidade dos servidores.</p></div>';
}
function renderErro(message) {
  document.getElementById('businessList').innerHTML = `<div class="empty-state"><div class="empty-icon">!</div><strong>Busca temporariamente indisponível</strong><p>${escaparHTML(message)}</p></div>`;
}
function mostrarToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>toast.classList.remove('show'),3000);
}
function iconeCategoria(category) {
  const c = category.toLowerCase();
  if(c.includes('restaurante')||c.includes('lanchonete')||c.includes('padaria')) return '♨';
  if(c.includes('beleza')||c.includes('salão')||c.includes('cabeleireiro')) return '✂';
  if(c.includes('clínica')||c.includes('farmácia')||c.includes('dentista')) return '✚';
  if(c.includes('oficina')||c.includes('automotivo')) return '⚙';
  if(c.includes('hotel')||c.includes('pousada')) return '⌂';
  return '▣';
}
