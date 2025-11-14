# Validação de Dados - Backend Shelly

## Problema Identificado

O frontend estava a sofrer crashes (ecrã preto) devido a dados inválidos enviados via WebSocket, nomeadamente:

1. **Valores NaN e Infinity** em dados de potência, tensão e corrente
2. **Valores null/undefined** em temperatura sendo enviados sem validação
3. **Falta de verificação** antes de broadcast no WebSocket
4. **Erros de temperatura** (ex: dispositivo 10.1.100.21) a gerar dados corrompidos

## Mudanças Implementadas

### 1. shelly-client.js - Validação na Origem

**Adicionado (linhas 13-58):**
- `sanitizeNumber()`: Valida e sanitiza valores numéricos, filtrando NaN e Infinity
- `validateTemperature()`: Valida temperatura com range (-50°C a 150°C)

**Modificado:**
- `getTemperature()`: Agora valida temperatura antes de retornar
- `getPower()`: Sanitiza power, voltage, current e total antes de retornar
- `normalizeGen2Status()`: Valida todos os números antes de adicionar aos arrays
- `normalizeGen1Status()`: Valida todos os números antes de adicionar aos arrays

**Resultado:**
- Todos os dados retornados pelo cliente Shelly são garantidamente válidos
- NaN, Infinity, null são convertidos para valores padrão seguros
- Temperaturas fora do range são rejeitadas (retorna null)

### 2. polling.js - Validação no Polling

**Modificado:**
- `pollDeviceTemperature()`:
  - Verifica temperatura !== null, !== undefined, !isNaN, isFinite
  - Só envia se todos os critérios passarem
  - Loga temperaturas inválidas ignoradas

- `pollDevicePower()`:
  - Valida power, voltage e current antes de enviar
  - Verifica se todos são números finitos válidos
  - Rejeita dados inválidos com log de warning

**Resultado:**
- Dados inválidos são bloqueados antes de chegarem ao WebSocket
- Logs informativos sobre dados rejeitados

### 3. websocket.js - Validação Final no Broadcast

**Adicionado (linhas 134-172):**
- `validateBroadcastData()`: Última camada de validação antes de enviar
  - Verifica estrutura do objeto
  - Valida campos obrigatórios (deviceId, deviceName)
  - Valida temperatura se presente
  - Valida dados de energia se presentes

**Modificado:**
- `broadcast()`:
  - Valida dados antes de serializar
  - Try-catch na serialização JSON
  - Bloqueia broadcast se dados inválidos
  - Integração com monitor para debug

**Resultado:**
- Nenhum dado inválido é enviado via WebSocket
- Proteção contra crashes no frontend
- Logs detalhados de eventos bloqueados

### 4. Novos Utilitários

#### data-validator.js
Funções reutilizáveis de validação:
- `isValidNumber()`: Valida números
- `isValidTemperature()`: Valida temperatura com range
- `isValidPowerData()`: Valida estrutura completa de dados de energia
- `isValidTemperatureData()`: Valida estrutura completa de temperatura
- `validateWebSocketEvent()`: Valida evento completo do WebSocket

#### websocket-monitor.js
Monitor de eventos WebSocket para debugging:
- Conta eventos por tipo (status, temperature, power, invalid)
- Guarda últimos 50 eventos inválidos
- Endpoint `/debug/websocket` para verificar estatísticas
- Ativa com variável de ambiente `WS_DEBUG=true`

### 5. Endpoint de Debug

**Adicionado em server.js:**
```
GET /debug/websocket
```

Retorna:
- Contagem de eventos por tipo
- Últimos 10 eventos inválidos bloqueados
- Útil para diagnosticar problemas em produção

## Como Usar o Debug

### 1. Ativar Monitor
```bash
export WS_DEBUG=true
npm start
```

### 2. Verificar Estatísticas
```bash
curl http://localhost:3001/debug/websocket
```

