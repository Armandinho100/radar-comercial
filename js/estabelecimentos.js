// Categorias e consultas Overpass. A API retorna somente informações cadastradas no OpenStreetMap.
const CATEGORIAS = {
  all: ['node["shop"](around:{radius},{lat},{lon});','way["shop"](around:{radius},{lat},{lon});','node["amenity"~"restaurant|cafe|fast_food|bar|pub|bank|pharmacy|clinic|doctors|dentist|school|fuel"](around:{radius},{lat},{lon});','way["amenity"~"restaurant|cafe|fast_food|bar|pub|bank|pharmacy|clinic|doctors|dentist|school|fuel"](around:{radius},{lat},{lon});','node["office"](around:{radius},{lat},{lon});','way["office"](around:{radius},{lat},{lon});'],
  restaurant: ['node["amenity"~"restaurant|cafe|fast_food|bar|pub"](around:{radius},{lat},{lon});','way["amenity"~"restaurant|cafe|fast_food|bar|pub"](around:{radius},{lat},{lon});'],
  shop: ['node["shop"](around:{radius},{lat},{lon});','way["shop"](around:{radius},{lat},{lon});'],
  beauty: ['node["shop"~"beauty|hairdresser|cosmetics"](around:{radius},{lat},{lon});','way["shop"~"beauty|hairdresser|cosmetics"](around:{radius},{lat},{lon});','node["craft"="hairdresser"](around:{radius},{lat},{lon});','node["amenity"="美容"](around:{radius},{lat},{lon});'],
  health: ['node["amenity"~"clinic|doctors|dentist|pharmacy|hospital|veterinary"](around:{radius},{lat},{lon});','way["amenity"~"clinic|doctors|dentist|pharmacy|hospital|veterinary"](around:{radius},{lat},{lon});'],
  car: ['node["shop"~"car|car_repair|motorcycle|tyres"](around:{radius},{lat},{lon});','way["shop"~"car|car_repair|motorcycle|tyres"](around:{radius},{lat},{lon});','node["amenity"="car_wash"](around:{radius},{lat},{lon});','way["amenity"="car_wash"](around:{radius},{lat},{lon});'],
  food: ['node["shop"~"supermarket|convenience|bakery|butcher|greengrocer|beverages"](around:{radius},{lat},{lon});','way["shop"~"supermarket|convenience|bakery|butcher|greengrocer|beverages"](around:{radius},{lat},{lon});'],
  professional: ['node["office"](around:{radius},{lat},{lon});','way["office"](around:{radius},{lat},{lon});','node["craft"](around:{radius},{lat},{lon});','way["craft"](around:{radius},{lat},{lon});'],
  hotel: ['node["tourism"~"hotel|guest_house|hostel|motel"](around:{radius},{lat},{lon});','way["tourism"~"hotel|guest_house|hostel|motel"](around:{radius},{lat},{lon});']
};

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter'
];

function montarConsulta(category, radius, lat, lon) {
  const parts = CATEGORIAS[category] || CATEGORIAS.all;
  const body = parts.map(p => p.replaceAll('{radius}', radius).replaceAll('{lat}', lat).replaceAll('{lon}', lon)).join('');
  return `[out:json][timeout:35];(${body});out center tags;`;
}

async function consultarOverpass(query) {
  let lastError;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'},
        body: 'data=' + encodeURIComponent(query),
        signal: controller.signal
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`Servidor respondeu ${response.status}`);
      const data = await response.json();
      return data.elements || [];
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('Não foi possível consultar os servidores.');
}

function categoriaLegivel(tags = {}) {
  const v = tags.shop || tags.amenity || tags.office || tags.craft || tags.tourism || 'Estabelecimento';
  const map = {
    restaurant:'Restaurante', cafe:'Cafeteria', fast_food:'Lanchonete', bar:'Bar', pub:'Pub',
    supermarket:'Supermercado', convenience:'Loja de conveniência', clothes:'Loja de roupas',
    hairdresser:'Cabeleireiro / salão', beauty:'Beleza', pharmacy:'Farmácia', clinic:'Clínica',
    doctors:'Consultório médico', dentist:'Dentista', car_repair:'Oficina mecânica',
    car:'Loja automotiva', bakery:'Padaria', hotel:'Hotel', guest_house:'Pousada',
    bank:'Banco', fuel:'Posto de combustível', electronics:'Loja de eletrônicos',
    shoes:'Loja de calçados', furniture:'Loja de móveis', optician:'Ótica',
    florist:'Floricultura', gift:'Loja de presentes', books:'Livraria',
    company:'Empresa', lawyer:'Escritório jurídico', estate_agent:'Imobiliária'
  };
  return map[v] || v.replaceAll('_',' ').replace(/\b\w/g, c => c.toUpperCase());
}

function normalizarEstabelecimento(element, origin) {
  const tags = element.tags || {};
  const lat = element.lat ?? element.center?.lat;
  const lon = element.lon ?? element.center?.lon;
  if (lat == null || lon == null) return null;
  const name = tags.name || tags.brand || tags.operator || tags['name:pt'] || 'Estabelecimento sem nome';
  const phone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '';
  const website = tags.website || tags['contact:website'] || '';
  const instagram = tags['contact:instagram'] || tags.instagram || '';
  const whatsapp = tags['contact:whatsapp'] || '';
  const addressParts = [tags['addr:street'], tags['addr:housenumber'], tags['addr:suburb'], tags['addr:city']].filter(Boolean);
  const address = addressParts.join(', ') || tags['addr:full'] || 'Endereço não informado na base';
  const distance = distanciaKm(origin.lat, origin.lon, lat, lon);
  return {
    id: `${element.type}-${element.id}`, osmId: element.id, type: element.type,
    name, category: categoriaLegivel(tags), tags, lat, lon, phone, website, instagram, whatsapp,
    address, distance, openingHours: tags.opening_hours || '', description: tags.description || tags.note || '',
    image: tags.image || tags['image:0'] || '', email: tags.email || tags['contact:email'] || '',
    saved: false
  };
}

function distanciaKm(lat1, lon1, lat2, lon2) {
  const rad = n => n * Math.PI / 180;
  const dLat = rad(lat2-lat1), dLon = rad(lon2-lon1);
  const a = Math.sin(dLat/2)**2 + Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function telefoneLimpo(phone) { return String(phone || '').replace(/[^\d+]/g, ''); }
function linkWhatsApp(place) {
  const raw = place.whatsapp || place.phone;
  if (!raw) return '';
  let digits = telefoneLimpo(raw).replace(/\D/g, '');
  if (digits.length >= 10 && !digits.startsWith('55')) digits = '55' + digits;
  return digits.length >= 10 ? `https://wa.me/${digits}` : '';
}
function linkInstagram(value) {
  if (!value) return '';
  const v = value.trim();
  return v.startsWith('http') ? v : `https://instagram.com/${v.replace(/^@/,'')}`;
}
function linkSite(value) {
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}
