# Documentacao Completa - Protocolos de Comunicacao Shelly

**Projeto:** Sistema de Controle de Aquario com ESP32
**Data:** 2025-11-12
**Rede:** 10.1.100.0/24

---

## Visao Geral

Esta documentacao completa fornece todos os detalhes necessarios para integrar dispositivos Shelly (Plug S, H&T, Shelly 1) com um controller ESP32 usando protocolos HTTP, MQTT e CoAP.

---

## Documentos Disponiveis

### 1. SHELLY_API_DOCUMENTATION.md

**Descricao:** Documentacao completa e detalhada da API HTTP dos dispositivos Shelly Gen1

**Conteudo:**
- Especificacao completa dos endpoints HTTP
- Estruturas JSON de requests e responses
- Exemplos praticos para cada dispositivo:
  - Shelly Plug S (controle de rele + medicao de energia)
  - Shelly H&T (temperatura/umidade/bateria)
  - Shelly 1 (controle de rele simples)
- Configuracao MQTT com estrutura de topicos
- Protocolo CoAP e multicast
- Rate limits e boas praticas de polling
- Exemplos de codigo em Python, Bash e Curl

**Casos de Uso:**
- Referencia para implementacao de API
- Entender estruturas de dados JSON
- Configurar comunicacao MQTT
- Otimizar estrategias de polling

**Arquivo:** `/home/psilva/projetosAi/esp32/aquario_controller/docs/SHELLY_API_DOCUMENTATION.md`

---

### 2. SHELLY_ESP32_IMPLEMENTATION_GUIDE.md

**Descricao:** Guia pratico de implementacao para ESP32 (MicroPython e Arduino C++)

**Conteudo:**
- Arquitetura recomendada do sistema
- Classes completas em MicroPython:
  - ShellyDevice (base class)
  - ShellyPlugS
  - ShellyHT
  - Shelly1
  - ShellyManager
- Implementacao em Arduino C++
- Sistema completo de controle de aquario
- Estrategias de sincronizacao de estado
- Tratamento de falhas e recuperacao automatica
- Otimizacoes de performance (cache, polling adaptativo)

**Casos de Uso:**
- Implementar drivers de dispositivos Shelly
- Criar sistema de controle automatizado
- Gerenciar multiplos dispositivos
- Implementar recuperacao de falhas

**Arquivo:** `/home/psilva/projetosAi/esp32/aquario_controller/docs/SHELLY_ESP32_IMPLEMENTATION_GUIDE.md`

---

### 3. SHELLY_QUICK_REFERENCE.md

**Descricao:** Referencia rapida com comandos e estruturas essenciais

**Conteudo:**
- Endpoints HTTP mais usados
- Estruturas JSON resumidas
- Topicos MQTT
- Rate limits
- Intervalos de polling recomendados
- Exemplos minimos de codigo
- Comandos curl prontos
- Troubleshooting basico
- Checklist de implementacao

**Casos de Uso:**
- Consulta rapida durante desenvolvimento
- Copiar/colar comandos prontos
- Verificar sintaxe de endpoints
- Troubleshooting rapido

**Arquivo:** `/home/psilva/projetosAi/esp32/aquario_controller/docs/SHELLY_QUICK_REFERENCE.md`

---

### 4. SHELLY_TEST_SUITE.md

**Descricao:** Suite completa de testes para validacao dos dispositivos

**Conteudo:**
- Testes de conectividade (descoberta, portas)
- Testes de API HTTP (status, controle, medicao)
- Testes de performance (latencia, carga)
- Testes de confiabilidade (stress, reconexao)
- Testes MQTT
- Scripts bash prontos
- Script Python completo de validacao
- Checklist de execucao

**Casos de Uso:**
- Validar instalacao de dispositivos
- Testar comunicacao e performance
- Diagnosticar problemas
- Verificar estabilidade do sistema
- Teste de carga e stress

**Arquivo:** `/home/psilva/projetosAi/esp32/aquario_controller/docs/SHELLY_TEST_SUITE.md`

---

### 5. SHELLY_ARCHITECTURE_DIAGRAMS.md

**Descricao:** Diagramas visuais e arquitetura do sistema

