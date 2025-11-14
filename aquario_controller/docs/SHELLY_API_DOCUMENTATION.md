# Documentacao Completa da API dos Dispositivos Shelly

**Data:** 2025-11-12
**Rede:** 10.1.100.0/24
**Versao:** Gen1 (Shelly Plug S, Shelly H&T, Shelly 1)

---

## Indice

1. [Visao Geral](#visao-geral)
2. [HTTP API - Endpoints Gen1](#http-api-endpoints-gen1)
3. [Shelly Plug S - API Detalhada](#shelly-plug-s-api-detalhada)
4. [Shelly H&T - API Detalhada](#shelly-ht-api-detalhada)
5. [Shelly 1 - API Detalhada](#shelly-1-api-detalhada)
6. [Protocolo MQTT](#protocolo-mqtt)
7. [Protocolo CoAP](#protocolo-coap)
8. [Rate Limits e Boas Praticas](#rate-limits-e-boas-praticas)
9. [Exemplos de Implementacao](#exemplos-de-implementacao)

---

## Visao Geral

### Geracoes de Dispositivos Shelly

- **Gen1**: Shelly Plug S, Shelly H&T (Gen1), Shelly 1, Shelly 1PM, Shelly 2.5
  - API HTTP REST tradicional
  - Endpoints: `/status`, `/settings`, `/relay/0`, `/meter/0`
  - MQTT com estrutura de topicos simples

- **Gen2/Plus**: Shelly Plus Plug S, Shelly Plus H&T, Shelly Pro 1PM
  - API JSON-RPC sobre HTTP POST
  - Endpoint: `/rpc/<method_name>`
  - MQTT com estrutura baseada em componentes

### Protocolos Suportados

| Protocolo | Porta | Descricao | Uso Recomendado |
|-----------|-------|-----------|-----------------|
| HTTP | 80 | API REST (Gen1) ou JSON-RPC (Gen2) | Controle direto e polling |
| MQTT | 1883 | Publish/Subscribe | Monitoramento em tempo real |
| CoAP | 5683 UDP | Multicast status updates | Descoberta e status push |
| WebSocket | 80 | Real-time bidirectional | Aplicacoes interativas |

---

## HTTP API - Endpoints Gen1

### Autenticacao

- Por padrao, autenticacao HTTP esta **desabilitada**
- Se habilitada, usar Basic HTTP Authentication
- Formato da URL: `http://user:password@<IP>/endpoint`

### Endpoints Principais

| Endpoint | Metodo | Descricao | Parametros |
|----------|--------|-----------|------------|
| `/shelly` | GET | Informacoes do dispositivo | Nenhum |
| `/status` | GET | Estado completo do dispositivo | Nenhum |
| `/settings` | GET/POST | Configuracoes do dispositivo | Varias opcoes |
| `/relay/0` | GET | Estado do rele 0 | Nenhum |
| `/relay/0?turn=on` | GET/POST | Liga rele 0 | `turn=on/off/toggle` |
| `/relay/0?turn=on&timer=N` | GET/POST | Liga rele com timer | `timer=N` (segundos) |
| `/meter/0` | GET | Leitura de consumo | Nenhum |

### Formato de Resposta

- Todas as respostas sao JSON
- MIME type: `application/json`
- Erros retornam HTTP 4xx com `text/plain`

---

## Shelly Plug S - API Detalhada

### Informacoes do Dispositivo

**Endpoint:** `GET http://10.1.100.X/shelly`

```json
{
  "type": "SHPLG-S",
  "mac": "4022D883XXXX",
  "auth": false,
  "fw": "20221027-101131/v1.12.1-ga9117d3",
  "discoverable": true,
  "longid": 1,
  "num_outputs": 1,
  "num_meters": 1
}
```

### Status Completo

**Endpoint:** `GET http://10.1.100.X/status`

```json
{
  "wifi_sta": {
    "connected": true,
    "ssid": "AQUARIO_WIFI",
    "ip": "10.1.100.10",
    "rssi": -56
  },
  "cloud": {
    "enabled": true,
    "connected": true
  },
  "mqtt": {
    "connected": false
  },
  "time": "08:52",
  "unixtime": 1669103542,
  "serial": 1295,
  "has_update": false,
  "mac": "4022D883XXXX",
  "cfg_changed_cnt": 2,
  "actions_stats": {
    "skipped": 0
  },
  "relays": [{
    "ison": true,
    "has_timer": false,
    "timer_started": 0,
    "timer_duration": 0,
    "timer_remaining": 0,
    "overpower": false,
    "source": "http"
  }],
  "meters": [{
    "power": 840.85,
    "overpower": 0.00,
    "is_valid": true,
    "timestamp": 1669107142,
    "counters": [838.716, 836.829, 835.273],
    "total": 35664
  }],
  "temperature": 39.03,
  "overtemperature": false,
  "tmp": {
    "tC": 39.03,
    "tF": 102.26,
    "is_valid": true
  },
  "update": {
    "status": "idle",
    "has_update": false,
    "new_version": "20221027-101131/v1.12.1-ga9117d3",
    "old_version": "20221027-101131/v1.12.1-ga9117d3"
  },
  "ram_total": 52072,
  "ram_free": 39852,
  "fs_size": 233681,
  "fs_free": 166664,
  "uptime": 58218
}
```

### Estrutura de Dados - Relays

```json
{
  "ison": true,              // true = ligado, false = desligado
  "has_timer": false,        // Timer ativo
  "timer_started": 0,        // Timestamp inicio do timer (Unix)
  "timer_duration": 0,       // Duracao do timer (segundos)
  "timer_remaining": 0,      // Tempo restante (segundos)
  "overpower": false,        // Sobrecarga detectada
  "source": "http"           // Ultima fonte de comando (http/mqtt/input/timer)
}
```

### Estrutura de Dados - Meters (Consumo)

```json
{
  "power": 840.85,           // Potencia instantanea (Watts)
  "overpower": 0.00,         // Limite de sobrecarga (Watts)
  "is_valid": true,          // Leitura valida
  "timestamp": 1669107142,   // Timestamp da leitura (Unix)
  "counters": [838.716, 836.829, 835.273],  // Ultimas 3 leituras (Watts)
  "total": 35664             // Energia total acumulada (Watt-minuto)
}
```

**Conversao de Energia:**
- `total` esta em **Watt-minuto**
- Para Watt-hora: `total / 60`
- Para kWh: `total / 60000`

### Comandos de Controle

#### Ligar Rele

```bash
# Ligar
curl http://10.1.100.10/relay/0?turn=on

# Resposta
{"ison":true,"has_timer":false,"timer_started":0,"timer_duration":0,"timer_remaining":0,"overpower":false,"source":"http"}
```

#### Desligar Rele

```bash
# Desligar
curl http://10.1.100.10/relay/0?turn=off

# Resposta
{"ison":false,"has_timer":false,"timer_started":0,"timer_duration":0,"timer_remaining":0,"overpower":false,"source":"http"}
```

#### Toggle (Alternar)

```bash
# Alternar estado
curl http://10.1.100.10/relay/0?turn=toggle
```

#### Ligar com Timer

```bash
# Ligar por 10 segundos
curl http://10.1.100.10/relay/0?turn=on&timer=10

# Resposta
{"ison":true,"has_timer":true,"timer_started":1669107200,"timer_duration":10,"timer_remaining":10,"overpower":false,"source":"http"}
```

### Leitura de Consumo

**Endpoint:** `GET http://10.1.100.10/meter/0`

```json
{
  "power": 20.57,
  "is_valid": true,
  "timestamp": 1697657582,
  "counters": [20.735, 20.814, 20.791],
  "total": 4131
}
```

### Temperatura Interna

A temperatura do dispositivo e reportada em `/status`:

```json
{
  "temperature": 39.03,      // Temperatura em Celsius
  "overtemperature": false,  // Alerta de superaquecimento
  "tmp": {
    "tC": 39.03,             // Temperatura Celsius
    "tF": 102.26,            // Temperatura Fahrenheit
    "is_valid": true         // Leitura valida
  }
}
```

---

## Shelly H&T - API Detalhada

### Caracteristicas

- Dispositivo a bateria
- Sensores: Temperatura e Umidade
- Modo de operacao: Wakeup periodico ou threshold-based
- **Importante:** Nao mantem conexao HTTP constante

### Informacoes do Dispositivo

**Endpoint:** `GET http://10.1.100.X/shelly`

```json
{
  "type": "SHHT-1",
  "mac": "E8DB84XXXXXX",
  "auth": false,
  "fw": "20221027-091427/v1.12.1-ga9117d3",
  "discoverable": true,
  "longid": 1
}
```

### Status Completo

**Endpoint:** `GET http://10.1.100.X/status`

**Nota:** O dispositivo precisa estar acordado para responder. Por padrao, acorda a cada 12 horas ou quando os valores mudam alem do threshold configurado (minimo ~5-6 minutos).

```json
{
  "wifi_sta": {
    "connected": true,
    "ssid": "AQUARIO_WIFI",
    "ip": "10.1.100.20",
    "rssi": -65
  },
  "cloud": {
    "enabled": true,
    "connected": true
  },
  "mqtt": {
    "connected": false
  },
  "time": "14:23",
  "unixtime": 1699876998,
  "serial": 42,
  "has_update": false,
  "mac": "E8DB84XXXXXX",
  "tmp": {
    "tC": 24.5,
    "tF": 76.1,
    "is_valid": true
  },
  "hum": {
    "value": 65.2,
    "is_valid": true
  },
  "bat": {
    "value": 87,
    "voltage": 2.95
  },
  "act_reasons": ["button", "periodic"],
  "connect_retries": 0,
  "update": {
    "status": "idle",
    "has_update": false,
    "new_version": "20221027-091427/v1.12.1-ga9117d3",
    "old_version": "20221027-091427/v1.12.1-ga9117d3"
  },
  "ram_total": 51416,
  "ram_free": 40356,
  "fs_size": 233681,
  "fs_free": 162648,
  "uptime": 120
}
```

### Estrutura de Dados - Temperatura

```json
{
  "tmp": {
    "tC": 24.5,              // Temperatura em Celsius
    "tF": 76.1,              // Temperatura em Fahrenheit
    "is_valid": true         // Leitura valida
  }
}
```

### Estrutura de Dados - Umidade

```json
{
  "hum": {
    "value": 65.2,           // Umidade relativa (%)
    "is_valid": true         // Leitura valida
  }
}
```

### Estrutura de Dados - Bateria

```json
{
  "bat": {
    "value": 87,             // Nivel de bateria (%)
    "voltage": 2.95          // Tensao da bateria (V)
  }
}
```

### Razoes de Ativacao

O campo `act_reasons` indica porque o dispositivo acordou:

- `"button"` - Botao pressionado
- `"periodic"` - Wakeup periodico (padrao: 12h)
- `"temperature"` - Mudanca de temperatura alem do threshold
- `"humidity"` - Mudanca de umidade alem do threshold
- `"poweron"` - Primeiro boot ou insercao de bateria

### URL de Relatorio (Report URL)

Como o H&T e a bateria, a melhor abordagem e configurar uma **Report URL** para receber dados via push quando o dispositivo acorda.

**Configuracao:**

```bash
curl http://10.1.100.20/settings -d 'report_url=http://10.1.100.100:8080/api/shelly/report'
```

**Formato da requisicao enviada pelo H&T:**

```
GET http://10.1.100.100:8080/api/shelly/report?hum=65.2&temp=24.5&bat=87&id=shellyht-E8DB84XXXXXX
```

**Parametros automaticos:**
- `temp` - Temperatura (C ou F conforme configuracao)
- `hum` - Umidade (%)
- `bat` - Bateria (%)
- `id` - Device ID

### Frequencia de Atualizacao

| Condicao | Intervalo |
|----------|-----------|
| Valores nao mudam | 12 horas |
| Mudanca de temperatura > threshold | ~5-6 minutos |
| Mudanca de umidade > threshold | ~5-6 minutos |
| Pressao do botao | Imediato |

**Thresholds configuráveis em `/settings`:**
- `temperature_threshold` (padrao: 1.0°C)
- `humidity_threshold` (padrao: 5.0%)

---

## Shelly 1 - API Detalhada

### Informacoes do Dispositivo

**Endpoint:** `GET http://10.1.100.X/shelly`

```json
{
  "type": "SHSW-1",
  "mac": "A4CF12XXXXXX",
  "auth": false,
  "fw": "20221027-091957/v1.12.1-ga9117d3",
  "discoverable": true,
  "longid": 1,
  "num_outputs": 1
}
```

### Status Completo

**Endpoint:** `GET http://10.1.100.X/status`

```json
{
  "wifi_sta": {
    "connected": true,
    "ssid": "AQUARIO_WIFI",
    "ip": "10.1.100.30",
    "rssi": -45
  },
  "cloud": {
    "enabled": true,
    "connected": true
  },
  "mqtt": {
    "connected": false
  },
  "time": "10:15",
  "unixtime": 1699869300,
  "serial": 156,
  "has_update": false,
  "mac": "A4CF12XXXXXX",
  "relays": [{
    "ison": false,
    "has_timer": false,
    "timer_started": 0,
    "timer_duration": 0,
    "timer_remaining": 0,
    "overpower": false,
    "source": "input"
  }],
  "inputs": [{
    "input": 0,
    "event": "",
    "event_cnt": 0
  }],
  "temperature": 32.45,
  "overtemperature": false,
  "tmp": {
    "tC": 32.45,
    "tF": 90.41,
    "is_valid": true
  },
  "update": {
    "status": "idle",
    "has_update": false
  },
  "ram_total": 50592,
  "ram_free": 38420,
  "fs_size": 233681,
  "fs_free": 165892,
  "uptime": 345678
}
```

### Estrutura de Dados - Inputs

```json
{
  "input": 0,                // Estado da entrada (0=aberto, 1=fechado)
  "event": "",               // Ultimo evento (S/L/SS/SSS)
  "event_cnt": 0             // Contador de eventos
}
```

**Eventos de input:**
- `S` - Short press (< 800ms)
- `L` - Long press (> 800ms)
- `SS` - Double short press
- `SSS` - Triple short press

### Comandos de Controle

Identicos ao Shelly Plug S:

```bash
# Ligar
curl http://10.1.100.30/relay/0?turn=on

# Desligar
curl http://10.1.100.30/relay/0?turn=off

# Toggle
curl http://10.1.100.30/relay/0?turn=toggle

# Ligar com timer de 30 segundos
curl http://10.1.100.30/relay/0?turn=on&timer=30
```

### Sensor de Temperatura Externo

O Shelly 1 suporta sensores DS18B20 externos (conector addon).

Quando conectado, aparece em `/status`:

```json
{
  "ext_sensors": {
    "temperature_unit": "C"
  },
  "ext_temperature": {
    "0": {
      "hwID": "285ca347321901c7",
      "tC": 19.06,
      "tF": 66.31
    }
  },
  "ext_humidity": {}
}
```

---

## Protocolo MQTT

### Configuracao MQTT

**Via HTTP API:**

```bash
# Verificar status MQTT
curl http://10.1.100.10/settings

# Habilitar MQTT (Gen1)
curl http://10.1.100.10/settings -d 'mqtt_enable=true' \
  -d 'mqtt_server=10.1.100.5:1883' \
  -d 'mqtt_user=shelly' \
  -d 'mqtt_pass=password'
```

**Importante:** Habilitar MQTT desabilita o Shelly Cloud.

### Estrutura de Topicos Gen1

#### Topico de Anuncio

Quando o dispositivo conecta ao broker MQTT:

**Topico:** `shellies/announce`

```json
{
  "id": "shellyplug-s-4022D883XXXX",
  "model": "SHPLG-S",
  "mac": "4022D883XXXX",
  "ip": "10.1.100.10",
  "fw_ver": "20221027-101131/v1.12.1-ga9117d3",
  "new_fw": false
}
```

#### Topicos de Status - Shelly Plug S / Shelly 1

| Topico | Payload | Descricao |
|--------|---------|-----------|
| `shellies/<device-id>/online` | `true` / `false` | Status de conexao |
| `shellies/<device-id>/relay/0` | `on` / `off` | Estado do rele |
| `shellies/<device-id>/relay/0/power` | `840.85` | Potencia (W) |
| `shellies/<device-id>/relay/0/energy` | `594.40` | Energia (Wh) |
| `shellies/<device-id>/temperature` | `39.03` | Temperatura interna (C) |
| `shellies/<device-id>/overtemperature` | `0` / `1` | Alerta de superaquecimento |

#### Topicos de Comando - Shelly Plug S / Shelly 1

| Topico | Payload | Descricao |
|--------|---------|-----------|
| `shellies/<device-id>/relay/0/command` | `on` | Liga rele |
| `shellies/<device-id>/relay/0/command` | `off` | Desliga rele |
| `shellies/<device-id>/relay/0/command` | `toggle` | Alterna rele |

**Exemplo:**

```bash
# Publicar comando para ligar
mosquitto_pub -h 10.1.100.5 -t 'shellies/shellyplug-s-4022D883XXXX/relay/0/command' -m 'on'
```

#### Topicos de Status - Shelly H&T

| Topico | Payload | Descricao |
|--------|---------|-----------|
| `shellies/<device-id>/online` | `true` / `false` | Status de conexao |
| `shellies/<device-id>/sensor/temperature` | `24.5` | Temperatura (C) |
| `shellies/<device-id>/sensor/humidity` | `65.2` | Umidade (%) |
| `shellies/<device-id>/sensor/battery` | `87` | Bateria (%) |
| `shellies/<device-id>/sensor/act_reasons` | `["periodic"]` | Razoes de ativacao |

#### Comando Broadcast

Enviar comandos para todos os dispositivos:

**Topico:** `shellies/command`

**Payload:**
```json
{
  "turn": "off"
}
```

### QoS Recomendado

| Tipo de Mensagem | QoS | Razao |
|------------------|-----|-------|
| Status updates | 0 | Alta frequencia, nao critico |
| Comandos de controle | 1 | Garantir entrega |
| Alertas criticos | 2 | Garantir entrega unica |

### Retained Messages

Topicos que devem ter `retained=true`:
- `shellies/<device-id>/online`
- `shellies/<device-id>/relay/0`

Topicos que NAO devem ter `retained=true`:
- Comandos
- Leituras instantaneas (power, temperature)

---

## Protocolo CoAP

### Visao Geral

- **Porta:** 5683 UDP
- **Multicast:** 224.0.1.187:5683
- **Proposito:** Status updates em tempo real sem polling

### Descoberta de Dispositivos

Shelly devices enviam mensagens multicast periodicamente:

```bash
# Escutar mensagens CoAP
tcpdump -i any -n udp port 5683
```

### Configuracao Unicast (Recomendado)

Quando multicast nao funciona (VLANs, Mesh WiFi):

**Via Web Interface:**
1. Settings > Advanced Developer Settings
2. CoIoT peer: `10.1.100.100:5683` (IP do servidor)

**Via HTTP API:**

```bash
curl http://10.1.100.10/settings -d 'coiot_peer=10.1.100.100:5683'
```

### Estrutura de Mensagens CoAP

Mensagens CoAP contem arrays de valores com IDs especificos:

**Exemplo de mensagem (Shelly Plug S):**

```
CoIoT v1
Device: shellyplug-s-4022D883XXXX
Status codes:
  1101: relay/0 = 1 (on)
  4101: power = 840.85 W
  4103: energy = 35664 Watt-minute
  6102: temperature = 39.03 C
```

### CoIoT Status Codes

| Code | Descricao | Unidade |
|------|-----------|---------|
| 1101 | Relay 0 state | 0/1 |
| 1102 | Relay 1 state | 0/1 |
| 3101 | Temperature | C |
| 3102 | Humidity | % |
| 4101 | Power | W |
| 4103 | Energy | Watt-minute |
| 6102 | Internal temperature | C |
| 7101 | Battery | % |

---

## Rate Limits e Boas Praticas

### Limites Identificados

| Limite | Valor | Descricao |
|--------|-------|-----------|
| Concurrent API calls | 5 | Maximo de chamadas simultâneas |
| Request size | 8192 bytes | Tamanho maximo (URL + headers + body) |
| Headers | 15 max | Maximo de cabecalhos HTTP |
| Header value size | 1024 bytes | Tamanho maximo por cabecalho |

### Intervalos de Polling Recomendados

| Dispositivo | Tipo de Dado | Intervalo Minimo | Intervalo Recomendado |
|-------------|--------------|------------------|----------------------|
| Shelly Plug S | Relay status | 1 segundo | 5 segundos |
| Shelly Plug S | Power meter | 1 segundo | 5-10 segundos |
| Shelly Plug S | Temperature | 10 segundos | 30 segundos |
| Shelly 1 | Relay status | 1 segundo | 5 segundos |
| Shelly 1 | Input events | 1 segundo | 2 segundos |
| Shelly H&T | Temperature/Humidity | N/A | Usar Report URL |

### Estrategias de Polling Eficiente

#### 1. Polling Diferenciado

Diferentes dados com diferentes intervalos:

```python
# Pseudocodigo
schedule_every(5_seconds):
    read_relay_status()
    read_power()

schedule_every(30_seconds):
    read_temperature()

schedule_every(5_minutes):
    read_full_status()
```

#### 2. Event-Driven com Fallback

Priorizar eventos push, com polling como backup:

```python
# Configurar Report URL no Shelly H&T
http://10.1.100.100:8080/api/shelly/report

# Polling de seguranca
schedule_every(15_minutes):
    if not received_update_recently():
        poll_device()
```

#### 3. Batch Requests

Evitar multiplas chamadas simultaneas:

```python
# MAU - 10 requests simultaneos
for device in devices:
    asyncio.create_task(read_status(device))

# BOM - Limitar concorrencia
semaphore = asyncio.Semaphore(4)
for device in devices:
    async with semaphore:
        await read_status(device)
```

#### 4. Caching Inteligente

```python
cache = {}
CACHE_TTL = 5  # segundos

def read_relay_status(device_ip):
    cache_key = f"{device_ip}:relay:0"
    if cache_key in cache:
        entry = cache[cache_key]
        if time.time() - entry['timestamp'] < CACHE_TTL:
            return entry['value']

    # Fazer request HTTP
    value = http_get(f"http://{device_ip}/relay/0")
    cache[cache_key] = {
        'value': value,
        'timestamp': time.time()
    }
    return value
```

### Timeouts Recomendados

```python
import requests

TIMEOUT_CONNECT = 2.0  # segundos
TIMEOUT_READ = 5.0     # segundos

response = requests.get(
    f"http://{device_ip}/status",
    timeout=(TIMEOUT_CONNECT, TIMEOUT_READ)
)
```

### Tratamento de Erros

```python
import requests
from requests.exceptions import Timeout, ConnectionError

def safe_shelly_request(url, max_retries=2):
    for attempt in range(max_retries):
        try:
            response = requests.get(url, timeout=(2, 5))
            response.raise_for_status()
            return response.json()
        except Timeout:
            if attempt < max_retries - 1:
                time.sleep(1)
                continue
            else:
                raise
        except ConnectionError:
            # Dispositivo offline
            return None
        except requests.HTTPError as e:
            # Erro HTTP (4xx, 5xx)
            print(f"HTTP Error: {e}")
            return None
```

---

## Exemplos de Implementacao

### Python - Leitura de Status

```python
import requests
import json

class ShellyPlugS:
    def __init__(self, ip):
        self.ip = ip
        self.base_url = f"http://{ip}"
        self.timeout = (2, 5)

    def get_status(self):
        """Retorna status completo do dispositivo"""
        try:
            response = requests.get(
                f"{self.base_url}/status",
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Erro ao ler status: {e}")
            return None

    def get_relay_state(self):
        """Retorna apenas estado do rele"""
        status = self.get_status()
        if status and 'relays' in status:
            return status['relays'][0]['ison']
        return None

    def get_power(self):
        """Retorna potencia instantanea em Watts"""
        try:
            response = requests.get(
                f"{self.base_url}/meter/0",
                timeout=self.timeout
            )
            response.raise_for_status()
            data = response.json()
            return data.get('power', 0.0)
        except Exception as e:
            print(f"Erro ao ler potencia: {e}")
            return None

    def get_energy_kwh(self):
        """Retorna energia acumulada em kWh"""
        try:
            response = requests.get(
                f"{self.base_url}/meter/0",
                timeout=self.timeout
            )
            response.raise_for_status()
            data = response.json()
            # Converter Watt-minuto para kWh
            watt_minute = data.get('total', 0)
            kwh = watt_minute / 60000
            return kwh
        except Exception as e:
            print(f"Erro ao ler energia: {e}")
            return None

    def turn_on(self):
        """Liga o rele"""
        try:
            response = requests.get(
                f"{self.base_url}/relay/0?turn=on",
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Erro ao ligar: {e}")
            return None

    def turn_off(self):
        """Desliga o rele"""
        try:
            response = requests.get(
                f"{self.base_url}/relay/0?turn=off",
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Erro ao desligar: {e}")
            return None

    def toggle(self):
        """Alterna estado do rele"""
        try:
            response = requests.get(
                f"{self.base_url}/relay/0?turn=toggle",
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Erro ao alternar: {e}")
            return None

# Uso
plug = ShellyPlugS("10.1.100.10")

# Ler status
status = plug.get_status()
print(f"Rele: {'Ligado' if plug.get_relay_state() else 'Desligado'}")
print(f"Potencia: {plug.get_power()} W")
print(f"Energia: {plug.get_energy_kwh():.3f} kWh")

# Controlar
plug.turn_on()
time.sleep(10)
plug.turn_off()
```

### Python - Shelly H&T

```python
class ShellyHT:
    def __init__(self, ip):
        self.ip = ip
        self.base_url = f"http://{ip}"
        self.timeout = (2, 5)

    def get_status(self):
        """Retorna status (pode falhar se dispositivo estiver dormindo)"""
        try:
            response = requests.get(
                f"{self.base_url}/status",
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Dispositivo offline ou dormindo: {e}")
            return None

    def get_sensors(self):
        """Retorna leituras de temperatura, umidade e bateria"""
        status = self.get_status()
        if not status:
            return None

        return {
            'temperature': status.get('tmp', {}).get('tC'),
            'humidity': status.get('hum', {}).get('value'),
            'battery': status.get('bat', {}).get('value'),
            'battery_voltage': status.get('bat', {}).get('voltage'),
            'temperature_valid': status.get('tmp', {}).get('is_valid'),
            'humidity_valid': status.get('hum', {}).get('is_valid')
        }

    def set_report_url(self, url):
        """Configura URL para receber reports automaticos"""
        try:
            response = requests.post(
                f"{self.base_url}/settings",
                data={'report_url': url},
                timeout=self.timeout
            )
            response.raise_for_status()
            return True
        except Exception as e:
            print(f"Erro ao configurar report URL: {e}")
            return False

# Uso
ht = ShellyHT("10.1.100.20")
sensors = ht.get_sensors()

if sensors:
    print(f"Temperatura: {sensors['temperature']} C")
    print(f"Umidade: {sensors['humidity']} %")
    print(f"Bateria: {sensors['battery']} % ({sensors['battery_voltage']} V)")
```

### Python - Servidor HTTP para Report URL

```python
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
import json
import sqlite3
from datetime import datetime

class ShellyReportHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed_path = urlparse(self.path)

        if parsed_path.path == '/api/shelly/report':
            # Parse query parameters
            params = parse_qs(parsed_path.query)

            data = {
                'device_id': params.get('id', ['unknown'])[0],
                'temperature': float(params.get('temp', [0])[0]),
                'humidity': float(params.get('hum', [0])[0]),
                'battery': int(params.get('bat', [0])[0]),
                'timestamp': datetime.now().isoformat()
            }

            # Salvar no banco de dados
            self.save_to_db(data)

            # Responder
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'status': 'ok'}).encode())

            print(f"Recebido: {data}")
        else:
            self.send_response(404)
            self.end_headers()

    def save_to_db(self, data):
        conn = sqlite3.connect('shelly_data.db')
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS sensor_readings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                device_id TEXT,
                temperature REAL,
                humidity REAL,
                battery INTEGER,
                timestamp TEXT
            )
        ''')
        cursor.execute('''
            INSERT INTO sensor_readings
            (device_id, temperature, humidity, battery, timestamp)
            VALUES (?, ?, ?, ?, ?)
        ''', (
            data['device_id'],
            data['temperature'],
            data['humidity'],
            data['battery'],
            data['timestamp']
        ))
        conn.commit()
        conn.close()

# Executar servidor
server = HTTPServer(('0.0.0.0', 8080), ShellyReportHandler)
print('Servidor rodando na porta 8080...')
server.serve_forever()
```

### Python - Cliente MQTT

```python
import paho.mqtt.client as mqtt
import json

class ShellyMQTTClient:
    def __init__(self, broker_host, broker_port=1883):
        self.client = mqtt.Client()
        self.broker_host = broker_host
        self.broker_port = broker_port
        self.devices = {}

        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message

    def on_connect(self, client, userdata, flags, rc):
        print(f"Conectado ao broker MQTT com codigo {rc}")
        # Subscrever a todos os topicos Shelly
        self.client.subscribe("shellies/#")

    def on_message(self, client, userdata, msg):
        topic = msg.topic
        payload = msg.payload.decode()

        print(f"Topico: {topic}")
        print(f"Payload: {payload}")

        # Parse topic
        parts = topic.split('/')
        if len(parts) < 2:
            return

        if parts[1] == 'announce':
            # Novo dispositivo anunciado
            device_info = json.loads(payload)
            device_id = device_info['id']
            self.devices[device_id] = device_info
            print(f"Dispositivo descoberto: {device_id}")

        elif len(parts) >= 3:
            device_id = parts[1]

            if parts[2] == 'online':
                print(f"{device_id} - Online: {payload}")

            elif parts[2] == 'relay' and len(parts) >= 4:
                relay_num = parts[3]
                if len(parts) == 4:
                    # Estado do rele
                    print(f"{device_id} - Rele {relay_num}: {payload}")
                elif parts[4] == 'power':
                    print(f"{device_id} - Potencia: {payload} W")
                elif parts[4] == 'energy':
                    print(f"{device_id} - Energia: {payload} Wh")

            elif parts[2] == 'sensor':
                sensor_type = parts[3]
                print(f"{device_id} - {sensor_type}: {payload}")

            elif parts[2] == 'temperature':
                print(f"{device_id} - Temperatura: {payload} C")

    def connect(self):
        self.client.connect(self.broker_host, self.broker_port, 60)

    def start(self):
        self.client.loop_forever()

    def publish_command(self, device_id, relay_num, command):
        """Envia comando para um dispositivo"""
        topic = f"shellies/{device_id}/relay/{relay_num}/command"
        self.client.publish(topic, command)
        print(f"Comando enviado: {topic} -> {command}")

# Uso
mqtt_client = ShellyMQTTClient("10.1.100.5")
mqtt_client.connect()

# Enviar comando
mqtt_client.publish_command("shellyplug-s-4022D883XXXX", 0, "on")

# Iniciar loop
mqtt_client.start()
```

### ESP32 - MicroPython

```python
import urequests as requests
import ujson as json
import time

class ShellyPlugS:
    def __init__(self, ip):
        self.ip = ip
        self.base_url = f"http://{ip}"

    def get_status(self):
        try:
            response = requests.get(f"{self.base_url}/status", timeout=5)
            data = response.json()
            response.close()
            return data
        except Exception as e:
            print(f"Erro: {e}")
            return None

    def get_power(self):
        try:
            response = requests.get(f"{self.base_url}/meter/0", timeout=5)
            data = response.json()
            response.close()
            return data.get('power', 0)
        except Exception as e:
            print(f"Erro: {e}")
            return None

    def turn_on(self):
        try:
            response = requests.get(
                f"{self.base_url}/relay/0?turn=on",
                timeout=5
            )
            data = response.json()
            response.close()
            return data.get('ison', False)
        except Exception as e:
            print(f"Erro: {e}")
            return False

    def turn_off(self):
        try:
            response = requests.get(
                f"{self.base_url}/relay/0?turn=off",
                timeout=5
            )
            data = response.json()
            response.close()
            return not data.get('ison', True)
        except Exception as e:
            print(f"Erro: {e}")
            return False

# Uso no ESP32
plug = ShellyPlugS("10.1.100.10")

# Loop de monitoramento
while True:
    power = plug.get_power()
    if power is not None:
        print(f"Potencia: {power} W")

        # Ligar se consumo baixo
        if power < 10:
            print("Consumo baixo, ligando...")
            plug.turn_on()

    time.sleep(10)
```

### Curl - Comandos Basicos

```bash
#!/bin/bash

# Configuracao
SHELLY_PLUG_IP="10.1.100.10"
SHELLY_HT_IP="10.1.100.20"

# Funcoes
get_status() {
    curl -s "http://$1/status" | jq '.'
}

get_power() {
    curl -s "http://$1/meter/0" | jq '.power'
}

get_energy_kwh() {
    TOTAL=$(curl -s "http://$1/meter/0" | jq '.total')
    echo "scale=3; $TOTAL / 60000" | bc
}

turn_on() {
    curl -s "http://$1/relay/0?turn=on" | jq '.ison'
}

turn_off() {
    curl -s "http://$1/relay/0?turn=off" | jq '.ison'
}

# Uso
echo "Status do Plug:"
get_status $SHELLY_PLUG_IP

echo ""
echo "Potencia: $(get_power $SHELLY_PLUG_IP) W"
echo "Energia: $(get_energy_kwh $SHELLY_PLUG_IP) kWh"

echo ""
echo "Ligando rele..."
turn_on $SHELLY_PLUG_IP

sleep 5

echo ""
echo "Desligando rele..."
turn_off $SHELLY_PLUG_IP
```

---

## Troubleshooting

### Dispositivo nao responde

1. Verificar conectividade:
   ```bash
   ping 10.1.100.10
   ```

2. Verificar se HTTP esta ativo:
   ```bash
   nmap -p 80 10.1.100.10
   ```

3. Verificar logs no roteador

4. Verificar se autenticacao esta habilitada

### Shelly H&T nao responde

1. Dispositivo pode estar dormindo
2. Tentar acordar pressionando o botao
3. Verificar nivel de bateria (< 20% = comportamento imprevisivel)
4. Configurar Report URL ao inves de polling

### MQTT nao conecta

1. Verificar se broker esta rodando:
   ```bash
   systemctl status mosquitto
   ```

2. Testar conectividade:
   ```bash
   mosquitto_sub -h 10.1.100.5 -t 'shellies/#' -v
   ```

3. Verificar configuracao no Shelly:
   ```bash
   curl http://10.1.100.10/settings | jq '.mqtt'
   ```

4. Verificar credenciais MQTT

### CoAP multicast nao funciona

1. Verificar se roteador bloqueia multicast
2. Verificar se dispositivos estao na mesma VLAN
3. Configurar unicast (CoIoT peer)
4. Usar polling HTTP como fallback

---

## Referências

- Documentacao Oficial Gen1: https://shelly-api-docs.shelly.cloud/gen1/
- Documentacao Oficial Gen2: https://shelly-api-docs.shelly.cloud/gen2/
- Especificacao CoIoT: https://shelly-api-docs.shelly.cloud/gen1/docs/coiot/
- MQTT Oficial: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Mqtt/

---

**Ultima atualizacao:** 2025-11-12
**Autor:** Paulo Silva
**Projeto:** Sistema de Controle de Aquario
