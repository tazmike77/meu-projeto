# Comandos Úteis - Shelly Backend

## Docker

### Build e Deploy

```bash
# Build da imagem
docker-compose build shelly-backend

# Build sem cache (força rebuild completo)
docker-compose build --no-cache shelly-backend

# Iniciar apenas o backend
docker-compose up -d shelly-backend

# Iniciar todos os serviços
docker-compose up -d

# Ver logs em tempo real
docker-compose logs -f shelly-backend

# Ver últimas 100 linhas de log
docker-compose logs --tail=100 shelly-backend

# Parar o backend
docker-compose stop shelly-backend

# Reiniciar o backend
docker-compose restart shelly-backend

# Remover container
docker-compose down shelly-backend

# Remover tudo (inclusive volumes)
docker-compose down -v
```

### Debug

```bash
# Entrar no container
docker exec -it shelly-backend sh

# Ver processos rodando
docker exec shelly-backend ps aux

# Ver uso de recursos
docker stats shelly-backend

# Inspecionar container
docker inspect shelly-backend

# Ver logs do Docker (não da aplicação)
docker logs shelly-backend
```

## Desenvolvimento Local (Sem Docker)

```bash
# Instalar dependências
cd backend
npm install

# Criar arquivo .env
cp .env.example .env

# Editar configurações
nano .env

# Iniciar em modo desenvolvimento (com reload automático)
npm run dev

# Iniciar em modo produção
npm start

# Verificar sintaxe (se tiver linter)
npm run lint

# Rodar testes (se existirem)
npm test
```

## API Testing

### Health Check

```bash
# Simples
curl http://localhost:3001/health

# Formatado
curl http://localhost:3001/health | jq '.'

# Com timing
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3001/health

# Criar curl-format.txt:
# time_namelookup:  %{time_namelookup}\n
# time_connect:     %{time_connect}\n
# time_total:       %{time_total}\n
```

### Listar Dispositivos

```bash
# Simples
curl http://localhost:3001/api/devices

# Formatado e colorido
curl -s http://localhost:3001/api/devices | jq '.'

# Apenas nomes dos dispositivos
curl -s http://localhost:3001/api/devices | jq -r '.devices[].name'

# Tabela de dispositivos
curl -s http://localhost:3001/api/devices | jq -r '.devices[] | "\(.name)\t\(.ip)\t\(.model)"'

# Contar dispositivos
curl -s http://localhost:3001/api/devices | jq '.count'
```

### Status de Dispositivo

```bash
# Definir ID do dispositivo
DEVICE_ID="shellyplus1-a4cf12345678"

# Obter status
curl http://localhost:3001/api/devices/$DEVICE_ID/status | jq '.'

# Status de todos os relés
curl -s http://localhost:3001/api/devices/$DEVICE_ID/status | jq '.status.relays'

# Verificar se relé está ligado
curl -s http://localhost:3001/api/devices/$DEVICE_ID/status | jq '.status.relays[0].state'
```

### Controle de Relés

```bash
DEVICE_ID="shellyplus1-a4cf12345678"
RELAY=0

# Ligar relé
curl -X POST http://localhost:3001/api/devices/$DEVICE_ID/relay/$RELAY/on | jq '.'

# Desligar relé
curl -X POST http://localhost:3001/api/devices/$DEVICE_ID/relay/$RELAY/off | jq '.'

# Alternar relé
curl -X POST http://localhost:3001/api/devices/$DEVICE_ID/relay/$RELAY/toggle | jq '.'

# Ligar todos os relés (bash loop)
for i in {0..3}; do
  curl -X POST http://localhost:3001/api/devices/$DEVICE_ID/relay/$i/on
done
```

### Temperatura

```bash
DEVICE_ID="shellyplus1-a4cf12345678"

# Temperatura atual
curl http://localhost:3001/api/devices/$DEVICE_ID/temperature | jq '.'

# Apenas o valor
curl -s http://localhost:3001/api/devices/$DEVICE_ID/temperature | jq '.temperature'

# Histórico
curl http://localhost:3001/api/devices/$DEVICE_ID/temperature/history | jq '.'

# Últimas 10 leituras
curl -s "http://localhost:3001/api/devices/$DEVICE_ID/temperature/history?limit=10" | jq '.history'

# Gráfico ASCII simples (requer gnuplot)
curl -s "http://localhost:3001/api/devices/$DEVICE_ID/temperature/history" | \
  jq -r '.history[] | "\(.timestamp) \(.temperature)"' | \
  gnuplot -e "set terminal dumb; plot '-' using 2 with lines"
```

