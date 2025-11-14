#!/bin/bash

# Script de teste da API do Shelly Backend
# Usage: ./test-api.sh [BASE_URL]

BASE_URL="${1:-http://localhost:3001}"

echo "========================================"
echo "Testando API Shelly Backend"
echo "Base URL: $BASE_URL"
echo "========================================"
echo ""

# Cores para output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Função para fazer requisição e mostrar resultado
test_endpoint() {
    local method=$1
    local endpoint=$2
    local description=$3

    echo -e "${YELLOW}[$method]${NC} $description"
    echo "Endpoint: $BASE_URL$endpoint"

    if [ "$method" = "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" "$BASE_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$BASE_URL$endpoint")
    fi

    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')

    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        echo -e "${GREEN}Status: $http_code OK${NC}"
        echo "$body" | jq '.' 2>/dev/null || echo "$body"
    else
        echo -e "${RED}Status: $http_code ERROR${NC}"
        echo "$body"
    fi
    echo ""
}

# 1. Health Check
test_endpoint "GET" "/health" "Health Check"

# 2. Listar Dispositivos
echo -e "${YELLOW}Obtendo lista de dispositivos...${NC}"
devices_response=$(curl -s "$BASE_URL/api/devices")
devices_count=$(echo "$devices_response" | jq '.count' 2>/dev/null)

if [ -n "$devices_count" ] && [ "$devices_count" -gt 0 ]; then
    echo -e "${GREEN}Encontrados $devices_count dispositivos${NC}"
    echo "$devices_response" | jq '.'
    echo ""

    # Pega o ID do primeiro dispositivo
    DEVICE_ID=$(echo "$devices_response" | jq -r '.devices[0].id' 2>/dev/null)

    if [ -n "$DEVICE_ID" ] && [ "$DEVICE_ID" != "null" ]; then
        echo -e "${GREEN}Usando dispositivo: $DEVICE_ID${NC}"
        echo ""

        # 3. Status do dispositivo
        test_endpoint "GET" "/api/devices/$DEVICE_ID/status" "Status do Dispositivo"

        # 4. Informações do dispositivo
        test_endpoint "GET" "/api/devices/$DEVICE_ID" "Informações do Dispositivo"

        # 5. Temperatura
        test_endpoint "GET" "/api/devices/$DEVICE_ID/temperature" "Leitura de Temperatura"

        # 6. Histórico de temperatura
        test_endpoint "GET" "/api/devices/$DEVICE_ID/temperature/history?limit=10" "Histórico de Temperatura"

        # 7. Energia
        test_endpoint "GET" "/api/devices/$DEVICE_ID/power" "Consumo de Energia"

        # 8. Histórico de energia
        test_endpoint "GET" "/api/devices/$DEVICE_ID/power/history?limit=10" "Histórico de Energia"

        # 9. Controle de relé (apenas se você quiser testar)
        echo -e "${YELLOW}Teste de controle de relé (descomentado por segurança)${NC}"
        echo "Para testar controle de relé, descomente as linhas abaixo no script"
        # test_endpoint "POST" "/api/devices/$DEVICE_ID/relay/0/on" "Ligar Relé 0"
        # sleep 2
        # test_endpoint "POST" "/api/devices/$DEVICE_ID/relay/0/off" "Desligar Relé 0"
        # test_endpoint "POST" "/api/devices/$DEVICE_ID/relay/0/toggle" "Alternar Relé 0"
        echo ""
    else
        echo -e "${RED}Não foi possível obter ID do dispositivo${NC}"
    fi
else
    echo -e "${RED}Nenhum dispositivo encontrado${NC}"
    echo "Execute: curl -X POST $BASE_URL/api/devices/discover"
    echo "para forçar uma nova descoberta"
fi

# 10. Forçar descoberta
echo -e "${YELLOW}Você pode forçar uma nova descoberta com:${NC}"
echo "curl -X POST $BASE_URL/api/devices/discover"
echo ""

# 11. Teste WebSocket
echo -e "${YELLOW}Para testar WebSocket:${NC}"
echo "1. Abra o arquivo examples/websocket-client.html no navegador"
echo "2. Ou use: wscat -c ws://localhost:3001/ws"
echo ""

echo "========================================"
echo "Testes concluídos!"
echo "========================================"
