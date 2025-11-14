# Quick Start - Shelly Backend

Guia rápido para colocar o backend funcionando em 5 minutos.

## Passo 1: Iniciar o Backend com Docker

```bash
# No diretório raiz do projeto (onde está o docker-compose.yml)
docker-compose up -d shelly-backend

# Verificar logs
docker-compose logs -f shelly-backend
```

Você deverá ver algo como:
```
shelly-backend | Servidor Shelly Backend rodando
shelly-backend | Porta: 3001
shelly-backend | API: http://localhost:3001/api
shelly-backend | WebSocket: ws://localhost:3001/ws
```

## Passo 2: Verificar Health Check

```bash
curl http://localhost:3001/health
```

Resposta esperada:
```json
{
  "status": "ok",
  "uptime": 10.234,
  "timestamp": "2025-01-12T15:30:00.000Z",
  "services": {
    "discovery": 2,
    "polling": {
      "isRunning": true,
      "intervals": {
        "status": "10s",
        "temperature": "30s",
        "power": "5s"
      }
    }
  }
}
```

## Passo 3: Listar Dispositivos Descobertos

```bash
curl http://localhost:3001/api/devices | jq '.'
```

Se nenhum dispositivo for encontrado automaticamente, force uma descoberta:

```bash
curl -X POST http://localhost:3001/api/devices/discover
```

Aguarde 30 segundos e tente listar novamente.

## Passo 4: Testar Controle de Relé

```bash
# Substitua DEVICE_ID pelo ID real do seu dispositivo
DEVICE_ID="shellyplus1-a4cf12345678"

# Ligar relé 0
curl -X POST http://localhost:3001/api/devices/$DEVICE_ID/relay/0/on

# Desligar relé 0
curl -X POST http://localhost:3001/api/devices/$DEVICE_ID/relay/0/off

# Alternar estado
curl -X POST http://localhost:3001/api/devices/$DEVICE_ID/relay/0/toggle
```

## Passo 5: Obter Temperatura e Energia

```bash
# Temperatura
curl http://localhost:3001/api/devices/$DEVICE_ID/temperature | jq '.'

# Energia
curl http://localhost:3001/api/devices/$DEVICE_ID/power | jq '.'

# Histórico (últimas 50 leituras)
curl http://localhost:3001/api/devices/$DEVICE_ID/temperature/history | jq '.'
curl http://localhost:3001/api/devices/$DEVICE_ID/power/history | jq '.'
```

## Passo 6: Testar WebSocket (Tempo Real)

### Opção 1: Cliente Web (Recomendado)

Abra o arquivo no navegador:
```bash
# No diretório backend
open examples/websocket-client.html
# ou
firefox examples/websocket-client.html
```

### Opção 2: wscat (Command Line)

```bash
# Instalar wscat
npm install -g wscat

# Conectar
wscat -c ws://localhost:3001/ws

# Depois de conectar, envie:
{"type":"subscribe","devices":["DEVICE_ID"]}

# Você receberá atualizações em tempo real!
```

### Opção 3: JavaScript no Browser Console

```javascript
const ws = new WebSocket('ws://localhost:3001/ws');

ws.onopen = () => console.log('Conectado!');

ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  console.log('Evento:', msg.event, 'Dados:', msg.data);
};

// Subscrever a um dispositivo
ws.send(JSON.stringify({
  type: 'subscribe',
  devices: ['DEVICE_ID']
}));
```

## Passo 7: Script de Teste Completo

Execute o script de testes automáticos:

```bash
cd backend/examples
./test-api.sh
```

## Troubleshooting

### Dispositivos não são descobertos

1. **Verifique a rede**:
   ```bash
   # Entre no container
   docker exec -it shelly-backend sh

   # Teste conectividade com um IP da rede
   wget -O- http://10.1.100.50/shelly
   ```

2. **Verifique se o prefixo de rede está correto**:
   Edite `docker-compose.yml` e ajuste `NETWORK_PREFIX`:
   ```yaml
   environment:
     - NETWORK_PREFIX=10.1.100  # Sem o último octeto
   ```

3. **Use network_mode: host** (já configurado):
   Isso permite que o container acesse diretamente a rede do host.

### Backend não inicia

```bash
# Ver logs detalhados
docker-compose logs shelly-backend

# Reconstruir imagem
docker-compose build --no-cache shelly-backend
docker-compose up -d shelly-backend
```

### Porta 3001 já está em uso

Edite `docker-compose.yml`:
```yaml
ports:
  - "3002:3001"  # Muda porta externa para 3002
```

## Endpoints Principais

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/health` | Health check |
| GET | `/api/devices` | Lista dispositivos |
| GET | `/api/devices/:id` | Info do dispositivo |
| GET | `/api/devices/:id/status` | Status completo |
| POST | `/api/devices/:id/relay/:n/on` | Liga relé |
| POST | `/api/devices/:id/relay/:n/off` | Desliga relé |
| POST | `/api/devices/:id/relay/:n/toggle` | Alterna relé |
| GET | `/api/devices/:id/temperature` | Leitura de temperatura |
| GET | `/api/devices/:id/power` | Consumo de energia |
| GET | `/api/devices/:id/temperature/history` | Histórico temperatura |
| GET | `/api/devices/:id/power/history` | Histórico energia |
| POST | `/api/devices/discover` | Força descoberta |

## Próximos Passos

1. **Integrar com Node-RED**: Use os endpoints REST ou WebSocket
2. **Integrar com InfluxDB**: Armazenar dados históricos
3. **Criar dashboards no Grafana**: Visualizar dados em tempo real
4. **Automatizar com MQTT**: Publicar eventos no Mosquitto

## Parar o Backend

```bash
docker-compose stop shelly-backend

# Ou remover completamente
docker-compose down
```

## Mais Informações

Consulte o [README.md](README.md) completo para documentação detalhada.