### Energia

```bash
DEVICE_ID="shellyplus1-a4cf12345678"

# Consumo atual
curl http://localhost:3001/api/devices/$DEVICE_ID/power | jq '.'

# Apenas potência
curl -s http://localhost:3001/api/devices/$DEVICE_ID/power | jq '.power'

# Histórico
curl http://localhost:3001/api/devices/$DEVICE_ID/power/history | jq '.'

# Consumo total
curl -s http://localhost:3001/api/devices/$DEVICE_ID/power | jq '.total'
```

### Descoberta

```bash
# Forçar nova descoberta
curl -X POST http://localhost:3001/api/devices/discover | jq '.'

# Aguardar 30s e verificar novos dispositivos
curl -X POST http://localhost:3001/api/devices/discover && \
  sleep 30 && \
  curl -s http://localhost:3001/api/devices | jq '.count'
```

## WebSocket Testing

### wscat (Node.js)

```bash
# Instalar wscat
npm install -g wscat

# Conectar
wscat -c ws://localhost:3001/ws

# Depois de conectar, enviar mensagens:
{"type":"ping"}
{"type":"subscribe","devices":["DEVICE_ID"]}
{"type":"unsubscribe"}

# Ctrl+C para sair
```

### websocat (Rust - mais poderoso)

```bash
# Instalar websocat
# Ubuntu/Debian: apt install websocat
# Mac: brew install websocat

# Conectar e mostrar mensagens
websocat ws://localhost:3001/ws

# Conectar e enviar ping a cada 5s
echo '{"type":"ping"}' | websocat ws://localhost:3001/ws

# Subscrever e salvar log
websocat ws://localhost:3001/ws > websocket.log
```

### Browser Console

```javascript
// Abrir DevTools (F12) e colar no Console:

const ws = new WebSocket('ws://localhost:3001/ws');

ws.onopen = () => {
  console.log('Conectado!');
  ws.send(JSON.stringify({type: 'subscribe', devices: ['DEVICE_ID']}));
};

ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  console.log(msg.event, msg.data);
};

ws.onerror = (e) => console.error('Erro:', e);
ws.onclose = () => console.log('Desconectado');

// Para desconectar:
ws.close();
```

## Monitoramento

### Watch Commands

```bash
# Atualizar lista de dispositivos a cada 2s
watch -n 2 'curl -s http://localhost:3001/api/devices | jq ".count"'

# Monitorar temperatura
watch -n 5 'curl -s http://localhost:3001/api/devices/DEVICE_ID/temperature | jq ".temperature"'

# Monitorar potência
watch -n 2 'curl -s http://localhost:3001/api/devices/DEVICE_ID/power | jq ".power"'

# Monitorar health
watch -n 10 'curl -s http://localhost:3001/health | jq "."'
```

### Logging

```bash
# Logs em tempo real com filtro
docker-compose logs -f shelly-backend | grep -i "error"

# Logs apenas de temperatura
docker-compose logs -f shelly-backend | grep -i "temperatura"

# Salvar logs em arquivo
docker-compose logs shelly-backend > backend-logs.txt

# Logs com timestamp
docker-compose logs -t shelly-backend
```

## Rede

### Verificar Conectividade

```bash
# Ping para dispositivo Shelly
ping 10.1.100.50

# Testar porta HTTP
nc -zv 10.1.100.50 80

# Testar acesso à API Shelly diretamente
curl http://10.1.100.50/shelly | jq '.'

# Scan de rede (nmap)
nmap -sn 10.1.100.0/24

# Ver dispositivos na rede (arp)
arp -a | grep 10.1.100
```

### Dentro do Container

```bash
# Entrar no container
docker exec -it shelly-backend sh

# Testar conectividade
wget -O- http://10.1.100.50/shelly

# Ver rotas de rede
ip route

# Ver interfaces
ip addr

# Testar DNS
nslookup google.com
```

## Performance

### Benchmark com Apache Bench

