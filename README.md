# Radar Comercial — versão 1.0

Aplicativo web gratuito para pesquisar estabelecimentos próximos usando dados do OpenStreetMap / Overpass API.

## Como executar
1. Extraia a pasta `radar-comercial`.
2. Abra `index.html` no navegador. Se a consulta falhar ao abrir diretamente, execute um servidor local:
   - VS Code: extensão Live Server → botão "Go Live".
   - Python instalado: dentro da pasta, execute `python -m http.server 5500` e acesse `http://localhost:5500`.
3. Clique em **Usar minha localização** e permita o acesso, ou mantenha a área inicial aproximada de São Luís.
4. Escolha categoria e raio e clique em **Buscar negócios**.

## Recursos
- Busca por categoria e raio via Overpass API.
- Mapa Leaflet com tiles OpenStreetMap.
- Ficha com dados disponíveis no OpenStreetMap.
- Atalhos para WhatsApp/telefone/site/Instagram quando cadastrados.
- Links de pesquisa na web e busca de imagens.
- Salvar potenciais clientes no LocalStorage.
- Exportar lista para CSV.

## Limitações importantes
- Não existe garantia de encontrar todos os estabelecimentos. O resultado depende do que foi cadastrado no OpenStreetMap.
- Site/telefone/Instagram ausentes significam **não identificados na base consultada**, não que a empresa não possua esses canais.
- WhatsApp é montado a partir do telefone disponível quando parece haver um número válido; confirme antes de abordar.
- Fotos são exibidas apenas quando há URL de imagem cadastrada. O botão de pesquisa de fotos abre resultados externos; o app não baixa imagens automaticamente.
- Overpass é um serviço público com limites de uso e pode ficar lento ou indisponível. Evite buscas repetidas em raios grandes.
- Os dados ficam no navegador deste dispositivo (LocalStorage). Limpar dados do navegador pode apagá-los.
- Para publicar, GitHub Pages ou Vercel podem hospedar os arquivos estáticos gratuitamente. Não há backend nem sincronização entre dispositivos nesta versão.

## Tecnologias
HTML, CSS, JavaScript, Leaflet, OpenStreetMap, Overpass API e LocalStorage.