**Conteudo:**
- Topologia de rede
- Fluxos de comunicacao (HTTP, MQTT, CoAP)
- Maquinas de estado (dispositivo, rele, controle)
- Diagramas de sequencia
- Arquitetura de software em camadas
- Estrutura de modulos
- Fluxo de dados
- Threading model
- Padroes de comunicacao
- Cenarios de falha e recuperacao

**Casos de Uso:**
- Entender arquitetura geral
- Visualizar fluxos de comunicacao
- Planejar implementacao
- Documentar sistema
- Apresentacoes e explicacoes

**Arquivo:** `/home/psilva/projetosAi/esp32/aquario_controller/docs/SHELLY_ARCHITECTURE_DIAGRAMS.md`

---

## Resumo Tecnico

### Dispositivos Suportados

| Dispositivo | Tipo | Funcoes | IP Exemplo |
|-------------|------|---------|------------|
| Shelly Plug S | Smart Plug | Rele + Medicao de Energia | 10.1.100.10 |
| Shelly H&T | Sensor | Temperatura + Umidade + Bateria | 10.1.100.20 |
| Shelly 1 | Rele | Controle de Rele | 10.1.100.30 |

### Protocolos Implementados

| Protocolo | Porta | Uso Primario | Confiabilidade |
|-----------|-------|--------------|----------------|
| HTTP REST | 80 TCP | Polling e controle direto | Alta |
| MQTT | 1883 TCP | Status updates em tempo real | Media |
| CoAP | 5683 UDP | Status push (multicast) | Baixa |

### Endpoints HTTP Essenciais

```bash
# Status completo
GET http://IP/status

# Controle de rele
GET http://IP/relay/0?turn=on
GET http://IP/relay/0?turn=off
GET http://IP/relay/0?turn=toggle

# Medicao de consumo
GET http://IP/meter/0
```

### Estrutura JSON Tipica (Status)

```json
{
  "wifi_sta": {"connected": true, "ip": "10.1.100.10"},
  "relays": [{"ison": true}],
  "meters": [{"power": 840.85, "total": 35664}],
  "temperature": 39.03
}
```

### Topicos MQTT (Gen1)

```
shellies/announce                          # Descoberta
shellies/<device-id>/online                # Status conexao
shellies/<device-id>/relay/0               # Estado rele
shellies/<device-id>/relay/0/command       # Comando rele
shellies/<device-id>/relay/0/power         # Potencia (W)
shellies/<device-id>/sensor/temperature    # Temperatura (H&T)
shellies/<device-id>/sensor/humidity       # Umidade (H&T)
```

### Recomendacoes de Polling

| Dado | Intervalo Minimo | Intervalo Recomendado |
|------|------------------|----------------------|
| Estado de rele | 1 segundo | 5 segundos |
| Potencia | 1 segundo | 5-10 segundos |
| Temperatura interna | 10 segundos | 30 segundos |
| H&T sensors | N/A | Usar Report URL |

### Limites Importantes

- **Requests concorrentes:** Maximo 5
- **Tamanho de request:** 8192 bytes
- **Headers:** Maximo 15
- **Timeout recomendado:** 2s connect, 5s read

---

## Guia Rapido de Implementacao

### 1. Descobrir Dispositivos

```bash
# Scan da rede
nmap -p 80 10.1.100.0/24

# Verificar se e Shelly
curl http://10.1.100.10/shelly
```

### 2. Testar Conectividade

```bash
# Status
curl http://10.1.100.10/status | jq '.'

# Controlar
curl http://10.1.100.10/relay/0?turn=on
```

### 3. Implementar Polling (Python)

```python
import requests

def poll_shelly(ip):
    response = requests.get(f"http://{ip}/status", timeout=(2, 5))
    return response.json()

# Loop
while True:
    status = poll_shelly("10.1.100.10")
    relay_on = status['relays'][0]['ison']
    power = status['meters'][0]['power']
    print(f"Relay: {relay_on}, Power: {power}W")
    time.sleep(10)
```

### 4. Implementar Polling (MicroPython)

```python
import urequests as requests
import time

def poll_shelly(ip):
    response = requests.get(f"http://{ip}/status", timeout=5)
    data = response.json()
    response.close()
    return data

# Loop
while True:
    status = poll_shelly("10.1.100.10")
    relay_on = status['relays'][0]['ison']
    print(f"Relay: {relay_on}")
    time.sleep(10)
```

### 5. Configurar MQTT (Opcional)

