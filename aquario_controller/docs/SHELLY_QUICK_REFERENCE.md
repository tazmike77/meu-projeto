# Shelly API - Referencia Rapida

**Rede:** 10.1.100.0/24
**Protocolo:** HTTP REST (Gen1)

---

## Endpoints Essenciais

### Shelly Plug S

```bash
# Status completo
GET http://10.1.100.X/status

# Ligar
GET http://10.1.100.X/relay/0?turn=on

# Desligar
GET http://10.1.100.X/relay/0?turn=off

# Toggle
GET http://10.1.100.X/relay/0?turn=toggle

# Consumo
GET http://10.1.100.X/meter/0
```

### Shelly H&T

```bash
# Status (se acordado)
GET http://10.1.100.X/status

# Configurar Report URL
POST http://10.1.100.X/settings
  data: report_url=http://10.1.100.100:8080/api/report
```

### Shelly 1

```bash
# Status completo
GET http://10.1.100.X/status

# Controle (identico ao Plug S)
GET http://10.1.100.X/relay/0?turn=on
GET http://10.1.100.X/relay/0?turn=off
```

---

## Estruturas JSON

### Status - Plug S / Shelly 1

```json
{
  "relays": [{"ison": true}],
  "meters": [{
    "power": 840.85,
    "total": 35664
  }],
  "temperature": 39.03
}
```

### Status - H&T

```json
{
  "tmp": {"tC": 24.5},
  "hum": {"value": 65.2},
  "bat": {"value": 87}
}
```

### Meter

```json
{
  "power": 20.57,
  "total": 4131,
  "counters": [20.735, 20.814, 20.791]
}
```

**Conversoes:**
- `total` esta em Watt-minuto
- Para kWh: `total / 60000`

---

## MQTT Topics (Gen1)

### Status

```
shellies/<device-id>/online
shellies/<device-id>/relay/0
shellies/<device-id>/relay/0/power
shellies/<device-id>/relay/0/energy
shellies/<device-id>/temperature
shellies/<device-id>/sensor/temperature
shellies/<device-id>/sensor/humidity
shellies/<device-id>/sensor/battery
```

### Comando

```
shellies/<device-id>/relay/0/command
  Payload: on | off | toggle
```

### Announce

```
shellies/announce
```

---

## Rate Limits

| Limite | Valor |
|--------|-------|
| Concurrent requests | 5 |
| Request size | 8192 bytes |
| Headers | 15 max |

---

## Intervalos de Polling Recomendados

| Dispositivo | Dado | Intervalo |
|-------------|------|-----------|
| Plug S / Shelly 1 | Relay | 5s |
| Plug S | Power | 5-10s |
| Plug S | Temperature | 30s |
| H&T | Sensors | Usar Report URL |

---

## Timeouts Recomendados

```python
TIMEOUT_CONNECT = 2.0  # segundos
TIMEOUT_READ = 5.0     # segundos
```

---

## Python - Exemplo Minimo

```python
import requests

def shelly_control(ip, action):
    """action: 'on', 'off', 'toggle'"""
    url = f"http://{ip}/relay/0?turn={action}"
    response = requests.get(url, timeout=(2, 5))
    return response.json()

def shelly_get_power(ip):
    url = f"http://{ip}/meter/0"
    response = requests.get(url, timeout=(2, 5))
    data = response.json()
    return data['power']

# Uso
shelly_control("10.1.100.10", "on")
power = shelly_get_power("10.1.100.10")
print(f"Potencia: {power} W")
```

---

## MicroPython - Exemplo Minimo

```python
import urequests as requests

def shelly_control(ip, action):
    url = f"http://{ip}/relay/0?turn={action}"
    response = requests.get(url, timeout=5)
    data = response.json()
    response.close()
    return data

def shelly_get_power(ip):
    url = f"http://{ip}/meter/0"
    response = requests.get(url, timeout=5)
    data = response.json()
    response.close()
    return data['power']

# Uso
shelly_control("10.1.100.10", "on")
power = shelly_get_power("10.1.100.10")
print(f"Potencia: {power} W")
```

---

## Curl - Comandos

