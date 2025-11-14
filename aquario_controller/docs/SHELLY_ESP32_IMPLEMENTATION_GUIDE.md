# Guia de Implementacao Shelly no ESP32

**Data:** 2025-11-12
**Target:** ESP32 + MicroPython / Arduino
**Projeto:** Sistema de Controle de Aquario

---

## Indice

1. [Arquitetura Recomendada](#arquitetura-recomendada)
2. [Implementacao MicroPython](#implementacao-micropython)
3. [Implementacao Arduino C++](#implementacao-arduino-c)
4. [Estrategias de Sincronizacao](#estrategias-de-sincronizacao)
5. [Tratamento de Falhas](#tratamento-de-falhas)
6. [Otimizacoes de Performance](#otimizacoes-de-performance)

---

## Arquitetura Recomendada

### Topologia do Sistema

```
ESP32 Controller (10.1.100.100)
    |
    +-- WiFi Network (10.1.100.0/24)
        |
        +-- Shelly Plug S #1 (10.1.100.10) - Filtro
        +-- Shelly Plug S #2 (10.1.100.11) - Aquecedor
        +-- Shelly Plug S #3 (10.1.100.12) - Iluminacao
        +-- Shelly H&T #1 (10.1.100.20) - Sensor Externo
        +-- Shelly 1 #1 (10.1.100.30) - Alimentador
```

### Responsabilidades

**ESP32 Controller:**
- Ler sensores locais (temperatura agua, pH, TDS)
- Polling de dispositivos Shelly
- Logica de controle
- Interface LCD/OLED
- Logging em SD Card
- Sincronizacao de estado

**Shelly Devices:**
- Atuacao de relés (liga/desliga)
- Medicao de consumo (Plug S)
- Sensores auxiliares (H&T)
- Protecao de sobrecarga

### Estrategia de Comunicacao

```
Prioridade 1: HTTP Polling (Mais confiavel)
  - Intervalo: 5-10 segundos para relés
  - Intervalo: 30 segundos para medicoes
  - Timeout: 2s connect, 5s read

Prioridade 2: MQTT (Se disponivel)
  - Status updates em tempo real
  - QoS 1 para comandos

Fallback: Assumir ultimo estado conhecido
  - Cache local no ESP32
  - Persistencia em EEPROM/Flash
```

---

## Implementacao MicroPython

### Classe Base para Shelly Devices

```python
# shelly_device.py

import urequests as requests
import ujson as json
import time
from machine import Timer

class ShellyDevice:
    def __init__(self, ip, name):
        self.ip = ip
        self.name = name
        self.base_url = f"http://{ip}"
        self.timeout = 5
        self.last_status = None
        self.last_update = 0
        self.is_online = False
        self.error_count = 0
        self.max_errors = 3

    def _request(self, endpoint, params=None):
        """Faz request HTTP com tratamento de erro"""
        url = f"{self.base_url}{endpoint}"
        if params:
            query = '&'.join([f"{k}={v}" for k, v in params.items()])
            url += f"?{query}"

        try:
            response = requests.get(url, timeout=self.timeout)
            if response.status_code == 200:
                data = response.json()
                response.close()
                self.error_count = 0
                self.is_online = True
                return data
            else:
                response.close()
                self.error_count += 1
                return None
        except Exception as e:
            print(f"[{self.name}] Erro HTTP: {e}")
            self.error_count += 1
            if self.error_count >= self.max_errors:
                self.is_online = False
            return None

    def get_status(self):
        """Retorna status completo"""
        status = self._request("/status")
        if status:
            self.last_status = status
            self.last_update = time.time()
        return status

    def is_available(self):
        """Verifica se dispositivo esta acessivel"""
        return self.is_online and self.error_count < self.max_errors
```

### Shelly Plug S - Controle de Rele com Medicao

```python
# shelly_plug.py

from shelly_device import ShellyDevice
import time

class ShellyPlugS(ShellyDevice):
    def __init__(self, ip, name):
        super().__init__(ip, name)
        self.relay_state = False
        self.power = 0.0
        self.energy_kwh = 0.0
        self.temperature = 0.0

    def update(self):
        """Atualiza todos os dados do dispositivo"""
        status = self.get_status()
        if not status:
            return False

        # Extrair dados do status
        if 'relays' in status and len(status['relays']) > 0:
            self.relay_state = status['relays'][0]['ison']

        if 'meters' in status and len(status['meters']) > 0:
            meter = status['meters'][0]
            self.power = meter.get('power', 0.0)
            # Converter Watt-minuto para kWh
            self.energy_kwh = meter.get('total', 0) / 60000.0

        if 'tmp' in status:
            self.temperature = status['tmp'].get('tC', 0.0)

        return True

    def turn_on(self):
        """Liga o rele"""
        result = self._request("/relay/0", {'turn': 'on'})
        if result:
            self.relay_state = result.get('ison', False)
            print(f"[{self.name}] Ligado")
        return result is not None

    def turn_off(self):
        """Desliga o rele"""
        result = self._request("/relay/0", {'turn': 'off'})
        if result:
            self.relay_state = not result.get('ison', True)
            print(f"[{self.name}] Desligado")
        return result is not None

    def turn_on_with_timer(self, seconds):
        """Liga com timer automatico"""
        result = self._request("/relay/0", {'turn': 'on', 'timer': str(seconds)})
        if result:
            self.relay_state = result.get('ison', False)
            print(f"[{self.name}] Ligado por {seconds}s")
        return result is not None

    def get_power(self):
        """Retorna potencia instantanea"""
        meter = self._request("/meter/0")
        if meter:
            self.power = meter.get('power', 0.0)
        return self.power

    def get_relay_state(self):
        """Retorna estado do rele"""
        relay = self._request("/relay/0")
        if relay:
            self.relay_state = relay.get('ison', False)
        return self.relay_state

    def __str__(self):
        return (f"{self.name}: "
                f"State={'ON' if self.relay_state else 'OFF'}, "
                f"Power={self.power:.1f}W, "
                f"Energy={self.energy_kwh:.3f}kWh, "
                f"Temp={self.temperature:.1f}C")
```

### Shelly H&T - Sensor de Temperatura/Umidade

```python
# shelly_ht.py

from shelly_device import ShellyDevice
import time

class ShellyHT(ShellyDevice):
    def __init__(self, ip, name):
        super().__init__(ip, name)
        self.temperature = None
        self.humidity = None
        self.battery = None
        self.battery_voltage = None
        self.last_seen = 0

    def update(self):
        """Atualiza leituras do sensor"""
        status = self.get_status()
        if not status:
            # Dispositivo dormindo ou offline
            return False

        # Extrair temperatura
        if 'tmp' in status:
            tmp = status['tmp']
            if tmp.get('is_valid', False):
                self.temperature = tmp.get('tC')

        # Extrair umidade
        if 'hum' in status:
            hum = status['hum']
            if hum.get('is_valid', False):
                self.humidity = hum.get('value')

        # Extrair bateria
        if 'bat' in status:
            bat = status['bat']
            self.battery = bat.get('value')
            self.battery_voltage = bat.get('voltage')

        self.last_seen = time.time()
        return True

    def is_data_fresh(self, max_age_seconds=3600):
        """Verifica se dados sao recentes"""
        if self.last_seen == 0:
            return False
        age = time.time() - self.last_seen
        return age < max_age_seconds

    def needs_battery_replacement(self):
        """Verifica se bateria precisa ser trocada"""
        if self.battery is None:
            return False
        return self.battery < 20

    def __str__(self):
        battery_str = f"{self.battery}%" if self.battery else "N/A"
        temp_str = f"{self.temperature:.1f}C" if self.temperature else "N/A"
        hum_str = f"{self.humidity:.1f}%" if self.humidity else "N/A"
        return f"{self.name}: T={temp_str}, H={hum_str}, Bat={battery_str}"
```

### Shelly 1 - Controle de Rele Simples

```python
# shelly_1.py

from shelly_device import ShellyDevice

class Shelly1(ShellyDevice):
    def __init__(self, ip, name):
        super().__init__(ip, name)
        self.relay_state = False
        self.input_state = 0
        self.temperature = 0.0
        self.ext_temperature = None

    def update(self):
        """Atualiza dados do dispositivo"""
        status = self.get_status()
        if not status:
            return False

        # Estado do rele
        if 'relays' in status and len(status['relays']) > 0:
            self.relay_state = status['relays'][0]['ison']

        # Estado do input
        if 'inputs' in status and len(status['inputs']) > 0:
            self.input_state = status['inputs'][0]['input']

        # Temperatura interna
        if 'tmp' in status:
            self.temperature = status['tmp'].get('tC', 0.0)

        # Sensor externo DS18B20
        if 'ext_temperature' in status:
            ext_temps = status['ext_temperature']
            if '0' in ext_temps:
                self.ext_temperature = ext_temps['0'].get('tC')

        return True

    def turn_on(self):
        """Liga o rele"""
        result = self._request("/relay/0", {'turn': 'on'})
        if result:
            self.relay_state = result.get('ison', False)
            print(f"[{self.name}] Ligado")
        return result is not None

    def turn_off(self):
        """Desliga o rele"""
        result = self._request("/relay/0", {'turn': 'off'})
        if result:
            self.relay_state = not result.get('ison', True)
            print(f"[{self.name}] Desligado")
        return result is not None

    def get_input_state(self):
        """Le estado da entrada digital"""
        status = self.get_status()
        if status and 'inputs' in status:
            self.input_state = status['inputs'][0]['input']
        return self.input_state

    def __str__(self):
        ext_temp = f"{self.ext_temperature:.1f}C" if self.ext_temperature else "N/A"
        return (f"{self.name}: "
                f"State={'ON' if self.relay_state else 'OFF'}, "
                f"Input={self.input_state}, "
                f"ExtTemp={ext_temp}")
```

### Manager Principal - Gerenciamento de Todos os Dispositivos

```python
# shelly_manager.py

from shelly_plug import ShellyPlugS
from shelly_ht import ShellyHT
from shelly_1 import Shelly1
import time
from machine import Timer

class ShellyManager:
    def __init__(self):
        self.devices = {}
        self.polling_timer = None
        self.polling_interval = 10000  # 10 segundos

    def add_plug_s(self, ip, name):
        """Adiciona Shelly Plug S"""
        device = ShellyPlugS(ip, name)
        self.devices[name] = device
        print(f"Adicionado: {name} ({ip})")
        return device

    def add_ht(self, ip, name):
        """Adiciona Shelly H&T"""
        device = ShellyHT(ip, name)
        self.devices[name] = device
        print(f"Adicionado: {name} ({ip})")
        return device

    def add_shelly1(self, ip, name):
        """Adiciona Shelly 1"""
        device = Shelly1(ip, name)
        self.devices[name] = device
        print(f"Adicionado: {name} ({ip})")
        return device

    def get_device(self, name):
        """Retorna dispositivo pelo nome"""
        return self.devices.get(name)

    def update_all(self):
        """Atualiza todos os dispositivos"""
        print("\n=== Atualizando dispositivos ===")
        for name, device in self.devices.items():
            try:
                success = device.update()
                if success:
                    print(f"OK: {device}")
                else:
                    print(f"FALHA: {name} - offline ou sem resposta")
            except Exception as e:
                print(f"ERRO: {name} - {e}")
        print("=================================\n")

    def start_polling(self, interval_ms=10000):
        """Inicia polling automatico"""
        self.polling_interval = interval_ms
        self.polling_timer = Timer(-1)
        self.polling_timer.init(
            period=interval_ms,
            mode=Timer.PERIODIC,
            callback=lambda t: self.update_all()
        )
        print(f"Polling iniciado: {interval_ms}ms")

    def stop_polling(self):
        """Para polling automatico"""
        if self.polling_timer:
            self.polling_timer.deinit()
            self.polling_timer = None
        print("Polling parado")

    def get_online_devices(self):
        """Retorna lista de dispositivos online"""
        return [name for name, dev in self.devices.items() if dev.is_available()]

    def get_offline_devices(self):
        """Retorna lista de dispositivos offline"""
        return [name for name, dev in self.devices.items() if not dev.is_available()]

    def print_summary(self):
        """Imprime resumo de todos os dispositivos"""
        print("\n" + "="*50)
        print("RESUMO DOS DISPOSITIVOS SHELLY")
        print("="*50)

        online = self.get_online_devices()
        offline = self.get_offline_devices()

        print(f"Online: {len(online)}/{len(self.devices)}")
        print(f"Offline: {len(offline)}/{len(self.devices)}")
        print("-"*50)

        for name, device in self.devices.items():
            status = "ONLINE" if device.is_available() else "OFFLINE"
            print(f"[{status}] {device}")

        print("="*50 + "\n")
```

### Main - Exemplo de Uso Completo

```python
# main.py

from shelly_manager import ShellyManager
import time

# Criar gerenciador
manager = ShellyManager()

# Adicionar dispositivos
filtro = manager.add_plug_s("10.1.100.10", "Filtro")
aquecedor = manager.add_plug_s("10.1.100.11", "Aquecedor")
luz = manager.add_plug_s("10.1.100.12", "Iluminacao")
sensor_externo = manager.add_ht("10.1.100.20", "Sensor_Ambiente")
alimentador = manager.add_shelly1("10.1.100.30", "Alimentador")

# Atualizar todos pela primeira vez
manager.update_all()

# Imprimir resumo
manager.print_summary()

# Controle manual
print("\n=== Controle Manual ===")
filtro.turn_on()
time.sleep(2)
aquecedor.turn_on()
time.sleep(2)
luz.turn_on()

# Aguardar 10 segundos
time.sleep(10)

# Atualizar status
manager.update_all()

# Verificar consumo do filtro
print(f"\nConsumo do Filtro: {filtro.get_power():.1f} W")

# Desligar tudo
print("\n=== Desligando tudo ===")
filtro.turn_off()
aquecedor.turn_off()
luz.turn_off()

# Iniciar polling automatico
print("\n=== Iniciando Polling Automatico ===")
manager.start_polling(interval_ms=10000)

# Loop principal
try:
    while True:
        time.sleep(60)
        manager.print_summary()
except KeyboardInterrupt:
    print("\n\nParando...")
    manager.stop_polling()
```

### Sistema de Controle com Logica de Aquario

```python
# aquario_controller.py

from shelly_manager import ShellyManager
import time
from machine import Pin, ADC

class AquarioController:
    def __init__(self):
        self.manager = ShellyManager()

        # Dispositivos Shelly
        self.filtro = self.manager.add_plug_s("10.1.100.10", "Filtro")
        self.aquecedor = self.manager.add_plug_s("10.1.100.11", "Aquecedor")
        self.luz = self.manager.add_plug_s("10.1.100.12", "Iluminacao")
        self.sensor_amb = self.manager.add_ht("10.1.100.20", "Sensor_Ambiente")

        # Sensores locais (exemplo)
        self.temp_sensor_adc = ADC(Pin(34))
        self.temp_sensor_adc.atten(ADC.ATTN_11DB)

        # Parametros de controle
        self.temp_setpoint = 26.0  # Celsius
        self.temp_hysteresis = 0.5
        self.luz_horario_ligar = (8, 0)   # 08:00
        self.luz_horario_desligar = (20, 0)  # 20:00

        # Estado
        self.temp_agua = 0.0
        self.running = False

    def read_local_sensors(self):
        """Le sensores conectados ao ESP32"""
        # Exemplo: sensor de temperatura analogico
        # Ajustar conforme sensor real
        adc_value = self.temp_sensor_adc.read()
        # Conversao ADC -> temperatura (exemplo)
        self.temp_agua = (adc_value / 4095.0) * 50.0
        return self.temp_agua

    def control_temperature(self):
        """Controla temperatura da agua"""
        temp = self.read_local_sensors()

        # Histerese para evitar ligar/desligar frequente
        if temp < (self.temp_setpoint - self.temp_hysteresis):
            # Temperatura baixa - ligar aquecedor
            if not self.aquecedor.relay_state:
                print(f"Temp baixa ({temp:.1f}C) - Ligando aquecedor")
                self.aquecedor.turn_on()

        elif temp > (self.temp_setpoint + self.temp_hysteresis):
            # Temperatura alta - desligar aquecedor
            if self.aquecedor.relay_state:
                print(f"Temp alta ({temp:.1f}C) - Desligando aquecedor")
                self.aquecedor.turn_off()

    def control_lighting(self):
        """Controla iluminacao baseado no horario"""
        # Pegar horario atual
        current_time = time.localtime()
        hour = current_time[3]
        minute = current_time[4]

        hora_ligar = self.luz_horario_ligar[0]
        min_ligar = self.luz_horario_ligar[1]
        hora_desligar = self.luz_horario_desligar[0]
        min_desligar = self.luz_horario_desligar[1]

        # Calcular minutos desde meia-noite
        current_minutes = hour * 60 + minute
        ligar_minutes = hora_ligar * 60 + min_ligar
        desligar_minutes = hora_desligar * 60 + min_desligar

        # Verificar se deve estar ligado
        should_be_on = ligar_minutes <= current_minutes < desligar_minutes

        if should_be_on and not self.luz.relay_state:
            print(f"Horario de ligar luz ({hour:02d}:{minute:02d})")
            self.luz.turn_on()
        elif not should_be_on and self.luz.relay_state:
            print(f"Horario de desligar luz ({hour:02d}:{minute:02d})")
            self.luz.turn_off()

    def monitor_power_consumption(self):
        """Monitora consumo de energia"""
        # Atualizar dados
        self.filtro.update()
        self.aquecedor.update()
        self.luz.update()

        # Verificar anomalias
        if self.filtro.power > 50:
            print(f"ALERTA: Filtro consumindo {self.filtro.power}W (normal ~10-20W)")

        if self.aquecedor.power > 200:
            print(f"ALERTA: Aquecedor consumindo {self.aquecedor.power}W")

        # Total
        total_power = self.filtro.power + self.aquecedor.power + self.luz.power
        print(f"Consumo total: {total_power:.1f}W")

    def run_control_cycle(self):
        """Executa um ciclo de controle"""
        try:
            # Atualizar dispositivos
            self.manager.update_all()

            # Executar controles
            self.control_temperature()
            self.control_lighting()
            self.monitor_power_consumption()

            # Status
            print(f"Temp Agua: {self.temp_agua:.1f}C")
            print(f"Filtro: {'ON' if self.filtro.relay_state else 'OFF'}")
            print(f"Aquecedor: {'ON' if self.aquecedor.relay_state else 'OFF'}")
            print(f"Luz: {'ON' if self.luz.relay_state else 'OFF'}")

        except Exception as e:
            print(f"Erro no ciclo de controle: {e}")

    def start(self):
        """Inicia sistema de controle"""
        print("=== Sistema de Controle de Aquario ===")
        print("Inicializando...")

        # Garantir que filtro esta ligado
        self.filtro.turn_on()

        self.running = True
        print("Sistema iniciado!")

        # Loop principal
        while self.running:
            self.run_control_cycle()
            time.sleep(10)  # Ciclo a cada 10 segundos

    def stop(self):
        """Para sistema de controle"""
        print("Parando sistema...")
        self.running = False
        self.manager.stop_polling()

# Uso
controller = AquarioController()
try:
    controller.start()
except KeyboardInterrupt:
    controller.stop()
```

---

## Implementacao Arduino C++

### Classe Base ShellyDevice

```cpp
// ShellyDevice.h

#ifndef SHELLY_DEVICE_H
#define SHELLY_DEVICE_H

#include <Arduino.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

class ShellyDevice {
protected:
    String ip;
    String name;
    String baseUrl;
    int timeout;
    bool isOnline;
    int errorCount;
    int maxErrors;
    unsigned long lastUpdate;

    bool httpRequest(String endpoint, String& response);

public:
    ShellyDevice(String deviceIp, String deviceName);
    virtual ~ShellyDevice();

    virtual bool update() = 0;
    bool isAvailable();
    String getName() { return name; }
    String getIP() { return ip; }
};

#endif
```

```cpp
// ShellyDevice.cpp

#include "ShellyDevice.h"

ShellyDevice::ShellyDevice(String deviceIp, String deviceName) {
    ip = deviceIp;
    name = deviceName;
    baseUrl = "http://" + ip;
    timeout = 5000;  // 5 segundos
    isOnline = false;
    errorCount = 0;
    maxErrors = 3;
    lastUpdate = 0;
}

ShellyDevice::~ShellyDevice() {
}

bool ShellyDevice::httpRequest(String endpoint, String& response) {
    HTTPClient http;
    String url = baseUrl + endpoint;

    http.begin(url);
    http.setTimeout(timeout);

    int httpCode = http.GET();

    if (httpCode == HTTP_CODE_OK) {
        response = http.getString();
        http.end();
        errorCount = 0;
        isOnline = true;
        return true;
    } else {
        http.end();
        errorCount++;
        if (errorCount >= maxErrors) {
            isOnline = false;
        }
        Serial.printf("[%s] HTTP Error: %d\n", name.c_str(), httpCode);
        return false;
    }
}

bool ShellyDevice::isAvailable() {
    return isOnline && errorCount < maxErrors;
}
```

### Shelly Plug S

```cpp
// ShellyPlugS.h

#ifndef SHELLY_PLUG_S_H
#define SHELLY_PLUG_S_H

#include "ShellyDevice.h"

class ShellyPlugS : public ShellyDevice {
private:
    bool relayState;
    float power;
    float energyKwh;
    float temperature;

public:
    ShellyPlugS(String ip, String name);

    bool update() override;
    bool turnOn();
    bool turnOff();
    bool toggle();
    bool turnOnWithTimer(int seconds);

    float getPower();
    float getEnergy();
    bool getRelayState() { return relayState; }
    float getTemperature() { return temperature; }

    String toString();
};

#endif
```

```cpp
// ShellyPlugS.cpp

#include "ShellyPlugS.h"

ShellyPlugS::ShellyPlugS(String ip, String name) : ShellyDevice(ip, name) {
    relayState = false;
    power = 0.0;
    energyKwh = 0.0;
    temperature = 0.0;
}

bool ShellyPlugS::update() {
    String response;
    if (!httpRequest("/status", response)) {
        return false;
    }

    // Parse JSON
    StaticJsonDocument<2048> doc;
    DeserializationError error = deserializeJson(doc, response);

    if (error) {
        Serial.printf("[%s] JSON parse error: %s\n", name.c_str(), error.c_str());
        return false;
    }

    // Extrair dados
    if (doc.containsKey("relays")) {
        relayState = doc["relays"][0]["ison"];
    }

    if (doc.containsKey("meters")) {
        power = doc["meters"][0]["power"];
        float totalWattMinute = doc["meters"][0]["total"];
        energyKwh = totalWattMinute / 60000.0;
    }

    if (doc.containsKey("tmp")) {
        temperature = doc["tmp"]["tC"];
    }

    lastUpdate = millis();
    return true;
}

bool ShellyPlugS::turnOn() {
    String response;
    bool success = httpRequest("/relay/0?turn=on", response);
    if (success) {
        StaticJsonDocument<256> doc;
        deserializeJson(doc, response);
        relayState = doc["ison"];
        Serial.printf("[%s] Ligado\n", name.c_str());
    }
    return success;
}

bool ShellyPlugS::turnOff() {
    String response;
    bool success = httpRequest("/relay/0?turn=off", response);
    if (success) {
        StaticJsonDocument<256> doc;
        deserializeJson(doc, response);
        relayState = doc["ison"];
        Serial.printf("[%s] Desligado\n", name.c_str());
    }
    return success;
}

bool ShellyPlugS::toggle() {
    String response;
    bool success = httpRequest("/relay/0?turn=toggle", response);
    if (success) {
        StaticJsonDocument<256> doc;
        deserializeJson(doc, response);
        relayState = doc["ison"];
        Serial.printf("[%s] Alternado para %s\n", name.c_str(), relayState ? "ON" : "OFF");
    }
    return success;
}

bool ShellyPlugS::turnOnWithTimer(int seconds) {
    String endpoint = "/relay/0?turn=on&timer=" + String(seconds);
    String response;
    bool success = httpRequest(endpoint, response);
    if (success) {
        StaticJsonDocument<256> doc;
        deserializeJson(doc, response);
        relayState = doc["ison"];
        Serial.printf("[%s] Ligado por %d segundos\n", name.c_str(), seconds);
    }
    return success;
}

float ShellyPlugS::getPower() {
    String response;
    if (httpRequest("/meter/0", response)) {
        StaticJsonDocument<256> doc;
        deserializeJson(doc, response);
        power = doc["power"];
    }
    return power;
}

float ShellyPlugS::getEnergy() {
    return energyKwh;
}

String ShellyPlugS::toString() {
    char buffer[128];
    snprintf(buffer, sizeof(buffer),
             "%s: State=%s, Power=%.1fW, Energy=%.3fkWh, Temp=%.1fC",
             name.c_str(),
             relayState ? "ON" : "OFF",
             power,
             energyKwh,
             temperature);
    return String(buffer);
}
```

### Exemplo Main Arduino

```cpp
// main.ino

#include <WiFi.h>
#include "ShellyPlugS.h"

// Configuracao WiFi
const char* ssid = "AQUARIO_WIFI";
const char* password = "sua_senha";

// Dispositivos Shelly
ShellyPlugS* filtro;
ShellyPlugS* aquecedor;
ShellyPlugS* luz;

// Controle de tempo
unsigned long lastUpdate = 0;
const unsigned long updateInterval = 10000;  // 10 segundos

void setup() {
    Serial.begin(115200);
    Serial.println("\n=== Sistema de Controle de Aquario ===");

    // Conectar WiFi
    WiFi.begin(ssid, password);
    Serial.print("Conectando ao WiFi");
    while (WiFi.status() != WL_CONNECTED) {
        delay(500);
        Serial.print(".");
    }
    Serial.println("\nWiFi conectado!");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());

    // Criar dispositivos
    filtro = new ShellyPlugS("10.1.100.10", "Filtro");
    aquecedor = new ShellyPlugS("10.1.100.11", "Aquecedor");
    luz = new ShellyPlugS("10.1.100.12", "Iluminacao");

    // Atualizar pela primeira vez
    updateDevices();

    // Ligar filtro (sempre ligado)
    filtro->turnOn();
}

void loop() {
    unsigned long currentMillis = millis();

    if (currentMillis - lastUpdate >= updateInterval) {
        lastUpdate = currentMillis;
        updateDevices();
        printStatus();
    }

    delay(100);
}

void updateDevices() {
    Serial.println("\n=== Atualizando dispositivos ===");

    if (filtro->update()) {
        Serial.println(filtro->toString());
    } else {
        Serial.println("[Filtro] OFFLINE");
    }

    if (aquecedor->update()) {
        Serial.println(aquecedor->toString());
    } else {
        Serial.println("[Aquecedor] OFFLINE");
    }

    if (luz->update()) {
        Serial.println(luz->toString());
    } else {
        Serial.println("[Iluminacao] OFFLINE");
    }

    Serial.println("=================================");
}

void printStatus() {
    float totalPower = filtro->getPower() + aquecedor->getPower() + luz->getPower();
    Serial.printf("\nConsumo Total: %.1f W\n", totalPower);
}
```

---

## Estrategias de Sincronizacao

### Estado Persistente

```python
# state_manager.py

import ujson as json
import os

class StateManager:
    def __init__(self, filename='shelly_state.json'):
        self.filename = filename
        self.state = {}
        self.load()

    def load(self):
        """Carrega estado do arquivo"""
        try:
            if os.path.exists(self.filename):
                with open(self.filename, 'r') as f:
                    self.state = json.load(f)
                print(f"Estado carregado: {len(self.state)} dispositivos")
        except Exception as e:
            print(f"Erro ao carregar estado: {e}")
            self.state = {}

    def save(self):
        """Salva estado no arquivo"""
        try:
            with open(self.filename, 'w') as f:
                json.dump(self.state, f)
        except Exception as e:
            print(f"Erro ao salvar estado: {e}")

    def update_device(self, name, state_dict):
        """Atualiza estado de um dispositivo"""
        self.state[name] = {
            'timestamp': time.time(),
            'data': state_dict
        }
        self.save()

    def get_device_state(self, name):
        """Retorna ultimo estado conhecido"""
        return self.state.get(name, {}).get('data')

    def is_state_fresh(self, name, max_age_seconds=300):
        """Verifica se estado e recente"""
        if name not in self.state:
            return False
        timestamp = self.state[name].get('timestamp', 0)
        age = time.time() - timestamp
        return age < max_age_seconds
```

### Watchdog de Conectividade

```python
# watchdog.py

import time
from machine import Pin

class DeviceWatchdog:
    def __init__(self, device, check_interval=60):
        self.device = device
        self.check_interval = check_interval
        self.last_check = 0
        self.failure_count = 0
        self.max_failures = 5
        self.alert_pin = Pin(2, Pin.OUT)  # LED de alerta

    def check(self):
        """Verifica saude do dispositivo"""
        current_time = time.time()
        if current_time - self.last_check < self.check_interval:
            return True

        self.last_check = current_time

        # Tentar atualizar
        if self.device.update():
            self.failure_count = 0
            self.alert_pin.value(0)
            return True
        else:
            self.failure_count += 1
            print(f"[Watchdog] {self.device.name} falhou {self.failure_count}x")

            if self.failure_count >= self.max_failures:
                self.alert_pin.value(1)  # Acender LED
                print(f"[Watchdog] ALERTA: {self.device.name} offline!")
                return False

        return True
```

---

## Tratamento de Falhas

### Recuperacao Automatica

```python
# recovery.py

class RecoveryManager:
    def __init__(self, device):
        self.device = device
        self.retry_count = 0
        self.max_retries = 3
        self.retry_delay = 5  # segundos

    def try_recovery(self):
        """Tenta recuperar dispositivo"""
        print(f"[Recovery] Tentando recuperar {self.device.name}...")

        for attempt in range(self.max_retries):
            print(f"  Tentativa {attempt + 1}/{self.max_retries}")

            # Tentar atualizar
            if self.device.update():
                print(f"  Sucesso! {self.device.name} recuperado")
                self.retry_count = 0
                return True

            # Aguardar antes de tentar novamente
            time.sleep(self.retry_delay)

        print(f"  Falha: nao foi possivel recuperar {self.device.name}")
        return False

    def reset_device(self):
        """Tenta resetar dispositivo via API"""
        try:
            # Enviar comando de reboot
            result = self.device._request("/reboot")
            if result:
                print(f"[Recovery] {self.device.name} resetado")
                time.sleep(10)  # Aguardar boot
                return self.device.update()
        except Exception as e:
            print(f"[Recovery] Erro ao resetar: {e}")

        return False
```

---

## Otimizacoes de Performance

### Cache de Requests

```python
# cache.py

import time

class RequestCache:
    def __init__(self):
        self.cache = {}
        self.ttl = {}

    def get(self, key):
        """Retorna valor do cache se valido"""
        if key not in self.cache:
            return None

        if key in self.ttl and time.time() > self.ttl[key]:
            # Expirou
            del self.cache[key]
            del self.ttl[key]
            return None

        return self.cache[key]

    def set(self, key, value, ttl_seconds=5):
        """Armazena no cache com TTL"""
        self.cache[key] = value
        self.ttl[key] = time.time() + ttl_seconds

    def clear(self):
        """Limpa cache"""
        self.cache.clear()
        self.ttl.clear()
```

### Polling Adaptativo

```python
# adaptive_polling.py

class AdaptivePolling:
    def __init__(self, device):
        self.device = device
        self.base_interval = 10  # segundos
        self.fast_interval = 2
        self.slow_interval = 60
        self.current_interval = self.base_interval
        self.last_value = None

    def get_interval(self):
        """Retorna intervalo atual"""
        return self.current_interval

    def adjust_interval(self, current_value):
        """Ajusta intervalo baseado em mudancas"""
        if self.last_value is None:
            self.last_value = current_value
            return

        # Se valor mudou, aumentar frequencia
        if current_value != self.last_value:
            self.current_interval = self.fast_interval
            print(f"[Adaptive] Polling rapido para {self.device.name}")
        else:
            # Se estavel, diminuir frequencia
            if self.current_interval < self.slow_interval:
                self.current_interval += 5
                print(f"[Adaptive] Polling lento para {self.device.name}")

        self.last_value = current_value
```

---

**Ultima atualizacao:** 2025-11-12
**Autor:** Paulo Silva
**Projeto:** Sistema de Controle de Aquario
