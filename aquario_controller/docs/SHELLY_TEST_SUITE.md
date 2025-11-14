# Suite de Testes - Dispositivos Shelly

**Objetivo:** Validar comunicacao e funcionalidade dos dispositivos Shelly
**Rede:** 10.1.100.0/24

---

## Indice

1. [Testes de Conectividade](#testes-de-conectividade)
2. [Testes de API HTTP](#testes-de-api-http)
3. [Testes de Performance](#testes-de-performance)
4. [Testes de Confiabilidade](#testes-de-confiabilidade)
5. [Testes MQTT](#testes-mqtt)
6. [Scripts de Teste](#scripts-de-teste)

---

## Testes de Conectividade

### TC-001: Descobrir Dispositivos na Rede

**Objetivo:** Identificar todos os dispositivos Shelly na rede

```bash
#!/bin/bash
# test_discovery.sh

echo "=== Descobrindo dispositivos Shelly ==="
echo ""

NETWORK="10.1.100"

for i in {1..254}; do
    IP="$NETWORK.$i"

    # Ping rapido
    if ping -c 1 -W 1 $IP &> /dev/null; then
        echo -n "[$IP] Respondendo... "

        # Tentar acessar endpoint /shelly
        RESPONSE=$(curl -s -m 2 http://$IP/shelly 2>/dev/null)

        if [ $? -eq 0 ]; then
            TYPE=$(echo $RESPONSE | jq -r '.type' 2>/dev/null)
            MAC=$(echo $RESPONSE | jq -r '.mac' 2>/dev/null)
            FW=$(echo $RESPONSE | jq -r '.fw' 2>/dev/null)

            if [ "$TYPE" != "null" ]; then
                echo "SHELLY ENCONTRADO!"
                echo "  Tipo: $TYPE"
                echo "  MAC: $MAC"
                echo "  Firmware: $FW"
            else
                echo "Nao e um Shelly"
            fi
        else
            echo "Sem resposta HTTP"
        fi
    fi
done

echo ""
echo "=== Descoberta concluida ==="
```

**Resultado Esperado:**
- Lista de todos os dispositivos Shelly com IP, tipo e firmware

---

### TC-002: Verificar Portas Abertas

**Objetivo:** Confirmar servicos disponiveis

```bash
#!/bin/bash
# test_ports.sh

DEVICE_IP="10.1.100.10"

echo "=== Verificando portas do dispositivo $DEVICE_IP ==="
echo ""

# HTTP
echo -n "Porta 80 (HTTP): "
if nc -zv -w 2 $DEVICE_IP 80 2>&1 | grep -q "succeeded"; then
    echo "ABERTA"
else
    echo "FECHADA"
fi

# CoAP
echo -n "Porta 5683 (CoAP): "
if nc -zvu -w 2 $DEVICE_IP 5683 2>&1 | grep -q "succeeded"; then
    echo "ABERTA"
else
    echo "FECHADA"
fi

# MQTT (se configurado para atuar como broker, incomum)
echo -n "Porta 1883 (MQTT): "
if nc -zv -w 2 $DEVICE_IP 1883 2>&1 | grep -q "succeeded"; then
    echo "ABERTA"
else
    echo "FECHADA"
fi

echo ""
echo "=== Verificacao concluida ==="
```

**Resultado Esperado:**
- Porta 80: ABERTA
- Porta 5683: ABERTA (CoAP)
- Porta 1883: FECHADA (normal)

---

## Testes de API HTTP

### TC-003: Teste Basico de Status

**Objetivo:** Verificar resposta do endpoint /status

```bash
#!/bin/bash
# test_status.sh

DEVICE_IP="10.1.100.10"
DEVICE_NAME="Filtro"

echo "=== Testando /status de $DEVICE_NAME ($DEVICE_IP) ==="
echo ""

RESPONSE=$(curl -s -w "\n%{http_code}" http://$DEVICE_IP/status)
HTTP_CODE=$(echo "$RESPONSE" | tail -n 1)
BODY=$(echo "$RESPONSE" | sed '$d')

echo "HTTP Code: $HTTP_CODE"

if [ "$HTTP_CODE" -eq 200 ]; then
    echo "Status: OK"
    echo ""
    echo "JSON Response:"
    echo "$BODY" | jq '.'

    # Extrair informacoes chave
    echo ""
    echo "=== Informacoes Extraidas ==="
    echo "WiFi SSID: $(echo $BODY | jq -r '.wifi_sta.ssid')"
    echo "WiFi RSSI: $(echo $BODY | jq -r '.wifi_sta.rssi') dBm"
    echo "Uptime: $(echo $BODY | jq -r '.uptime') segundos"
    echo "Has Update: $(echo $BODY | jq -r '.has_update')"

    if echo "$BODY" | jq -e '.relays' > /dev/null 2>&1; then
        echo "Relay 0 State: $(echo $BODY | jq -r '.relays[0].ison')"
    fi

    if echo "$BODY" | jq -e '.meters' > /dev/null 2>&1; then
        POWER=$(echo $BODY | jq -r '.meters[0].power')
        TOTAL=$(echo $BODY | jq -r '.meters[0].total')
        KWH=$(echo "scale=3; $TOTAL / 60000" | bc)
        echo "Power: $POWER W"
        echo "Energy: $KWH kWh"
    fi

else
    echo "Status: FALHA"
    echo "Body: $BODY"
fi

echo ""
echo "=== Teste concluido ==="
```

**Resultado Esperado:**
- HTTP Code: 200
- JSON valido com todas as chaves esperadas

---

### TC-004: Teste de Controle de Rele

**Objetivo:** Validar comandos on/off/toggle

```bash
#!/bin/bash
# test_relay_control.sh

DEVICE_IP="10.1.100.10"
DEVICE_NAME="Filtro"

echo "=== Testando controle de rele de $DEVICE_NAME ($DEVICE_IP) ==="
echo ""

# Estado inicial
echo "[1] Lendo estado inicial..."
INITIAL_STATE=$(curl -s http://$DEVICE_IP/relay/0 | jq -r '.ison')
echo "Estado inicial: $INITIAL_STATE"
echo ""

# Ligar
echo "[2] Ligando rele..."
RESPONSE=$(curl -s http://$DEVICE_IP/relay/0?turn=on)
STATE=$(echo $RESPONSE | jq -r '.ison')
echo "Resposta: $RESPONSE"
echo "Estado: $STATE"

if [ "$STATE" == "true" ]; then
    echo "SUCESSO: Rele ligado"
else
    echo "FALHA: Rele nao ligou"
fi
echo ""

sleep 2

# Desligar
echo "[3] Desligando rele..."
RESPONSE=$(curl -s http://$DEVICE_IP/relay/0?turn=off)
STATE=$(echo $RESPONSE | jq -r '.ison')
echo "Resposta: $RESPONSE"
echo "Estado: $STATE"

if [ "$STATE" == "false" ]; then
    echo "SUCESSO: Rele desligado"
else
    echo "FALHA: Rele nao desligou"
fi
echo ""

sleep 2

# Toggle
echo "[4] Alternando rele (toggle)..."
RESPONSE=$(curl -s http://$DEVICE_IP/relay/0?turn=toggle)
STATE=$(echo $RESPONSE | jq -r '.ison')
echo "Resposta: $RESPONSE"
echo "Estado apos toggle: $STATE"
echo ""

sleep 2

# Timer
echo "[5] Testando timer (ligar por 5 segundos)..."
START_TIME=$(date +%s)
RESPONSE=$(curl -s "http://$DEVICE_IP/relay/0?turn=on&timer=5")
STATE=$(echo $RESPONSE | jq -r '.ison')
HAS_TIMER=$(echo $RESPONSE | jq -r '.has_timer')
TIMER_DURATION=$(echo $RESPONSE | jq -r '.timer_duration')

echo "Estado: $STATE"
echo "Has Timer: $HAS_TIMER"
echo "Timer Duration: $TIMER_DURATION segundos"

if [ "$STATE" == "true" ] && [ "$HAS_TIMER" == "true" ]; then
    echo "SUCESSO: Timer iniciado"
    echo "Aguardando 6 segundos para verificar desligamento automatico..."
    sleep 6

    STATE_AFTER=$(curl -s http://$DEVICE_IP/relay/0 | jq -r '.ison')
    if [ "$STATE_AFTER" == "false" ]; then
        echo "SUCESSO: Rele desligou automaticamente"
    else
        echo "FALHA: Rele nao desligou automaticamente"
    fi
else
    echo "FALHA: Timer nao iniciou corretamente"
fi

echo ""
echo "=== Teste concluido ==="
```

**Resultado Esperado:**
- Todos os comandos executam com sucesso
- Timer desliga automaticamente apos 5 segundos

---

### TC-005: Teste de Leitura de Consumo

**Objetivo:** Validar endpoint /meter/0

```bash
#!/bin/bash
# test_power_meter.sh

DEVICE_IP="10.1.100.10"
DEVICE_NAME="Filtro"
READINGS=10
INTERVAL=2

echo "=== Testando medicao de consumo de $DEVICE_NAME ($DEVICE_IP) ==="
echo "Leituras: $READINGS (intervalo: ${INTERVAL}s)"
echo ""

# Ligar dispositivo
echo "Ligando dispositivo..."
curl -s http://$DEVICE_IP/relay/0?turn=on > /dev/null
sleep 2

echo "Timestamp,Power(W),Total(Wh),Valid"

for i in $(seq 1 $READINGS); do
    RESPONSE=$(curl -s http://$DEVICE_IP/meter/0)

    POWER=$(echo $RESPONSE | jq -r '.power')
    TOTAL=$(echo $RESPONSE | jq -r '.total')
    VALID=$(echo $RESPONSE | jq -r '.is_valid')

    # Converter para Wh
    TOTAL_WH=$(echo "scale=2; $TOTAL / 60" | bc)

    TIMESTAMP=$(date +"%Y-%m-%d %H:%M:%S")

    echo "$TIMESTAMP,$POWER,$TOTAL_WH,$VALID"

    sleep $INTERVAL
done

echo ""
echo "=== Teste concluido ==="
```

**Resultado Esperado:**
- Leituras de potencia validas (> 0W)
- `is_valid` sempre `true`
- Energia total aumentando gradualmente

---

## Testes de Performance

### TC-006: Teste de Latencia

**Objetivo:** Medir tempo de resposta dos endpoints

```bash
#!/bin/bash
# test_latency.sh

DEVICE_IP="10.1.100.10"
ITERATIONS=20

echo "=== Testando latencia de $DEVICE_IP ==="
echo "Iteracoes: $ITERATIONS"
echo ""

echo "Endpoint,Min(ms),Max(ms),Avg(ms)"

# Teste /status
TIMES=()
for i in $(seq 1 $ITERATIONS); do
    TIME=$(curl -s -w "%{time_total}" -o /dev/null http://$DEVICE_IP/status)
    TIME_MS=$(echo "$TIME * 1000" | bc)
    TIMES+=($TIME_MS)
done

MIN=$(printf '%s\n' "${TIMES[@]}" | sort -n | head -1)
MAX=$(printf '%s\n' "${TIMES[@]}" | sort -n | tail -1)
SUM=$(IFS=+; echo "scale=2; (${TIMES[*]})" | bc)
AVG=$(echo "scale=2; $SUM / $ITERATIONS" | bc)

echo "/status,$MIN,$MAX,$AVG"

# Teste /relay/0
TIMES=()
for i in $(seq 1 $ITERATIONS); do
    TIME=$(curl -s -w "%{time_total}" -o /dev/null http://$DEVICE_IP/relay/0)
    TIME_MS=$(echo "$TIME * 1000" | bc)
    TIMES+=($TIME_MS)
done

MIN=$(printf '%s\n' "${TIMES[@]}" | sort -n | head -1)
MAX=$(printf '%s\n' "${TIMES[@]}" | sort -n | tail -1)
SUM=$(IFS=+; echo "scale=2; (${TIMES[*]})" | bc)
AVG=$(echo "scale=2; $SUM / $ITERATIONS" | bc)

echo "/relay/0,$MIN,$MAX,$AVG"

# Teste /meter/0
TIMES=()
for i in $(seq 1 $ITERATIONS); do
    TIME=$(curl -s -w "%{time_total}" -o /dev/null http://$DEVICE_IP/meter/0)
    TIME_MS=$(echo "$TIME * 1000" | bc)
    TIMES+=($TIME_MS)
done

MIN=$(printf '%s\n' "${TIMES[@]}" | sort -n | head -1)
MAX=$(printf '%s\n' "${TIMES[@]}" | sort -n | tail -1)
SUM=$(IFS=+; echo "scale=2; (${TIMES[*]})" | bc)
AVG=$(echo "scale=2; $SUM / $ITERATIONS" | bc)

echo "/meter/0,$MIN,$MAX,$AVG"

echo ""
echo "=== Teste concluido ==="
```

**Resultado Esperado:**
- Latencia media < 200ms
- Latencia maxima < 500ms

---

### TC-007: Teste de Carga

**Objetivo:** Validar limite de requests simultaneos

```bash
#!/bin/bash
# test_load.sh

DEVICE_IP="10.1.100.10"
CONCURRENT=10
TOTAL_REQUESTS=100

echo "=== Testando carga de $DEVICE_IP ==="
echo "Requests simultaneos: $CONCURRENT"
echo "Total de requests: $TOTAL_REQUESTS"
echo ""

# Usar GNU parallel (instalar: apt install parallel)
if ! command -v parallel &> /dev/null; then
    echo "ERRO: GNU parallel nao instalado"
    echo "Instale com: sudo apt install parallel"
    exit 1
fi

START_TIME=$(date +%s)

seq 1 $TOTAL_REQUESTS | parallel -j $CONCURRENT \
    "curl -s -w '%{http_code}\n' -o /dev/null http://$DEVICE_IP/status"

END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))

echo ""
echo "Tempo total: $DURATION segundos"
echo "Requests por segundo: $(echo "scale=2; $TOTAL_REQUESTS / $DURATION" | bc)"
echo ""
echo "=== Teste concluido ==="
```

**Resultado Esperado:**
- Todos os requests retornam HTTP 200
- Sem timeouts
- Taxa de sucesso: 100%

---

## Testes de Confiabilidade

### TC-008: Teste de Estresse (Stress Test)

**Objetivo:** Verificar comportamento sob carga continua

```bash
#!/bin/bash
# test_stress.sh

DEVICE_IP="10.1.100.10"
DURATION=300  # 5 minutos
INTERVAL=0.5  # 500ms

echo "=== Teste de estresse de $DEVICE_IP ==="
echo "Duracao: $DURATION segundos"
echo "Intervalo: ${INTERVAL}s"
echo ""

START_TIME=$(date +%s)
END_TIME=$((START_TIME + DURATION))

SUCCESS_COUNT=0
FAIL_COUNT=0
TIMEOUT_COUNT=0

echo "Iniciando teste..."

while [ $(date +%s) -lt $END_TIME ]; do
    RESPONSE=$(curl -s -m 2 -w "%{http_code}" -o /dev/null http://$DEVICE_IP/status 2>&1)

    if [ $? -eq 0 ]; then
        if [ "$RESPONSE" == "200" ]; then
            ((SUCCESS_COUNT++))
        else
            ((FAIL_COUNT++))
        fi
    else
        ((TIMEOUT_COUNT++))
    fi

    # Alternar rele a cada 10 requests
    if [ $((SUCCESS_COUNT % 10)) -eq 0 ]; then
        curl -s http://$DEVICE_IP/relay/0?turn=toggle > /dev/null
    fi

    sleep $INTERVAL
done

echo ""
echo "=== Resultados ==="
echo "Sucesso: $SUCCESS_COUNT"
echo "Falhas: $FAIL_COUNT"
echo "Timeouts: $TIMEOUT_COUNT"
TOTAL=$((SUCCESS_COUNT + FAIL_COUNT + TIMEOUT_COUNT))
SUCCESS_RATE=$(echo "scale=2; $SUCCESS_COUNT * 100 / $TOTAL" | bc)
echo "Taxa de sucesso: ${SUCCESS_RATE}%"
echo ""
echo "=== Teste concluido ==="
```

**Resultado Esperado:**
- Taxa de sucesso > 99%
- Timeouts < 1%

---

### TC-009: Teste de Reconexao

**Objetivo:** Verificar recuperacao apos perda de conectividade

```bash
#!/bin/bash
# test_reconnection.sh

DEVICE_IP="10.1.100.10"

echo "=== Teste de reconexao de $DEVICE_IP ==="
echo ""

# Verificar estado inicial
echo "[1] Verificando conectividade inicial..."
if curl -s -m 2 http://$DEVICE_IP/status > /dev/null; then
    echo "ONLINE"
else
    echo "OFFLINE - teste abortado"
    exit 1
fi

echo ""
echo "[2] Simule uma desconexao do dispositivo (desligue WiFi ou remova energia)"
echo "Pressione ENTER quando estiver pronto..."
read

echo ""
echo "[3] Verificando desconexao..."
OFFLINE=false
for i in {1..10}; do
    if ! curl -s -m 2 http://$DEVICE_IP/status > /dev/null; then
        OFFLINE=true
        echo "Dispositivo OFFLINE confirmado"
        break
    fi
    sleep 1
done

if [ "$OFFLINE" == "false" ]; then
    echo "AVISO: Dispositivo ainda online"
fi

echo ""
echo "[4] Reconecte o dispositivo"
echo "Pressione ENTER quando estiver pronto..."
read

echo ""
echo "[5] Aguardando reconexao..."
START_TIME=$(date +%s)
RECONNECTED=false

for i in {1..60}; do
    if curl -s -m 2 http://$DEVICE_IP/status > /dev/null; then
        END_TIME=$(date +%s)
        RECOVERY_TIME=$((END_TIME - START_TIME))
        RECONNECTED=true
        echo "Dispositivo ONLINE!"
        echo "Tempo de recuperacao: $RECOVERY_TIME segundos"
        break
    fi
    echo -n "."
    sleep 1
done

echo ""

if [ "$RECONNECTED" == "true" ]; then
    echo "[6] Verificando estado pos-reconexao..."
    STATUS=$(curl -s http://$DEVICE_IP/status)
    RELAY_STATE=$(echo $STATUS | jq -r '.relays[0].ison')
    echo "Estado do rele: $RELAY_STATE"
    echo "SUCESSO: Dispositivo recuperado"
else
    echo "FALHA: Dispositivo nao reconectou em 60 segundos"
fi

echo ""
echo "=== Teste concluido ==="
```

**Resultado Esperado:**
- Reconexao automatica
- Tempo de recuperacao < 30 segundos
- Estado preservado ou previsivel

---

## Testes MQTT

### TC-010: Teste de Conexao MQTT

**Objetivo:** Verificar conectividade MQTT

```bash
#!/bin/bash
# test_mqtt_connection.sh

BROKER_IP="10.1.100.5"
BROKER_PORT=1883
DEVICE_IP="10.1.100.10"

echo "=== Testando conexao MQTT ==="
echo "Broker: $BROKER_IP:$BROKER_PORT"
echo ""

# Verificar se broker esta rodando
echo "[1] Verificando broker MQTT..."
if nc -zv -w 2 $BROKER_IP $BROKER_PORT 2>&1 | grep -q "succeeded"; then
    echo "Broker ONLINE"
else
    echo "Broker OFFLINE - teste abortado"
    exit 1
fi

# Subscrever topicos Shelly
echo ""
echo "[2] Subscrevendo topicos Shelly..."
echo "Pressione Ctrl+C para parar"
echo ""

timeout 30 mosquitto_sub -h $BROKER_IP -t 'shellies/#' -v

echo ""
echo "=== Teste concluido ==="
```

**Resultado Esperado:**
- Mensagens MQTT recebidas
- Topics: `shellies/announce`, `shellies/<id>/relay/0`, etc.

---

## Scripts de Teste

### Script Completo de Validacao

```python
#!/usr/bin/env python3
# test_shelly_complete.py

import requests
import time
import sys
from typing import Dict, List

class ShellyTester:
    def __init__(self, ip: str, name: str):
        self.ip = ip
        self.name = name
        self.base_url = f"http://{ip}"
        self.timeout = (2, 5)
        self.results = {}

    def test_connectivity(self) -> bool:
        """TC-001: Teste de conectividade basica"""
        try:
            response = requests.get(
                f"{self.base_url}/shelly",
                timeout=self.timeout
            )
            if response.status_code == 200:
                data = response.json()
                print(f"[OK] Conectividade - Tipo: {data.get('type')}")
                return True
        except Exception as e:
            print(f"[FALHA] Conectividade - {e}")
        return False

    def test_status_endpoint(self) -> bool:
        """TC-003: Teste do endpoint /status"""
        try:
            response = requests.get(
                f"{self.base_url}/status",
                timeout=self.timeout
            )
            if response.status_code == 200:
                data = response.json()
                required_keys = ['wifi_sta', 'time', 'mac']
                missing = [k for k in required_keys if k not in data]
                if not missing:
                    print(f"[OK] Endpoint /status - Todas as chaves presentes")
                    return True
                else:
                    print(f"[FALHA] Endpoint /status - Chaves faltando: {missing}")
        except Exception as e:
            print(f"[FALHA] Endpoint /status - {e}")
        return False

    def test_relay_control(self) -> bool:
        """TC-004: Teste de controle de rele"""
        try:
            # Ligar
            response = requests.get(
                f"{self.base_url}/relay/0?turn=on",
                timeout=self.timeout
            )
            if response.status_code != 200:
                print(f"[FALHA] Ligar rele - HTTP {response.status_code}")
                return False

            data = response.json()
            if not data.get('ison'):
                print(f"[FALHA] Ligar rele - Estado nao mudou")
                return False

            time.sleep(1)

            # Desligar
            response = requests.get(
                f"{self.base_url}/relay/0?turn=off",
                timeout=self.timeout
            )
            data = response.json()
            if data.get('ison'):
                print(f"[FALHA] Desligar rele - Estado nao mudou")
                return False

            print(f"[OK] Controle de rele - On/Off funcional")
            return True

        except Exception as e:
            print(f"[FALHA] Controle de rele - {e}")
        return False

    def test_power_meter(self) -> bool:
        """TC-005: Teste de leitura de consumo"""
        try:
            response = requests.get(
                f"{self.base_url}/meter/0",
                timeout=self.timeout
            )
            if response.status_code == 200:
                data = response.json()
                if 'power' in data and 'total' in data:
                    print(f"[OK] Medicao de consumo - Power: {data['power']}W")
                    return True
                else:
                    print(f"[FALHA] Medicao de consumo - Campos faltando")
        except Exception as e:
            print(f"[FALHA] Medicao de consumo - {e}")
        return False

    def test_latency(self, iterations: int = 10) -> bool:
        """TC-006: Teste de latencia"""
        try:
            latencies = []
            for _ in range(iterations):
                start = time.time()
                response = requests.get(
                    f"{self.base_url}/status",
                    timeout=self.timeout
                )
                latency = (time.time() - start) * 1000  # ms
                latencies.append(latency)

            avg = sum(latencies) / len(latencies)
            max_lat = max(latencies)
            min_lat = min(latencies)

            print(f"[OK] Latencia - Min: {min_lat:.0f}ms, Max: {max_lat:.0f}ms, Avg: {avg:.0f}ms")
            return max_lat < 500

        except Exception as e:
            print(f"[FALHA] Latencia - {e}")
        return False

    def run_all_tests(self):
        """Executa todos os testes"""
        print(f"\n{'='*60}")
        print(f"Testando: {self.name} ({self.ip})")
        print(f"{'='*60}\n")

        tests = [
            self.test_connectivity,
            self.test_status_endpoint,
            self.test_relay_control,
            self.test_power_meter,
            self.test_latency,
        ]

        passed = 0
        total = len(tests)

        for test in tests:
            if test():
                passed += 1
            time.sleep(0.5)

        print(f"\n{'='*60}")
        print(f"Resultado: {passed}/{total} testes passaram")
        print(f"{'='*60}\n")

        return passed == total


if __name__ == "__main__":
    devices = [
        ("10.1.100.10", "Filtro"),
        ("10.1.100.11", "Aquecedor"),
        ("10.1.100.12", "Iluminacao"),
    ]

    all_passed = True
    for ip, name in devices:
        tester = ShellyTester(ip, name)
        if not tester.run_all_tests():
            all_passed = False

    if all_passed:
        print("\n[SUCESSO] Todos os dispositivos passaram em todos os testes!")
        sys.exit(0)
    else:
        print("\n[FALHA] Alguns testes falharam")
        sys.exit(1)
```

**Uso:**

```bash
chmod +x test_shelly_complete.py
./test_shelly_complete.py
```

---

## Checklist de Execucao

- [ ] TC-001: Descobrir dispositivos
- [ ] TC-002: Verificar portas abertas
- [ ] TC-003: Teste basico de status
- [ ] TC-004: Teste de controle de rele
- [ ] TC-005: Teste de leitura de consumo
- [ ] TC-006: Teste de latencia
- [ ] TC-007: Teste de carga
- [ ] TC-008: Teste de estresse
- [ ] TC-009: Teste de reconexao
- [ ] TC-010: Teste de conexao MQTT

---

**Ultima atualizacao:** 2025-11-12