```bash
# Status
curl http://10.1.100.10/status | jq '.'

# Ligar
curl http://10.1.100.10/relay/0?turn=on

# Potencia
curl http://10.1.100.10/meter/0 | jq '.power'

# Energia em kWh
TOTAL=$(curl -s http://10.1.100.10/meter/0 | jq '.total')
echo "scale=3; $TOTAL / 60000" | bc

# Estado do rele
curl -s http://10.1.100.10/relay/0 | jq '.ison'
```

---

## Troubleshooting

### Dispositivo offline

```bash
# Verificar conectividade
ping 10.1.100.X

# Verificar porta HTTP
nmap -p 80 10.1.100.X

# Verificar autenticacao
curl -u user:pass http://10.1.100.X/status
```

### H&T nao responde

- Pressionar botao para acordar
- Verificar bateria (< 20% = problemas)
- Usar Report URL ao inves de polling

### MQTT nao conecta

```bash
# Testar broker
mosquitto_sub -h 10.1.100.5 -t 'shellies/#' -v

# Verificar config
curl http://10.1.100.10/settings | jq '.mqtt'
```

---

## Configuracoes Importantes

### Habilitar MQTT

```bash
curl http://10.1.100.10/settings \
  -d 'mqtt_enable=true' \
  -d 'mqtt_server=10.1.100.5:1883' \
  -d 'mqtt_user=shelly' \
  -d 'mqtt_pass=password'
```

### Configurar CoAP Unicast

```bash
curl http://10.1.100.10/settings \
  -d 'coiot_peer=10.1.100.100:5683'
```

### H&T Report URL

```bash
curl http://10.1.100.20/settings \
  -d 'report_url=http://10.1.100.100:8080/api/report'
```

### Thresholds H&T

```bash
curl http://10.1.100.20/settings \
  -d 'temperature_threshold=1.0' \
  -d 'humidity_threshold=5.0'
```

---

## Checklist de Implementacao

### Inicial

- [ ] Descobrir IPs dos dispositivos
- [ ] Testar conectividade (ping)
- [ ] Verificar versao firmware
- [ ] Desabilitar autenticacao (ou configurar)
- [ ] Atribuir IPs estaticos no DHCP

### Polling HTTP

- [ ] Implementar timeouts (2s connect, 5s read)
- [ ] Limitar requests concorrentes (max 5)
- [ ] Cache de 5s para evitar sobrecarga
- [ ] Tratamento de erros e retry
- [ ] Logging de falhas

### H&T Especifico

- [ ] Configurar Report URL
- [ ] Implementar endpoint HTTP para receber reports
- [ ] Persistir dados em banco/arquivo
- [ ] Monitorar nivel de bateria
- [ ] Alerta quando bateria < 20%

### MQTT (Opcional)

- [ ] Instalar broker Mosquitto
- [ ] Configurar credenciais
- [ ] Habilitar MQTT nos devices
- [ ] Subscrever topicos relevantes
- [ ] Implementar retained messages

### Monitoramento

- [ ] Watchdog de conectividade
- [ ] Alerta de dispositivos offline
- [ ] Log de consumo de energia
- [ ] Alerta de sobrecarga
- [ ] Dashboard de status

---

## Mapa de Dispositivos (Exemplo)

```
10.1.100.0/24 - Rede Aquario
  |
  +-- 10.1.100.100  ESP32 Controller
  +-- 10.1.100.10   Shelly Plug S - Filtro
  +-- 10.1.100.11   Shelly Plug S - Aquecedor
  +-- 10.1.100.12   Shelly Plug S - Iluminacao
  +-- 10.1.100.20   Shelly H&T - Sensor Ambiente
  +-- 10.1.100.30   Shelly 1 - Alimentador
```

---

## Links Uteis

- Gen1 API: https://shelly-api-docs.shelly.cloud/gen1/
- Gen2 API: https://shelly-api-docs.shelly.cloud/gen2/
- CoIoT Spec: https://shelly-api-docs.shelly.cloud/gen1/docs/coiot/
- MQTT Docs: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Mqtt/

---

**Ultima atualizacao:** 2025-11-12
