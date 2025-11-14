# Como Usar - Guia Rápido

## 🚀 Iniciar Tudo

```bash
# Na pasta do projeto
cd /home/psilva/projetosAi/esp32/aquario_controller

# Iniciar todos os serviços
docker-compose up -d

# Ver o que está a correr
docker-compose ps
```

## 🌐 Acessos Rápidos

| Serviço | URL | Porta |
|---------|-----|-------|
| **Interface Web Shelly** | http://localhost | 80 |
| **API Backend** | http://localhost:3001 | 3001 |
| **Grafana** | http://localhost:3000 | 3000 |
| **InfluxDB** | http://localhost:8086 | 8086 |
| **Node-RED** | http://localhost:1880 | 1880 |
| **MQTT** | mqtt://localhost | 1883 |

## 📱 Usar a Interface Web

1. Abrir navegador: **http://localhost**

2. Verás 3 secções:
   - **⚡ Consumos de Energia**: Potência em tempo real, energia total, gráficos
   - **🌡️ Temperaturas**: Sensores, alertas, histórico
   - **🔌 Relés**: Botões para ligar/desligar dispositivos

3. Interagir:
   - Clicar nos **toggle switches** para ligar/desligar relés
   - Ver **gráficos em tempo real** a atualizar automaticamente
   - Alternar entre **modo claro/escuro** no canto superior direito

## 🔧 Comandos Úteis

### Ver Dispositivos Descobertos
```bash
curl http://localhost:3001/api/devices | jq
```

### Ligar um Relé
```bash
# Substituir DEVICE_ID pelo ID real do teu Shelly
curl -X POST http://localhost:3001/api/devices/shellyplug-s-XXXXXX/relay/0/on
```

### Desligar um Relé
```bash
curl -X POST http://localhost:3001/api/devices/shellyplug-s-XXXXXX/relay/0/off
```

### Ver Temperatura
```bash
curl http://localhost:3001/api/devices/shellyht-XXXXXX/temperature | jq
```

### Ver Consumo de Energia
```bash
curl http://localhost:3001/api/devices/shellyplug-s-XXXXXX/power | jq
```

### Health Check
```bash
curl http://localhost:3001/health
```

## 📊 Ver Logs

### Todos os serviços
```bash
docker-compose logs -f
```

### Apenas Backend
```bash
docker-compose logs -f shelly-backend
```

### Apenas Frontend
```bash
docker-compose logs -f shelly-frontend
```

### Últimas 50 linhas
```bash
docker-compose logs --tail=50
```

## 🛠️ Resolução de Problemas

### Backend não encontra Shellys
```bash
# 1. Verificar se os Shellys estão ligados
ping 10.1.100.10

# 2. Testar API diretamente
curl http://10.1.100.10/status

# 3. Forçar nova descoberta
curl -X POST http://localhost:3001/api/devices/discover

# 4. Ver logs do backend
docker-compose logs -f shelly-backend
```

### Frontend não carrega
```bash
# 1. Verificar se o container está a correr
docker-compose ps shelly-frontend

# 2. Testar nginx diretamente
curl http://localhost

# 3. Ver logs
docker-compose logs -f shelly-frontend

# 4. Reiniciar
docker-compose restart shelly-frontend
```

### API não responde
```bash
# 1. Health check
curl http://localhost:3001/health

# 2. Ver se container está saudável
docker-compose ps shelly-backend

# 3. Reiniciar backend
docker-compose restart shelly-backend
```

## 🔄 Reiniciar Serviços

### Tudo
```bash
docker-compose restart
```

### Apenas Backend
```bash
docker-compose restart shelly-backend
```

### Apenas Frontend
```bash
docker-compose restart shelly-frontend
```

### Parar Tudo
```bash
docker-compose down
```

### Parar e Remover Volumes
```bash
docker-compose down -v
```

## 📦 Rebuild Após Alterações

### Backend
```bash
docker-compose up -d --build shelly-backend
```

### Frontend
```bash
docker-compose up -d --build shelly-frontend
```

### Tudo
```bash
docker-compose up -d --build
```

## 🔐 Segurança (IMPORTANTE!)

### Antes de usar em produção:

1. **Alterar password do InfluxDB**
   Editar `docker-compose.yml`:
   ```yaml
   - DOCKER_INFLUXDB_INIT_PASSWORD=senha_forte_aqui
   ```

2. **Habilitar autenticação MQTT**
   ```bash
   docker-compose exec mosquitto mosquitto_passwd -c /mosquitto/config/passwd seu_usuario
   ```

   Editar `mosquitto/config/mosquitto.conf`:
   ```
   allow_anonymous false
   password_file /mosquitto/config/passwd
   ```

3. **Configurar firewall** para bloquear acessos externos

## 📝 Configurar Shellys

### Dar IP Estático
1. Aceder ao Shelly via browser: http://10.1.100.X
2. Internet & Security → Network → Use Static IP
3. Configurar IP dentro da rede 10.1.100.0/24

### Habilitar MQTT (Opcional)
```bash
curl http://10.1.100.10/settings \
  -d 'mqtt_enable=true' \
  -d 'mqtt_server=10.1.100.1:1883'
```

### Configurar Report URL (Shelly H&T)
```bash
curl http://10.1.100.20/settings \
  -d 'report_url=http://10.1.100.1:3001/api/report'
```

## 🎯 Próximos Passos

1. ✅ Iniciar containers: `docker-compose up -d`
2. ✅ Abrir interface: http://localhost
3. ✅ Verificar descoberta: `curl http://localhost:3001/api/devices`
4. ✅ Testar controlo de relés na interface
5. ✅ Configurar Grafana com dashboards personalizados
6. ✅ Criar automações em Node-RED
7. ✅ Integrar com InfluxDB para históricos longos

## 📖 Documentação Completa

- **README.md** - Visão geral e arquitetura
- **backend/README.md** - Documentação completa da API
- **frontend/README.md** - Documentação do frontend
- **docs/SHELLY_API_DOCUMENTATION.md** - API Shelly completa
- **docs/SHELLY_QUICK_REFERENCE.md** - Referência rápida

## 💡 Dicas

1. **WebSocket**: A interface atualiza automaticamente via WebSocket. Não é necessário refresh!

2. **Mock Data**: Se não tiveres Shellys na rede, o frontend usa dados de teste automaticamente.

3. **Dark Mode**: Alterna entre modo claro/escuro automaticamente conforme preferência do sistema.

4. **Gráficos**: Os gráficos mostram os últimos 20 pontos de dados em tempo real.

5. **Alertas**: Temperaturas fora do normal aparecem com cor laranja/vermelho.

6. **Consumo**: Energia total é acumulada e mostrada em kWh.

## ❓ Ajuda

Se algo não funcionar:

1. Verificar logs: `docker-compose logs -f`
2. Testar conectividade: `ping 10.1.100.X`
3. Verificar portas: `docker-compose ps`
4. Reiniciar: `docker-compose restart`
5. Ver documentação completa em README.md

---

**Boa monitorização! 🐠**
