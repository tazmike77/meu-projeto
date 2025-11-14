# Arquitetura do Backend Shelly

## Visão Geral

O backend é construído em Node.js com Express e fornece uma API REST completa e WebSocket para comunicação em tempo real com dispositivos Shelly na rede local.

## Diagrama de Componentes

```
┌─────────────────────────────────────────────────────────────┐
│                     Cliente (Frontend)                       │
│              (Browser, Node-RED, Mobile App)                 │
└───────────────┬─────────────────────┬───────────────────────┘
                │                     │
        REST API│                     │WebSocket
                │                     │(Tempo Real)
┌───────────────▼─────────────────────▼───────────────────────┐
│                                                               │
│                    Express Server + WS                        │
│                      (server.js)                              │
│                                                               │
└───────────┬───────────────────────────────────┬─────────────┘
            │                                   │
            │                                   │
┌───────────▼─────────────┐         ┌──────────▼─────────────┐
│   REST API Routes        │         │  WebSocket Service     │
│   (api.routes.js)        │         │  (websocket.js)        │
└───────────┬─────────────┘         └──────────┬─────────────┘
            │                                   │
            │                                   │
┌───────────▼─────────────┐                    │
│  Devices Controller      │                    │
│ (devices.controller.js)  │                    │
└───────────┬─────────────┘                    │
            │                                   │
            └───────────┬───────────────────────┘
                        │
            ┌───────────▼─────────────┐
            │   Serviços Principais    │
            │                          │
            │  ┌─────────────────┐    │
            │  │ Discovery       │────┼──► mDNS + Network Scan
            │  │ (discovery.js)  │    │
            │  └─────────────────┘    │
            │                          │
            │  ┌─────────────────┐    │
            │  │ Polling         │────┼──► Coleta Periódica
            │  │ (polling.js)    │    │    (30s temp, 5s power)
            │  └─────────────────┘    │
            │                          │
            │  ┌─────────────────┐    │
            │  │ Cache           │────┼──► NodeCache (TTL)
            │  │ (cache.js)      │    │
            │  └─────────────────┘    │
            │                          │
            │  ┌─────────────────┐    │
            │  │ Shelly Client   │────┼──► HTTP Client
            │  │(shelly-client.js)│   │    (Gen1 + Gen2)
            │  └─────────────────┘    │
            │                          │
            └──────────┬───────────────┘
                       │
                       │ HTTP API Calls
                       │
        ┌──────────────▼──────────────┐
        │   Dispositivos Shelly        │
        │   (10.1.100.0/24)           │
        │                              │
        │  • Shelly 1/1PM             │
        │  • Shelly Plus 1/1PM        │
        │  • Shelly 2.5               │
        │  • Shelly Plus 2PM          │
        │  • Shelly Plug/EM           │
        │  • Etc...                   │
        └─────────────────────────────┘
```

## Estrutura de Diretórios

```
backend/
├── src/
│   ├── server.js                    # Ponto de entrada principal
│   ├── controllers/                 # Controladores da API
│   │   └── devices.controller.js    # Lógica de negócio dos dispositivos
│   ├── routes/                      # Definição de rotas
│   │   └── api.routes.js            # Rotas REST da API
│   ├── services/                    # Serviços core
│   │   ├── shelly-client.js         # Cliente HTTP para Shelly API
│   │   ├── discovery.js             # Descoberta de dispositivos
│   │   ├── polling.js               # Polling periódico
│   │   ├── cache.js                 # Cache de dados
│   │   └── websocket.js             # Servidor WebSocket
│   ├── middleware/                  # Middlewares Express
│   │   └── errorHandler.js          # Tratamento de erros
│   └── utils/                       # Utilitários
│       └── logger.js                # Logger Winston
├── examples/                        # Exemplos de uso
│   ├── websocket-client.html        # Cliente WebSocket Web
│   └── test-api.sh                  # Script de testes
├── Dockerfile                       # Imagem Docker
├── package.json                     # Dependências
├── .env.example                     # Variáveis de ambiente
├── README.md                        # Documentação completa
├── QUICKSTART.md                    # Guia rápido
└── ARCHITECTURE.md                  # Este arquivo
```

## Componentes Principais

### 1. Server (server.js)

**Responsabilidade**: Inicialização e orquestração de todos os serviços.

**Funcionalidades**:
- Configuração do Express com middlewares (CORS, Helmet, Compression)
- Criação do servidor HTTP
- Inicialização do WebSocket
- Startup dos serviços (Discovery, Polling)
- Graceful shutdown (SIGTERM/SIGINT)
- Health check endpoint

**Lifecycle**:
1. Setup middlewares e rotas
2. Criar servidor HTTP
3. Inicializar WebSocket
4. Iniciar Discovery Service
5. Aguardar descoberta inicial (3s)
6. Iniciar Polling Service
7. Listen na porta configurada

### 2. Discovery Service (discovery.js)

**Responsabilidade**: Descoberta e gerenciamento de dispositivos Shelly na rede.