```bash
# Instalar ab
# Ubuntu: apt install apache2-utils

# Teste simples (100 requisições, 10 concorrentes)
ab -n 100 -c 10 http://localhost:3001/health

# Teste de carga (1000 req, 50 concorrentes)
ab -n 1000 -c 50 http://localhost:3001/api/devices

# Com headers
ab -n 100 -c 10 -H "Accept: application/json" http://localhost:3001/api/devices
```

### Benchmark com wrk

```bash
# Instalar wrk
# Ubuntu: apt install wrk

# Teste de 30s, 10 threads, 100 conexões
wrk -t10 -c100 -d30s http://localhost:3001/health

# Teste de endpoints diferentes
wrk -t10 -c50 -d10s http://localhost:3001/api/devices
```

## Backup e Restore

```bash
# Backup de configuração
tar -czf backend-backup.tar.gz backend/

# Backup apenas do código (sem node_modules)
tar -czf backend-code.tar.gz --exclude='node_modules' backend/

# Restore
tar -xzf backend-backup.tar.gz

# Backup do docker-compose.yml
cp docker-compose.yml docker-compose.yml.backup
```

## Troubleshooting

### Verificar se porta está em uso

```bash
# Linux
lsof -i :3001
netstat -tulpn | grep 3001

# Ver processos Node.js
ps aux | grep node
```

### Limpar Docker

```bash
# Remover containers parados
docker container prune

# Remover imagens não usadas
docker image prune

# Remover tudo (cuidado!)
docker system prune -a

# Ver uso de espaço
docker system df
```

### Reset Completo

```bash
# Parar tudo
docker-compose down

# Remover volumes
docker volume ls
docker volume rm aquario_controller_backend_data

# Rebuild
docker-compose build --no-cache shelly-backend

# Reiniciar
docker-compose up -d shelly-backend
```

## Scripts de Automação

### Script de Deploy

```bash
#!/bin/bash
# deploy.sh

echo "Parando serviço..."
docker-compose stop shelly-backend

echo "Fazendo backup..."
docker-compose logs shelly-backend > logs-backup-$(date +%Y%m%d-%H%M%S).txt

echo "Rebuilding..."
docker-compose build --no-cache shelly-backend

echo "Iniciando..."
docker-compose up -d shelly-backend

echo "Aguardando startup..."
sleep 10

echo "Verificando health..."
curl -f http://localhost:3001/health || exit 1

echo "Deploy concluído!"
```

### Script de Monitoramento

```bash
#!/bin/bash
# monitor.sh

while true; do
  clear
  echo "=== Shelly Backend Status ==="
  echo "Timestamp: $(date)"
  echo ""

  echo "Container Status:"
  docker ps | grep shelly-backend
  echo ""

  echo "Health Check:"
  curl -s http://localhost:3001/health | jq '.status, .services.discovery'
  echo ""

  echo "Devices:"
  curl -s http://localhost:3001/api/devices | jq '.count'
  echo ""

  sleep 5
done
```

### Script de Teste Completo

```bash
#!/bin/bash
# test-all.sh

cd backend/examples
./test-api.sh http://localhost:3001
```

## Integração com CI/CD

### GitHub Actions Example

```yaml
# .github/workflows/backend.yml
name: Backend CI

on: [push, pull_request]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Build Docker image
        run: docker-compose build shelly-backend
      - name: Start backend
        run: docker-compose up -d shelly-backend
      - name: Wait for startup
        run: sleep 10
      - name: Health check
        run: curl -f http://localhost:3001/health
      - name: Run tests
        run: cd backend/examples && ./test-api.sh
```

## Variáveis de Ambiente

```bash
# Ver variáveis atuais
docker exec shelly-backend env | grep -E 'NODE_ENV|PORT|LOG_LEVEL|NETWORK_PREFIX'

# Alterar variável e reiniciar
docker-compose stop shelly-backend
# Editar docker-compose.yml
docker-compose up -d shelly-backend
```

## Logs Avançados

```bash
# JSON logs processing com jq
docker-compose logs -f shelly-backend | grep -E '^\{' | jq '.'

# Filtrar apenas errors
docker-compose logs shelly-backend | jq 'select(.level=="error")'

# Estatísticas de log
docker-compose logs shelly-backend | grep -oE 'level":"[^"]*' | sort | uniq -c
```
