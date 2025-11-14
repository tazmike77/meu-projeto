# Shelly Backend - Node.js API

Backend completo em Node.js para comunicação com dispositivos Shelly na rede local.

## Funcionalidades

### API REST
- **GET** `/api/devices` - Lista todos os dispositivos Shelly descobertos
- **GET** `/api/devices/:id` - Informações detalhadas de um dispositivo
- **GET** `/api/devices/:id/status` - Status completo do dispositivo
- **POST** `/api/devices/:id/relay/:relay/on` - Liga um relé
- **POST** `/api/devices/:id/relay/:relay/off` - Desliga um relé
- **POST** `/api/devices/:id/relay/:relay/toggle` - Alterna estado de um relé
- **GET** `/api/devices/:id/temperature` - Leitura de temperatura
- **GET** `/api/devices/:id/temperature/history` - Histórico de temperatura
- **GET** `/api/devices/:id/power` - Consumo de energia
- **GET** `/api/devices/:id/power/history` - Histórico de energia
- **POST** `/api/devices/discover` - Força nova descoberta de dispositivos
- **GET** `/health` - Health check do servidor

### WebSocket (Tempo Real)
Conecte-se em `ws://localhost:3001/ws` para receber atualizações em tempo real:

**Eventos enviados pelo servidor:**
- `connected` - Confirmação de conexão
- `status` - Atualização de status de dispositivo
- `temperature` - Atualização de temperatura
- `power` - Atualização de energia
- `device_discovered` - Novo dispositivo descoberto
- `device_disconnected` - Dispositivo desconectado

**Mensagens que podem ser enviadas ao servidor:**
```json
{
  "type": "subscribe",
  "devices": ["device_id_1", "device_id_2"]
}
```

```json
{
  "type": "unsubscribe"
}
```

```json
{
  "type": "ping"
}
```

### Descoberta de Dispositivos
- **mDNS/Bonjour**: Descoberta automática de dispositivos Shelly que se anunciam na rede
- **Network Scan**: Varredura da rede configurada (10.1.100.0/24) a cada 5 minutos
- Suporte para Shelly Gen1 e Gen2

### Polling Inteligente
- **Status geral**: A cada 10 segundos
- **Temperatura**: A cada 30 segundos
- **Energia**: A cada 5 segundos

### Cache de Dados
- Status: TTL de 10 segundos
- Temperatura: TTL de 30 segundos
- Energia: TTL de 5 segundos
- Histórico: Últimas 100 leituras por dispositivo

## Requisitos

- Node.js 18+
- Rede 10.1.100.0/24 com dispositivos Shelly
- Docker e Docker Compose (opcional)

## Instalação

### Com Docker (Recomendado)

```bash
# Build e iniciar todos os serviços
docker-compose up -d

# Ver logs
docker-compose logs -f shelly-backend

# Parar serviços
docker-compose down
```

### Sem Docker

```bash
# Instalar dependências
cd backend
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Edite .env conforme necessário

# Iniciar servidor
npm start

# Ou em modo desenvolvimento
npm run dev
```

## Configuração

Edite o arquivo `.env`:

```env
NODE_ENV=production
PORT=3001
LOG_LEVEL=info
NETWORK_PREFIX=10.1.100
CORS_ORIGIN=*
```

### Variáveis de Ambiente

- `NODE_ENV` - Ambiente de execução (production, development)
- `PORT` - Porta do servidor (padrão: 3001)
- `LOG_LEVEL` - Nível de log (debug, info, warn, error)
- `NETWORK_PREFIX` - Prefixo da rede (ex: 10.1.100 para 10.1.100.0/24)
- `CORS_ORIGIN` - Origens permitidas para CORS

## Arquitetura

```
backend/
├── src/
│   ├── controllers/        # Controladores da API
│   │   └── devices.controller.js
│   ├── routes/             # Definição de rotas
│   │   └── api.routes.js
│   ├── services/           # Serviços principais
│   │   ├── shelly-client.js    # Cliente HTTP para Shelly
│   │   ├── discovery.js        # Descoberta de dispositivos
│   │   ├── polling.js          # Polling inteligente
│   │   ├── cache.js            # Cache de dados
│   │   └── websocket.js        # Servidor WebSocket
│   ├── middleware/         # Middlewares Express
│   │   └── errorHandler.js
│   ├── utils/              # Utilitários
│   │   └── logger.js
│   └── server.js           # Ponto de entrada
├── Dockerfile
├── package.json
└── README.md
```

## Uso da API

### Exemplos com curl

**Listar dispositivos:**
```bash
curl http://localhost:3001/api/devices
```

**Obter status de um dispositivo:**
```bash
curl http://localhost:3001/api/devices/DEVICE_ID/status
```

**Ligar relé 0:**
```bash
curl -X POST http://localhost:3001/api/devices/DEVICE_ID/relay/0/on
```

**Desligar relé 0:**
```bash
curl -X POST http://localhost:3001/api/devices/DEVICE_ID/relay/0/off
```