**Estratégias de Descoberta**:
1. **mDNS (Bonjour)**: Escuta anúncios mDNS de dispositivos Shelly
2. **Network Scan**: Varre a rede 10.1.100.0/24 buscando endpoints Shelly

**Características**:
- Scan inicial ao iniciar
- Scan periódico a cada 5 minutos
- Mantém registro de todos os dispositivos descobertos
- Timestamp de última comunicação
- Limpeza automática de dispositivos inativos (30 min)
- Suporte para Gen1 e Gen2

**Estrutura de Dados**:
```javascript
{
  id: "shellyplus1-a4cf12345678",
  name: "Shelly Plus 1",
  model: "SNSW-001P16EU",
  ip: "10.1.100.50",
  mac: "A4:CF:12:34:56:78",
  generation: "gen2",
  fw_version: "1.0.0",
  lastSeen: Date,
  discovered: Date
}
```

### 3. Shelly Client (shelly-client.js)

**Responsabilidade**: Comunicação HTTP com dispositivos Shelly (Gen1 e Gen2).

**APIs Suportadas**:
- **Gen1 (CoIoT)**: `/shelly`, `/status`, `/relay/:id`
- **Gen2 (RPC)**: `/rpc/Shelly.*`, `/rpc/Switch.*`, `/rpc/Temperature.*`

**Métodos Principais**:
- `detectGeneration(ip)`: Detecta se é Gen1 ou Gen2
- `getDeviceInfo(ip)`: Informações do dispositivo
- `getStatus(ip, gen)`: Status completo
- `setRelay(ip, gen, relay, state)`: Controla relé
- `getTemperature(ip, gen, sensor)`: Leitura de temperatura
- `getPower(ip, gen, meter)`: Dados de energia

**Normalização**:
- Normaliza respostas Gen1 e Gen2 para formato comum
- Abstrai diferenças de API entre gerações

### 4. Polling Service (polling.js)

**Responsabilidade**: Coleta periódica de dados dos dispositivos.

**Intervalos Configurados**:
- **Status**: 10 segundos
- **Temperatura**: 30 segundos
- **Energia**: 5 segundos

**Fluxo de Operação**:
```
1. Timer dispara
2. Obtém lista de dispositivos do Discovery
3. Faz requisição paralela (Promise.allSettled)
4. Armazena dados no Cache
5. Notifica clientes WebSocket
6. Repete no próximo intervalo
```

**Características**:
- Polling não-bloqueante
- Continua mesmo se alguns dispositivos falharem
- Callback para WebSocket integrado
- Força polling sob demanda via API

### 5. Cache Service (cache.js)

**Responsabilidade**: Cache de dados recentes com TTL diferenciado.

**Caches Separados**:
- **Status**: TTL 10s (NodeCache)
- **Temperatura**: TTL 30s (NodeCache)
- **Energia**: TTL 5s (NodeCache)
- **Histórico**: Últimas 100 leituras (Map)

**Benefícios**:
- Reduz requisições desnecessárias aos dispositivos
- Resposta rápida da API
- Histórico em memória para gráficos

**Estrutura de Keys**:
```
status:DEVICE_ID
temp:DEVICE_ID
power:DEVICE_ID
DEVICE_ID:temperature (history)
DEVICE_ID:power (history)
```

### 6. WebSocket Service (websocket.js)

**Responsabilidade**: Comunicação em tempo real com clientes.

**Eventos Emitidos**:
- `connected`: Confirmação de conexão
- `status`: Atualização de status
- `temperature`: Atualização de temperatura
- `power`: Atualização de energia
- `device_discovered`: Novo dispositivo
- `device_disconnected`: Dispositivo offline

**Mensagens Recebidas**:
- `ping`: Teste de conexão
- `subscribe`: Filtrar eventos por dispositivos
- `unsubscribe`: Cancelar filtro

**Características**:
- Ping/Pong heartbeat (30s)
- Suporte a subscrição seletiva
- Broadcast eficiente
- Detecção de conexões mortas

**Formato de Mensagem**:
```javascript
{
  event: "temperature",
  data: {
    deviceId: "...",
    deviceName: "...",
    temperature: { ... }
  },
  timestamp: "2025-01-12T15:30:00.000Z"
}
```

### 7. Devices Controller (devices.controller.js)

**Responsabilidade**: Lógica de negócio e orquestração de serviços.

**Principais Endpoints**:
- `listDevices()`: Lista com Discovery
- `getDeviceStatus()`: Cache → Shelly Client
- `turnRelayOn/Off()`: Shelly Client → Polling Refresh
- `getTemperature()`: Cache → Shelly Client
- `getPower()`: Cache → Shelly Client
- `*History()`: Cache histórico

**Fluxo de Controle de Relé**:
```
1. Recebe requisição POST
2. Valida dispositivo (Discovery)
3. Chama Shelly Client para executar ação
4. Aguarda 500ms
5. Força polling para atualizar status
6. Retorna resposta
```

## Fluxo de Dados

### Descoberta de Dispositivo

