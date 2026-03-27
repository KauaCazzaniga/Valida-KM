# ValidaKM — Auditoria de Reembolso por KM

Aplicação web para validar reembolsos de deslocamento. O técnico informa origem, destino e KM rodado, o sistema calcula a distância real via Google Routes API e decide o status automaticamente.

## Visão Geral
- Frontend em HTML, CSS e JS puros.
- Backend em Node.js com API REST.
- MongoDB para persistência.
- Integração com Google Routes API e Google Maps/Places.

## Fluxo de Validação
1. Técnico informa nome, matrícula, origem, destino e KM informado.
2. Backend calcula o KM real via Google Routes API.
3. Diferença percentual é calculada.
4. Se diferença > 20% acima do informado, status vai para **AUDITORIA**.
5. Caso contrário, **APROVADO** (ou **REJEITADO**, conforme regras futuras).

## Requisitos
- Node.js 18+ (recomendado 20+)
- MongoDB (local ou Atlas)
- Chaves de API do Google:
  - Routes API
  - Maps JavaScript API
  - Places API

## Configuração de Ambiente
Crie um arquivo `.env` com as variáveis abaixo:
```
MONGODB_URI=
GOOGLE_ROUTES_API_KEY=
GOOGLE_MAPS_BROWSER_KEY=
```

Observações:
- `GOOGLE_ROUTES_API_KEY` é usado no backend para cálculo de rotas.
- `GOOGLE_MAPS_BROWSER_KEY` é usado no frontend para Autocomplete.

## Instalação
```
npm install
```

## Executar (Desenvolvimento)
```
npm run dev
```

Abra o frontend:
- `index.html` no navegador

Se o backend estiver em outra porta/host, defina no console do navegador:
```
localStorage.setItem('API_BASE', 'http://localhost:3000')
```

## Estrutura de Pastas (resumo)
- `index.html` — página principal.
- `styles.css` — estilos.
- `app.js` — lógica do frontend.
- `server.js` — inicialização do servidor.
- `routesService.js` — integração com Google Routes.
- `trips.js` — rotas da API.
- `Trip.js` — model do MongoDB.
- `db.js` — conexão com banco.

## Endpoints da API
### `POST /api/trips`
Cria uma viagem e retorna o status calculado.

Exemplo de body:
```
{
  "technicianName": "João Silva",
  "technicianId": "TEC-001",
  "originAddress": "Rua A, 100, São Paulo",
  "destinationAddress": "Rua B, 200, São Paulo",
  "originPlaceId": "",
  "destinationPlaceId": "",
  "kmInformed": 12.5,
  "notes": "Desvio por obra"
}
```

### `GET /api/trips?status=APROVADO&limit=50`
Lista viagens por status (opcional) e limite.

### `GET /api/trips/stats`
Retorna estatísticas agregadas.

### `GET /api/config`
Retorna `googleMapsBrowserKey` para o frontend.

## Regras de Cálculo
- Diferença percentual = `((kmCalculado - kmInformado) / kmInformado) * 100`.
- Se > 20%: **AUDITORIA**.
- Caso contrário: **APROVADO**.

## Possíveis Extensões
- Painel de auditoria com aprovação/reprovação manual.
- Regras por centro de custo.
- Upload de comprovantes.
- Log de histórico e trilha de auditoria.

## Licença
Defina conforme sua necessidade.
