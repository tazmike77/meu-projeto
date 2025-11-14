# Aquário Controller - Sistema de Monitorização e Controlo de Dispositivos Shelly

Sistema completo de monitorização e controlo para dispositivos Shelly (Plug S, H&T, relés) com interface web moderna, backend Node.js e integração IoT.

## Visão Geral

Este projeto integra:
- **Interface Web** moderna em React para controlo e visualização
- **Backend API** em Node.js com REST + WebSocket
- **MQTT Broker** (Mosquitto) para mensagens IoT
- **Base de dados Time-Series** (InfluxDB) para armazenar históricos
- **Dashboard de visualização** (Grafana) para análise de dados
- **Automação** (Node-RED) para workflows complexos

## Arquitetura

```
┌─────────────────┐      ┌──────────────────┐      ┌────────────────────┐
│  Interface Web  │─────▶│  Backend API     │─────▶│  Dispositivos      │
│  (React + Vite) │      │  (Node.js)       │      │  Shelly            │
│  Porta 80       │◀─────│  Porta 3001      │◀─────│  10.1.100.0/24     │
└─────────────────┘      └──────────────────┘      └────────────────────┘
                                │
                    ┌───────────┼───────────┐
                    │           │           │
              ┌─────▼────┐ ┌───▼────┐ ┌───▼──────┐
              │ MQTT     │ │InfluxDB│ │ Grafana  │
              │ 1883     │ │ 8086   │ │ 3000     │
              └──────────┘ └────────┘ └──────────┘
```

## Componentes

### Frontend (Porta 80)
Interface web moderna e responsiva com:
- **Consumos de Energia**: Monitorização em tempo real (W, kWh, V, A)
- **Temperaturas**: Multi-sensor com alertas e histórico
- **Controlo de Relés**: Toggle switches com feedback visual
- Dark mode, gráficos Chart.js, WebSocket para atualizações instantâneas

**Tecnologias**: React 18, Vite 5, Chart.js 4, Tailwind CSS

### Backend (Porta 3001)
API REST + WebSocket para comunicação com Shellys:
- Descoberta automática de dispositivos (mDNS + Network Scan)
- Polling inteligente (30s temperatura, 5s energia, 10s status)
- Cache com TTL diferenciado
- Suporte Gen1 e Gen2 Shelly
- WebSocket para push de dados em tempo real

**Tecnologias**: Express.js, ws, axios, bonjour-service

### Mosquitto (Porta 1883)
Broker MQTT para comunicação IoT entre dispositivos

### InfluxDB (Porta 8086)
Base de dados time-series para armazenar históricos de sensores
- Organização: `aquarios`
- Bucket: `sensores`
- Credenciais: admin / password1234 (alterar em produção!)

### Grafana (Porta 3000)
Dashboard para visualização avançada de dados

### Node-RED (Porta 1880)
Automação e workflows visuais

## Início Rápido

### Pré-requisitos
- Docker e Docker Compose instalados
- Dispositivos Shelly na rede 10.1.100.0/24
- Portas 80, 1880, 1883, 3000, 3001, 8086 disponíveis

### 1. Clonar e Iniciar

```bash
cd /home/psilva/projetosAi/esp32/aquario_controller

# Iniciar todos os serviços
docker-compose up -d

# Ver logs
docker-compose logs -f

# Ver apenas logs do backend
docker-compose logs -f shelly-backend
```

### 2. Acessar Serviços

| Serviço | URL | Credenciais |
|---------|-----|-------------|
| **Interface Web** | http://localhost | - |
| **Backend API** | http://localhost:3001 | - |
| **Grafana** | http://localhost:3000 | admin / admin |
| **InfluxDB** | http://localhost:8086 | admin / password1234 |
| **Node-RED** | http://localhost:1880 | - |
| **MQTT** | mqtt://localhost:1883 | anonymous |

### 3. Verificar Backend