```
1. Discovery Service inicia
2. mDNS detecta anúncio Shelly
   OU Network Scan encontra endpoint
3. Discovery chama Shelly Client para obter info
4. Dispositivo adicionado ao registry
5. Polling começa a coletar dados
6. WebSocket notifica clientes (device_discovered)
```

### Leitura de Temperatura (via API)

```
1. GET /api/devices/:id/temperature
2. Controller valida dispositivo
3. Verifica Cache (TTL 30s)
4. Se cache válido: retorna imediatamente
5. Se não: Shelly Client busca do dispositivo
6. Atualiza cache
7. Retorna resposta JSON
```

### Leitura de Temperatura (via Polling)

```
1. Timer de 30s dispara
2. Polling obtém lista de dispositivos
3. Para cada dispositivo:
   - Chama Shelly Client
   - Atualiza Cache
   - Adiciona ao histórico
   - Notifica WebSocket
4. Clientes conectados recebem atualização em tempo real
```

### Controle de Relé

```
1. POST /api/devices/:id/relay/:n/on
2. Controller valida dispositivo
3. Shelly Client envia comando HTTP ao dispositivo
4. Dispositivo executa ação
5. Controller força polling após 500ms
6. Status atualizado no cache
7. WebSocket notifica clientes
8. Resposta retornada ao cliente API
```

## Dependências Principais

```json
{
  "express": "^4.18.2",           // Framework web
  "cors": "^2.8.5",               // CORS middleware
  "ws": "^8.14.2",                // WebSocket server
  "axios": "^1.6.0",              // HTTP client
  "dotenv": "^16.3.1",            // Variáveis de ambiente
  "node-cache": "^5.1.2",         // Cache em memória
  "bonjour-service": "^1.1.1",    // mDNS discovery
  "winston": "^3.11.0",           // Logger
  "helmet": "^7.1.0",             // Security headers
  "compression": "^1.7.4"         // Response compression
}
```

## Escalabilidade

### Limitações Atuais
- Cache e descoberta em memória (não compartilhados entre instâncias)
- Sem persistência de dados (apenas cache temporário)
- Polling fixo (não adaptativo)

### Melhorias Futuras
- Redis para cache distribuído
- Database (PostgreSQL/MongoDB) para histórico
- Polling adaptativo baseado em mudanças
- Clustering com PM2 ou Kubernetes
- Rate limiting e autenticação

## Segurança

### Implementado
- Helmet.js para headers HTTP seguros
- CORS configurável
- Input validation nos endpoints
- Erro handling sem vazamento de informações
- Logs estruturados

### Recomendações para Produção
- Adicionar autenticação (JWT, API Keys)
- Rate limiting (express-rate-limit)
- HTTPS/TLS obrigatório
- Firewall para API (apenas IPs conhecidos)
- Monitoramento e alertas

## Monitoramento

### Health Check
```bash
curl http://localhost:3001/health
```

Retorna:
- Status dos serviços
- Número de dispositivos
- Uptime do servidor
- Estatísticas de cache
- Clientes WebSocket conectados

### Logs
Estrutura JSON via Winston:
```json
{
  "level": "info",
  "message": "Dispositivo adicionado: Shelly Plus 1",
  "timestamp": "2025-01-12 15:30:00",
  "service": "shelly-backend"
}
```

### Métricas Importantes
- Tempo de resposta dos dispositivos
- Taxa de sucesso/falha de polling
- Número de dispositivos ativos
- Uso de memória (cache)
- Clientes WebSocket ativos

## Performance

### Otimizações Implementadas
- Cache com TTL reduz requisições redundantes
- Promise.allSettled para polling paralelo
- Compression para respostas HTTP
- WebSocket para push (vs polling do cliente)
- NodeCache (em memória) é extremamente rápido

### Benchmarks Esperados
- Resposta API (com cache): < 10ms
- Resposta API (sem cache): 100-500ms (depende da rede Shelly)
- WebSocket latency: < 50ms
- Suporte a 50+ dispositivos Shelly simultâneos
- Memória: ~50-100MB (varia com número de dispositivos e histórico)

## Integração com Ecossistema IoT

### InfluxDB
```javascript
// Adicionar ao polling callback
const writeApi = influxDB.getWriteApi('aquarios', 'sensores');
writeApi.writePoint(
  new Point('temperature')
    .tag('device', deviceId)
    .floatField('value', temp)
);
```

### MQTT (Mosquitto)
```javascript
// Publicar eventos
mqtt.publish(`shelly/${deviceId}/temperature`, JSON.stringify(data));
```

### Node-RED
- Usar nós HTTP Request para API REST
- Usar nó WebSocket para tempo real
- Criar flows de automação

### Grafana
- Configurar datasource InfluxDB
- Criar dashboards com dados históricos
- Alertas baseados em thresholds

## Conclusão

Esta arquitetura fornece uma base sólida e extensível para gerenciar dispositivos Shelly, com:
- API REST completa e bem documentada
- WebSocket para atualizações em tempo real
- Descoberta automática de dispositivos
- Polling inteligente e cache eficiente
- Suporte para Gen1 e Gen2
- Pronto para integração com IoT ecosystem
- Containerizado e fácil de deployar