```bash
# Habilitar MQTT no Shelly
curl http://10.1.100.10/settings \
  -d 'mqtt_enable=true' \
  -d 'mqtt_server=10.1.100.5:1883'

# Subscrever topicos
mosquitto_sub -h 10.1.100.5 -t 'shellies/#' -v
```

---

## Troubleshooting Comum

### Problema: Dispositivo nao responde

**Diagnostico:**
```bash
ping 10.1.100.10
nmap -p 80 10.1.100.10
curl -v http://10.1.100.10/shelly
```

**Solucoes:**
1. Verificar conectividade de rede
2. Verificar IP correto
3. Verificar se autenticacao esta habilitada
4. Reiniciar dispositivo

### Problema: Timeout em requests

**Diagnostico:**
- Verificar latencia: `ping 10.1.100.10`
- Verificar RSSI WiFi no `/status`

**Solucoes:**
1. Aumentar timeout (usar 5-10s)
2. Melhorar sinal WiFi
3. Reduzir frequencia de polling
4. Implementar retry logic

### Problema: Shelly H&T nao responde

**Causa:** Dispositivo a bateria, pode estar dormindo

**Solucoes:**
1. Pressionar botao para acordar
2. Configurar Report URL ao inves de polling
3. Ajustar thresholds de temperatura/umidade
4. Verificar nivel de bateria (< 20% = problemas)

### Problema: Estado inconsistente

**Diagnostico:**
- Comparar estado local vs remoto
- Verificar campo `source` no JSON

**Solucoes:**
1. Implementar confirmacao de estado apos comando
2. Usar polling mais frequente apos mudancas
3. Persistir estado em arquivo/EEPROM
4. Implementar watchdog

---

## Proximos Passos

### Para Comecar

1. **Ler:** SHELLY_QUICK_REFERENCE.md
2. **Testar:** Executar scripts em SHELLY_TEST_SUITE.md
3. **Implementar:** Usar codigo de SHELLY_ESP32_IMPLEMENTATION_GUIDE.md

### Para Aprofundar

1. **Estudar:** SHELLY_API_DOCUMENTATION.md
2. **Visualizar:** SHELLY_ARCHITECTURE_DIAGRAMS.md
3. **Customizar:** Adaptar codigo para seu caso de uso

### Para Producao

1. Implementar logging robusto
2. Adicionar monitoramento de saude
3. Configurar alertas de falha
4. Implementar OTA updates
5. Criar dashboard de monitoramento

---

## Recursos Adicionais

### Documentacao Oficial Shelly

- Gen1 API: https://shelly-api-docs.shelly.cloud/gen1/
- Gen2 API: https://shelly-api-docs.shelly.cloud/gen2/
- CoIoT Protocol: https://shelly-api-docs.shelly.cloud/gen1/docs/coiot/
- MQTT: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Mqtt/

### Ferramentas Uteis

- **jq:** Parser JSON para linha de comando
- **curl:** Cliente HTTP
- **mosquitto_pub/sub:** Cliente MQTT
- **nmap:** Network scanner
- **tcpdump:** Packet analyzer (para CoAP)

### Instalacao de Ferramentas (Linux)

```bash
sudo apt update
sudo apt install -y curl jq nmap mosquitto-clients tcpdump
```

---

## Suporte e Contribuicoes

### Reportar Problemas

Se encontrar erros ou inconsistencias nesta documentacao:
1. Verificar versao do firmware do dispositivo
2. Testar com comandos curl diretos
3. Documentar comportamento observado
4. Comparar com documentacao oficial Shelly

### Melhorias

Sugestoes de melhorias para esta documentacao:
- Adicionar exemplos para novos dispositivos
- Incluir casos de uso especificos
- Melhorar diagramas
- Adicionar troubleshooting adicional

---

## Changelog

### 2025-11-12 - Versao Inicial

- Documentacao completa da API HTTP Gen1
- Guia de implementacao ESP32 (MicroPython + Arduino)
- Suite de testes completa
- Diagramas de arquitetura
- Referencia rapida

---

## Licenca

Esta documentacao e fornecida "como esta" para uso no projeto de Sistema de Controle de Aquario.

---

**Autor:** Paulo Silva (com assistencia de Claude Code)
**Projeto:** Sistema de Controle de Aquario - ESP32
**Data de Criacao:** 2025-11-12
**Ultima Atualizacao:** 2025-11-12