```bash
# Health check
curl http://localhost:3001/health

# Listar dispositivos descobertos
curl http://localhost:3001/api/devices

# Ligar um relé
curl -X POST http://localhost:3001/api/devices/shellyplug-s-XXXXXX/relay/0/on

# Obter temperatura
curl http://localhost:3001/api/devices/shellyht-XXXXXX/temperature
```

### 4. Testar Interface Web

1. Abrir navegador em http://localhost
2. Verificar secções: Energia, Temperaturas, Relés
3. Testar controlo de relés (toggle ON/OFF)
4. Verificar gráficos em tempo real

## Estrutura do Projeto

```
aquario_controller/
├── backend/                    # Backend Node.js
│   ├── src/
│   │   ├── server.js          # Entry point
│   │   ├── controllers/       # Business logic
│   │   ├── routes/           # API endpoints
│   │   ├── services/         # Shelly client, discovery, polling
│   │   ├── middleware/       # Error handling
│   │   └── utils/           # Logger
│   ├── examples/             # Testes e exemplos
│   ├── Dockerfile
│   └── package.json
│
├── frontend/                   # Frontend React
│   ├── src/
│   │   ├── components/       # PowerConsumption, Temperature, RelayControl
│   │   ├── hooks/           # useWebSocket, useTheme
│   │   ├── services/        # API client
│   │   └── App.jsx
│   ├── public/
│   ├── Dockerfile
│   └── package.json
│
├── docs/                       # Documentação Shelly
│   ├── SHELLY_API_DOCUMENTATION.md
│   ├── SHELLY_ESP32_IMPLEMENTATION_GUIDE.md
│   └── SHELLY_QUICK_REFERENCE.md
│
├── mosquitto/                  # Configuração MQTT
│   ├── config/
│   ├── data/
│   └── log/
│
├── grafana_data/              # Dados Grafana
├── influxdb_data/             # Dados InfluxDB
├── nodered_data/              # Dados Node-RED
│
├── docker-compose.yml         # Orquestração completa
└── README.md                  # Este ficheiro
```

## Documentação Detalhada

### Backend
- [Backend README](/backend/README.md) - Documentação completa da API
- [Backend Quickstart](/backend/QUICKSTART.md) - Guia de início rápido
- [Backend Architecture](/backend/ARCHITECTURE.md) - Arquitetura detalhada

### Frontend
- [Frontend README](/frontend/README.md) - Documentação técnica
- [Frontend Quickstart](/QUICKSTART_FRONTEND.md) - Guia de início rápido
- [Frontend Overview](/FRONTEND_OVERVIEW.md) - Visão técnica

### Protocolos Shelly
- [API Documentation](/docs/SHELLY_API_DOCUMENTATION.md) - API HTTP completa
- [ESP32 Implementation Guide](/docs/SHELLY_ESP32_IMPLEMENTATION_GUIDE.md) - Guia de implementação
- [Quick Reference](/docs/SHELLY_QUICK_REFERENCE.md) - Referência rápida

## API REST Endpoints

### Dispositivos
```bash
GET    /api/devices                    # Listar todos
GET    /api/devices/:id                # Info específica
GET    /api/devices/:id/status         # Status completo
POST   /api/devices/discover           # Forçar descoberta
```

### Relés
```bash
POST   /api/devices/:id/relay/:n/on    # Ligar
POST   /api/devices/:id/relay/:n/off   # Desligar
POST   /api/devices/:id/relay/:n/toggle # Alternar
```

### Sensores
```bash
GET    /api/devices/:id/temperature           # Temperatura atual
GET    /api/devices/:id/temperature/history   # Histórico
GET    /api/devices/:id/power                # Consumo atual
GET    /api/devices/:id/power/history        # Histórico energia
```

### Health
```bash
GET    /health                         # Health check
```

## WebSocket

Conectar a `ws://localhost:3001/ws` para receber atualizações em tempo real:

```javascript
const ws = new WebSocket('ws://localhost:3001/ws');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Event:', data.type, data.payload);
};

// Eventos: status, temperature, power, device_discovered, device_disconnected
```

## Configuração de Dispositivos Shelly

### Rede
Configurar todos os Shellys para a rede **10.1.100.0/24** com IPs estáticos recomendados:

```
10.1.100.10 - Shelly Plug S (Bomba)
10.1.100.11 - Shelly Plug S (Aquecedor)
10.1.100.12 - Shelly Plug S (Iluminação)
10.1.100.20 - Shelly H&T (Sensor Temperatura/Humidade)
10.1.100.30 - Shelly 1 (Relé Geral)
```

### MQTT (Opcional)
Para integrar com Mosquitto, configurar cada Shelly:

```bash
curl http://10.1.100.10/settings \
  -d 'mqtt_enable=true' \
  -d 'mqtt_server=10.1.100.1:1883' \
  -d 'mqtt_user=' \
  -d 'mqtt_pass='
```

## Desenvolvimento

### Backend
```bash
cd backend
npm install
npm run dev          # Modo desenvolvimento (nodemon)
npm start           # Modo produção
npm test            # Testes
```

### Frontend
```bash
cd frontend
npm install
npm run dev         # Desenvolvimento (Vite)
npm run build       # Build produção
npm run preview     # Preview build
```

## Troubleshooting

### Backend não descobre dispositivos
```bash
# Verificar conectividade
ping 10.1.100.10

# Testar API Shelly diretamente
curl http://10.1.100.10/status

# Ver logs do backend
docker-compose logs -f shelly-backend
```

### Frontend não conecta ao backend
- Verificar se backend está em execução: `curl http://localhost:3001/health`
- Verificar configuração em `frontend/vite.config.js`
- Ver logs do navegador (F12 → Console)

### MQTT não funciona
```bash
# Testar conexão
mosquitto_sub -h localhost -t 'shellies/#' -v

# Verificar logs
docker-compose logs -f mosquitto
```

## Segurança

### Para Produção
1. **Alterar credenciais InfluxDB** em docker-compose.yml
2. **Habilitar autenticação MQTT** em mosquitto/config/mosquitto.conf
3. **Usar HTTPS** com certificados SSL
4. **Configurar firewall** para limitar acesso às portas
5. **Usar secrets** em vez de variáveis hardcoded
6. **Habilitar autenticação** na API REST

### Mosquitto com Autenticação
```bash
# Criar utilizador
docker-compose exec mosquitto mosquitto_passwd -c /mosquitto/config/passwd username

# Editar mosquitto.conf
allow_anonymous false
password_file /mosquitto/config/passwd
```

## Manutenção

### Backup
```bash
# Backup de dados
tar -czf backup-$(date +%Y%m%d).tar.gz \
  influxdb_data/ \
  grafana_data/ \
  nodered_data/ \
  mosquitto/data/
```

### Atualizar Containers
```bash
docker-compose pull
docker-compose up -d
```

### Ver Status
```bash
docker-compose ps
docker-compose logs --tail=50
```

### Reiniciar Serviço
```bash
docker-compose restart shelly-backend
docker-compose restart shelly-frontend
```

## Roadmap

- [ ] Autenticação JWT na API
- [ ] Dashboards Grafana pré-configurados
- [ ] Alertas por email/Telegram
- [ ] Integração com Home Assistant
- [ ] App mobile (React Native)
- [ ] Histórico de dados ilimitado
- [ ] Backup automático para cloud
- [ ] Multi-tenancy (múltiplos aquários)

## Licença

MIT

## Suporte

Para questões ou problemas:
1. Verificar [docs/](docs/) para documentação detalhada
2. Ver logs: `docker-compose logs -f`
3. Testar APIs manualmente com curl
4. Verificar conectividade de rede com os Shellys

---

**Desenvolvido para monitorização profissional de aquários com dispositivos Shelly**