Resposta:
```json
{
  "monitor": {
    "enabled": true,
    "eventCount": {
      "status": 120,
      "temperature": 24,
      "power": 60,
      "invalid": 3
    },
    "lastInvalidEvents": [
      {
        "event": "temperature",
        "data": { "deviceId": "...", "temperature": NaN },
        "timestamp": "2025-11-14T10:30:00.000Z"
      }
    ]
  }
}
```

## Tipos de Dados Agora Validados

### Temperatura
```javascript
{
  temperature: number | null,  // Validado: -50 a 150, não NaN, não Infinity
  unit: 'C',
  sensor: number,
  timestamp: string (ISO)
}
```

### Energia
```javascript
{
  power: number,     // Validado: >= 0, não NaN, não Infinity
  voltage: number,   // Validado: >= 0, não NaN, não Infinity
  current: number,   // Validado: >= 0, não NaN, não Infinity
  total: number,     // Validado: >= 0, não NaN, não Infinity
  meter: number,
  timestamp: string (ISO)
}
```

### Status
```javascript
{
  relays: [{
    id: number,
    state: boolean,  // Forçado para boolean
    power: number    // Validado
  }],
  temperature: [{
    id: number,
    value: number    // Validado, só adicionado se válido
  }],
  power: [{
    id: number,
    power: number,   // Validado
    total: number    // Validado
  }],
  wifi: {
    rssi: number     // Validado
  },
  uptime: number     // Validado
}
```

## Logs Relevantes

### Antes (Comportamento Problemático)
```
[ERROR] Erro ao obter temperatura de 10.1.100.21
// Mas dados corrompidos eram enviados mesmo assim
```

### Depois (Comportamento Seguro)
```
[DEBUG] Temperatura inválida ignorada: Aquecedor = NaN
[WARN] Dados de energia inválidos ignorados: Bomba { power: Infinity, ... }
[WARN] Broadcast cancelado devido a dados inválidos: temperature
```

## Impacto no Frontend

### Antes
- Recebia valores NaN, Infinity, undefined
- JavaScript tentava processar dados inválidos
- React crashava com ecrã preto
- Perda de estado da aplicação

### Depois
- Recebe APENAS dados válidos
- Todos os números são finitos e válidos
- Temperaturas dentro do range esperado
- Energia com valores positivos realistas
- Frontend estável, sem crashes

## Testes Recomendados

1. **Testar com dispositivo sem sensor de temperatura**
   - Verificar que não envia eventos inválidos
   - Logs devem mostrar "não possui sensor"

2. **Testar com dispositivo offline**
   - Verificar que erros não geram broadcasts
   - Timeout deve ser tratado gracefully

3. **Verificar dados durante 5 minutos**
   - Monitorar `/debug/websocket`
   - Verificar que `invalid: 0`

4. **Simular valores extremos**
   - Dispositivo retornando NaN
   - Dispositivo retornando Infinity
   - Verificar que são bloqueados

## Ficheiros Modificados

1. `/src/services/shelly-client.js` - Validação de dados na origem
2. `/src/services/polling.js` - Validação no polling
3. `/src/services/websocket.js` - Validação no broadcast
4. `/src/server.js` - Endpoint de debug
5. `/src/utils/data-validator.js` - Novo utilitário
6. `/src/utils/websocket-monitor.js` - Novo monitor

## Próximos Passos (Opcional)

1. **Testes Unitários**: Criar testes para funções de validação
2. **Métricas**: Integrar com sistema de métricas (Prometheus, etc)
3. **Alertas**: Notificar quando muitos eventos inválidos ocorrem
4. **Frontend**: Adicionar tratamento extra de erros no WebSocket client
5. **Logging Estruturado**: Usar formato JSON para logs em produção

## Conclusão

O backend agora tem 3 camadas de validação:
1. **Origem** (shelly-client.js): Sanitiza dados ao receber dos dispositivos
2. **Processamento** (polling.js): Valida antes de armazenar e enviar
3. **Envio** (websocket.js): Validação final antes de broadcast

Isto garante que NENHUM dado inválido chega ao frontend, eliminando a causa raiz dos crashes.
