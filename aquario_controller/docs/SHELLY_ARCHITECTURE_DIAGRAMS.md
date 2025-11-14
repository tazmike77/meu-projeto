# Arquitetura e Diagramas - Sistema Shelly + ESP32

**Projeto:** Sistema de Controle de Aquario
**Data:** 2025-11-12

---

## Indice

1. [Topologia de Rede](#topologia-de-rede)
2. [Fluxo de Comunicacao](#fluxo-de-comunicacao)
3. [Maquina de Estados](#maquina-de-estados)
4. [Diagrama de Sequencia](#diagrama-de-sequencia)
5. [Arquitetura de Software](#arquitetura-de-software)

---

## Topologia de Rede

```
Internet
   |
   | (WAN)
   |
[Roteador WiFi]
   |
   | LAN: 10.1.100.0/24
   |
   +-------------------+-------------------+-------------------+
   |                   |                   |                   |
[ESP32 Controller]  [MQTT Broker]    [Dispositivos        [Outros
10.1.100.100         10.1.100.5       Shelly]              Clientes]
   |                   |                   |
   |                   |                   +-- Shelly Plug S (10.1.100.10) - Filtro
   |                   |                   +-- Shelly Plug S (10.1.100.11) - Aquecedor
   |                   |                   +-- Shelly Plug S (10.1.100.12) - Iluminacao
   |                   |                   +-- Shelly H&T (10.1.100.20) - Sensor Amb
   |                   |                   +-- Shelly 1 (10.1.100.30) - Alimentador
   |                   |
   +-------------------+
   | HTTP Polling
   | MQTT Pub/Sub
   | CoAP Multicast (224.0.1.187:5683)
```

---

## Fluxo de Comunicacao

### HTTP Polling (Primario)

```
ESP32                                    Shelly Device
  |                                            |
  |  GET http://10.1.100.10/status            |
  |------------------------------------------>|
  |                                            |
  |  HTTP 200 OK                               |
  |  {"relays": [{"ison": true}], ...}        |
  |<------------------------------------------|
  |                                            |
  | Parse JSON                                 |
  | Update Local State                         |
  | Execute Control Logic                      |
  |                                            |
  |  GET http://10.1.100.10/relay/0?turn=on   |
  |------------------------------------------>|
  |                                            |
  |  HTTP 200 OK                               |
  |  {"ison": true, "source": "http"}         |
  |<------------------------------------------|
  |                                            |
  | Confirm State Change                       |
  | Log Action                                 |
```

### MQTT Pub/Sub (Secundario)

```
ESP32              MQTT Broker              Shelly Device
  |                     |                         |
  | CONNECT             |                         |
  |-------------------->|                         |
  |                     |                         |
  | SUBSCRIBE           |                         |
  | shellies/#          |                         |
  |-------------------->|                         |
  |                     |                         |
  |                     |  CONNECT                |
  |                     |<------------------------|
  |                     |                         |
  |                     |  PUBLISH                |
  |                     |  shellies/announce      |
  |                     |<------------------------|
  |                     |                         |
  | RECEIVE             |                         |
  | shellies/announce   |                         |
  |<--------------------|                         |
  |                     |                         |
  | Process Device Info |                         |
  |                     |                         |
  | PUBLISH             |                         |
  | shellies/<id>/      |                         |
  | relay/0/command     |                         |
  | payload: "on"       |                         |
  |-------------------->|                         |
  |                     |                         |
  |                     |  RECEIVE                |
  |                     |  shellies/<id>/         |
  |                     |  relay/0/command        |
  |                     |------------------------>|
  |                     |                         |
  |                     |  Execute Command        |
  |                     |                         |
  |                     |  PUBLISH                |
  |                     |  shellies/<id>/relay/0  |
  |                     |  payload: "on"          |
  |                     |<------------------------|
  |                     |                         |
  | RECEIVE             |                         |
  | shellies/<id>/      |                         |
  | relay/0             |                         |
  |<--------------------|                         |
  |                     |                         |
  | Confirm State       |                         |
```

### CoAP Multicast (Opcional)

```
Shelly Device                        ESP32 Controller
  |                                         |
  | [Periodic Status Update]                |
  | Multicast to 224.0.1.187:5683           |
  | CoIoT packet with status data           |
  |---------------------------------------->|
  |                                         |
  |                                  Parse CoIoT
  |                                  Update Cache
  |                                  No Response Needed
```

---

## Maquina de Estados

### Estado do Dispositivo

```
                    +---------------+
                    |  UNKNOWN      |
                    |  (Boot)       |
                    +-------+-------+
                            |
                            | Discovery/First Request
                            v
                    +---------------+
           +------->|  ONLINE       |<-------+
           |        |  (Operational)|        |
           |        +-------+-------+        |
           |                |                |
           |                | Network Error  | Recovery
           |                v                |
           |        +---------------+        |
           +--------|  OFFLINE      |--------+
           |        |  (Unreachable)|        |
           |        +-------+-------+        |
           |                |                |
           |                | Max Retries    | Manual Reset
           |                v                |
           |        +---------------+        |
           +--------|  FAILED       |--------+
                    |  (Needs Reset)|
                    +---------------+

Transicoes:
- UNKNOWN -> ONLINE: Primeira comunicacao bem-sucedida
- ONLINE -> OFFLINE: Erro de rede ou timeout
- OFFLINE -> ONLINE: Comunicacao restaurada
- OFFLINE -> FAILED: Numero maximo de tentativas excedido
- FAILED -> ONLINE: Reset manual ou automatico bem-sucedido
```

### Estado do Rele

```
                    +---------------+
                    |   OFF         |
                    +-------+-------+
                            |
                            | Command: ON
                            | or Timer Start
                            v
                    +---------------+
           +------->|   ON          |
           |        +-------+-------+
           |                |
           |                | Command: OFF
           |                | or Timer Expired
           |                v
           |        +---------------+
           +--------|   OFF         |
                    +-------+-------+
                            |
                            | Command: TOGGLE
                            v
                    +---------------+
                    |   ON          |
                    +---------------+

Estados Especiais:
- ON + has_timer=true: Auto-desligamento pendente
- overpower=true: Sobrecarga detectada (qualquer estado)
```

### Fluxo de Controle de Temperatura

```
                    +---------------+
                    |  MONITORING   |
                    +-------+-------+
                            |
                            | Read Temperature
                            v
                    +---------------+
                    |  EVALUATE     |
                    +-------+-------+
                            |
                +----------+----------+
                |                     |
    Temp < Setpoint - Hyst    Temp > Setpoint + Hyst
                |                     |
                v                     v
        +---------------+     +---------------+
        |  HEATING      |     |  COOLING      |
        |  (Heater ON)  |     |  (Heater OFF) |
        +-------+-------+     +-------+-------+
                |                     |
                +----------+----------+
                           |
                           v
                    +---------------+
                    |  WAIT         |
                    |  (Delay)      |
                    +-------+-------+
                            |
                            v
                    +---------------+
                    |  MONITORING   |
                    +---------------+

Parametros:
- Setpoint: 26.0 C
- Hysteresis: 0.5 C
- Wait Delay: 10 segundos
```

---

## Diagrama de Sequencia

### Inicializacao do Sistema

```
ESP32           ShellyManager    Shelly1    Shelly2    Shelly3
  |                  |              |          |          |
  | Boot             |              |          |          |
  |----------------->|              |          |          |
  |                  |              |          |          |
  | Connect WiFi     |              |          |          |
  |----------------->|              |          |          |
  |                  |              |          |          |
  | Init Manager     |              |          |          |
  |----------------->|              |          |          |
  |                  |              |          |          |
  |                  | Add Devices  |          |          |
  |                  |------------->|          |          |
  |                  |              |          |          |
  |                  | Discovery    |          |          |
  |                  |------------->|--------->|--------->|
  |                  |              |          |          |
  |                  | GET /shelly  |          |          |
  |                  |------------->|          |          |
  |                  |              |          |          |
  |                  | Response     |          |          |
  |                  |<-------------|          |          |
  |                  |              |          |          |
  |                  | GET /shelly  |          |          |
  |                  |-------------------->    |          |
  |                  |              |          |          |
  |                  | Response     |          |          |
  |                  |<--------------------    |          |
  |                  |              |          |          |
  |                  | GET /shelly  |          |          |
  |                  |------------------------------>     |
  |                  |              |          |          |
  |                  | Response     |          |          |
  |                  |<------------------------------     |
  |                  |              |          |          |
  | Devices Ready    |              |          |          |
  |<-----------------|              |          |          |
  |                  |              |          |          |
  | Start Polling    |              |          |          |
  |----------------->|              |          |          |
  |                  |              |          |          |
  |                  | Timer Init   |          |          |
  |                  |------------->|          |          |
  |                  |              |          |          |
```

### Ciclo de Controle de Temperatura

```
ESP32      ShellyManager   Aquecedor   TempSensor
  |              |              |           |
  | Control      |              |           |
  | Cycle        |              |           |
  |------------->|              |           |
  |              |              |           |
  | Read Temp    |              |           |
  |------------------------------------>    |
  |              |              |           |
  | Temp: 25.3C  |              |           |
  |<------------------------------------    |
  |              |              |           |
  | Evaluate     |              |           |
  | (< 25.5C)    |              |           |
  |              |              |           |
  | Update       |              |           |
  | Aquecedor    |              |           |
  |------------->|              |           |
  |              |              |           |
  |              | GET /status  |           |
  |              |------------->|           |
  |              |              |           |
  |              | Response     |           |
  |              | ison: false  |           |
  |              |<-------------|           |
  |              |              |           |
  |              | GET /relay/0 |           |
  |              | ?turn=on     |           |
  |              |------------->|           |
  |              |              |           |
  |              | Relay ON     |           |
  |              |              |           |
  |              | Response     |           |
  |              | ison: true   |           |
  |              |<-------------|           |
  |              |              |           |
  | State        |              |           |
  | Updated      |              |           |
  |<-------------|              |           |
  |              |              |           |
  | Log Action   |              |           |
  |              |              |           |
```

---

## Arquitetura de Software

### Camadas de Software (ESP32)

```
+-------------------------------------------------------+
|                   Application Layer                    |
|  - Aquario Controller Logic                           |
|  - Temperature Control                                 |
|  - Lighting Schedule                                   |
|  - Power Monitoring                                    |
+-------------------------------------------------------+
                          |
                          v
+-------------------------------------------------------+
|                  Device Manager Layer                  |
|  - ShellyManager                                      |
|  - Device Discovery                                    |
|  - State Synchronization                               |
|  - Health Monitoring                                   |
+-------------------------------------------------------+
                          |
                          v
+-------------------------------------------------------+
|                  Device Driver Layer                   |
|  - ShellyPlugS Driver                                 |
|  - ShellyHT Driver                                    |
|  - Shelly1 Driver                                     |
+-------------------------------------------------------+
                          |
                          v
+-------------------------------------------------------+
|               Communication Protocol Layer             |
|  - HTTP Client                                        |
|  - MQTT Client (opcional)                             |
|  - CoAP Client (opcional)                             |
|  - JSON Parser                                        |
+-------------------------------------------------------+
                          |
                          v
+-------------------------------------------------------+
|                    Network Layer                       |
|  - WiFi Stack                                         |
|  - TCP/IP                                             |
|  - UDP (CoAP)                                         |
+-------------------------------------------------------+
```

### Modulos de Software

```
aquario_controller/
|
+-- main.py                    # Entry point
|
+-- shelly/
|   +-- __init__.py
|   +-- device.py              # Base class
|   +-- plug_s.py              # Shelly Plug S driver
|   +-- ht.py                  # Shelly H&T driver
|   +-- shelly1.py             # Shelly 1 driver
|   +-- manager.py             # Device manager
|
+-- control/
|   +-- __init__.py
|   +-- temperature.py         # Temperature controller
|   +-- lighting.py            # Lighting scheduler
|   +-- power.py               # Power monitor
|
+-- utils/
|   +-- __init__.py
|   +-- state.py               # State persistence
|   +-- cache.py               # Request cache
|   +-- watchdog.py            # Health monitor
|   +-- recovery.py            # Error recovery
|
+-- config/
|   +-- devices.json           # Device configuration
|   +-- settings.json          # System settings
|
+-- logs/
    +-- system.log
    +-- devices.log
```

### Fluxo de Dados

```
                    [Sensores Locais]
                           |
                           | ADC Read
                           v
                    [ESP32 Controller]
                           |
                           | Process
                           v
                    [Control Logic]
                     /            \
                    /              \
                   v                v
            [Shelly Plug S]    [Shelly 1]
            (Aquecedor)        (Alimentador)
                   |                |
                   | Execute         | Execute
                   v                v
            [Load Control]     [Relay Control]
                   |                |
                   v                v
            [Power Meter]      [Feedback]
                   |                |
                   +-------+--------+
                           |
                           v
                    [Data Logging]
                           |
                           v
                    [SD Card/Flash]
```

### Threading Model (MicroPython)

```
Main Thread                Timer Thread           (Opcional) MQTT Thread
     |                          |                          |
     | Init                     |                          |
     |------------------------->|                          |
     |                          |                          |
     |                          | Start                    |
     |                          | Polling                  |
     |                          |------------------------->|
     |                          |                          |
     | Control Loop             | Update                   | MQTT Loop
     |                          | Devices                  |
     |   +----------------+     |   +----------------+     |   +----------------+
     |   | Read Sensors   |     |   | HTTP GET       |     |   | Wait Message   |
     |   | Process Logic  |     |   | Parse JSON     |     |   | Process Topic  |
     |   | Execute Actions|     |   | Update Cache   |     |   | Publish Status |
     |   | Sleep(10s)     |     |   | Sleep(10s)     |     |   | Sleep(100ms)   |
     |   +----------------+     |   +----------------+     |   +----------------+
     |         |                |         |                |         |
     |         v                |         v                |         v
     |   Loop Forever           |   Loop Forever           |   Loop Forever
```

---

## Padroes de Comunicacao

### Request-Response Pattern (HTTP)

```
CLIENT                              SERVER
  |                                   |
  | Request                           |
  | GET /status                       |
  |---------------------------------->|
  |                                   |
  |                            Process Request
  |                            Read Device State
  |                            Generate JSON
  |                                   |
  | Response                          |
  | HTTP 200                          |
  | {"relays": [...]}                 |
  |<----------------------------------|
  |                                   |
  | Parse Response                    |
  | Update Local State                |
```

### Publish-Subscribe Pattern (MQTT)

```
PUBLISHER                   BROKER                   SUBSCRIBER
  |                           |                          |
  | PUBLISH                   |                          |
  | topic: status             |                          |
  | payload: {"temp": 26.0}   |                          |
  |-------------------------->|                          |
  |                           |                          |
  |                           | Forward                  |
  |                           | to Subscribers           |
  |                           |------------------------->|
  |                           |                          |
  |                           |                   Process Message
  |                           |                   Update Display
```

### Observer Pattern (Device State)

```
Device State                        Observers
     |                                  |
     | State Change                    |
     | (relay ON -> OFF)               |
     |                                  |
     +--------------------------------->|
     |                                  |
     |                          Notify All Observers
     |                                  |
     |                          +-------+-------+
     |                          |       |       |
     |                          v       v       v
     |                    Logger  Display  Cloud
     |                          |       |       |
     |                    Log   Update  Upload
     |                    Event Screen  Status
```

---

## Cenarios de Falha e Recuperacao

### Cenario 1: Perda de Rede Temporaria

```
ESP32                          Shelly Device
  |                                  |
  | GET /status                      |
  |--------------------------------->| X (Network Down)
  |                                  |
  | Timeout (5s)                     |
  |                                  |
  | Retry #1                         |
  |--------------------------------->| X (Network Down)
  |                                  |
  | Timeout (5s)                     |
  |                                  |
  | Retry #2                         |
  |--------------------------------->| X (Network Down)
  |                                  |
  | Timeout (5s)                     |
  |                                  |
  | Mark as OFFLINE                  |
  | Use Last Known State             |
  | Set Watchdog Timer               |
  |                                  |
  | ... Wait ...                     |
  |                                  |
  | Watchdog Trigger                 |
  |                                  |
  | GET /status                      |
  |--------------------------------->| (Network Restored)
  |                                  |
  | Response OK                      |
  |<---------------------------------|
  |                                  |
  | Mark as ONLINE                   |
  | Sync State                       |
```

### Cenario 2: Dispositivo Reiniciado

```
ESP32                          Shelly Device
  |                                  |
  | Polling (Normal)                 |
  |<-------------------------------->|
  |                                  |
  |                                  | REBOOT
  |                                  | (Power Loss)
  |                                  |
  | GET /status                      |
  |--------------------------------->| X (Booting)
  |                                  |
  | Timeout                          |
  |                                  |
  | ... Device Offline ...           |
  |                                  |
  |                                  | Boot Complete
  |                                  | WiFi Connect
  |                                  |
  | GET /status                      |
  |--------------------------------->|
  |                                  |
  | Response OK                      |
  |<---------------------------------|
  |                                  |
  | Detect State Mismatch            |
  | Expected: ON, Actual: OFF        |
  |                                  |
  | GET /relay/0?turn=on             |
  |--------------------------------->|
  |                                  |
  | State Restored                   |
  |<---------------------------------|
```

---

**Ultima atualizacao:** 2025-11-12
**Autor:** Paulo Silva