**Obter temperatura:**
```bash
curl http://localhost:3001/api/devices/DEVICE_ID/temperature
```

**Obter consumo de energia:**
```bash
curl http://localhost:3001/api/devices/DEVICE_ID/power
```

**Health check:**
```bash
curl http://localhost:3001/health
```

### Exemplo de resposta

```json
{
  "success": true,
  "count": 2,
  "devices": [
    {
      "id": "shellyplus1-a4cf12345678",
      "name": "Shelly Plus 1",
      "model": "SNSW-001P16EU",
      "ip": "10.1.100.50",
      "mac": "A4:CF:12:34:56:78",
      "generation": "gen2",
      "fw_version": "1.0.0",
      "lastSeen": "2025-01-12T15:30:00.000Z",
      "discovered": "2025-01-12T15:00:00.000Z"
    }
  ]
}
```

## WebSocket Client Example (JavaScript)

```javascript
const ws = new WebSocket('ws://localhost:3001/ws');

ws.onopen = () => {
  console.log('Conectado ao WebSocket');

  // Subscrever a dispositivos específicos
  ws.send(JSON.stringify({
    type: 'subscribe',
    devices: ['shellyplus1-a4cf12345678']
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('Evento:', message.event);
  console.log('Dados:', message.data);

  switch(message.event) {
    case 'temperature':
      console.log(`Temperatura: ${message.data.temperature.temperature}°C`);
      break;
    case 'power':
      console.log(`Potência: ${message.data.power.power}W`);
      break;
    case 'status':
      console.log('Status atualizado:', message.data.status);
      break;
  }
};

ws.onerror = (error) => {
  console.error('Erro WebSocket:', error);
};

ws.onclose = () => {
  console.log('Desconectado do WebSocket');
};
```

## Dispositivos Shelly Suportados

### Gen1 (CoIoT)
- Shelly 1
- Shelly 1PM
- Shelly 2.5
- Shelly Plug
- Shelly EM
- Shelly H&T
- Shelly Flood
- E outros

### Gen2 (RPC API)
- Shelly Plus 1
- Shelly Plus 1PM
- Shelly Plus 2PM
- Shelly Plus Plug
- Shelly Pro 1
- Shelly Pro 2
- Shelly Pro 4PM
- E outros

## Logs

Os logs são enviados para stdout e incluem:
- Descoberta de dispositivos
- Polling de dados
- Requisições HTTP
- Erros e warnings

Níveis de log: `debug`, `info`, `warn`, `error`

## Troubleshooting

### Dispositivos não são descobertos

1. Verifique se os dispositivos estão na rede `10.1.100.0/24`
2. Verifique se o backend tem acesso à rede (use `network_mode: host` no Docker)
3. Verifique se os dispositivos Shelly estão online e acessíveis
4. Force uma nova descoberta: `POST /api/devices/discover`

### Erros de timeout

- Aumente o timeout em `src/services/shelly-client.js`
- Verifique a latência de rede

### WebSocket não conecta

- Verifique se a porta 3001 está acessível
- Verifique configuração de CORS se estiver acessando de outro domínio
- Use `ws://` (não `wss://`) para conexões locais sem TLS

## Performance

- Suporta dezenas de dispositivos simultaneamente
- Polling não bloqueante com Promise.allSettled
- Cache inteligente reduz requisições desnecessárias
- WebSocket com ping/pong para detectar conexões mortas

## Segurança

- Helmet.js para headers de segurança HTTP
- CORS configurável
- Rate limiting pode ser adicionado se necessário
- Não expõe credenciais ou informações sensíveis

## Integração com outros serviços

### InfluxDB
Os dados podem ser facilmente enviados para InfluxDB para armazenamento histórico:

```javascript
// Exemplo de integração (adicionar ao polling.js)
const { InfluxDB, Point } = require('@influxdata/influxdb-client');

const writeApi = new InfluxDB({url: 'http://localhost:8086', token: 'your-token'})
  .getWriteApi('aquarios', 'sensores');

// No callback do polling
const point = new Point('temperature')
  .tag('device', deviceId)
  .floatField('value', temperature)
  .timestamp(new Date());

writeApi.writePoint(point);
```

### MQTT
Publicar dados no Mosquitto:

```javascript
// Exemplo de integração
const mqtt = require('mqtt');
const client = mqtt.connect('mqtt://localhost:1883');

// No callback do polling
client.publish(`shelly/${deviceId}/temperature`, JSON.stringify({
  temperature: data.temperature,
  timestamp: new Date()
}));
```

## Contribuindo

Contribuições são bem-vindas! Áreas de melhoria:

- Adicionar autenticação/autorização
- Suporte para mais modelos de dispositivos Shelly
- Interface web de administração
- Persistência de dados em banco de dados
- Rate limiting
- Testes unitários e de integração

## Licença

MIT

## Suporte

Para problemas ou dúvidas, consulte a documentação oficial do Shelly:
- Gen1: https://shelly-api-docs.shelly.cloud/gen1/
- Gen2: https://shelly-api-docs.shelly.cloud/gen2/
