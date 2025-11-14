```cpp
#include <WiFi.h>
#include <PubSubClient.h>

// --- Configurações de Rede Wi-Fi ---
const char* ssid = "SEU_SSID";             // Nome da sua rede Wi-Fi
const char* password = "SUA_SENHA_WIFI";   // Senha da sua rede Wi-Fi

// --- Configurações do Broker MQTT ---
const char* mqtt_server = "IP_DO_SEU_SERVER_MQTT"; // IP do seu servidor Ubuntu
const int mqtt_port = 1883;                        // Porta padrão do MQTT

WiFiClient espClient;
PubSubClient client(espClient);

long lastMsg = 0;
char msg[50];
int value = 0;

// --- Função de Callback para mensagens MQTT recebidas ---
void callback(char* topic, byte* payload, unsigned int length) {
  Serial.print("Mensagem recebida no tópico: ");
  Serial.print(topic);
  Serial.print(" -> ");
  for (int i = 0; i < length; i++) {
    Serial.print((char)payload[i]);
  }
  Serial.println();

  // Aqui você adicionará a lógica para processar comandos MQTT
  // Ex: if (strcmp(topic, "aquario/comando/aquecedor") == 0) { ... }
}

// --- Função para conectar ao Wi-Fi ---
void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Conectando a ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi conectado!");
  Serial.print("Endereço IP: ");
  Serial.println(WiFi.localIP());
}

// --- Função para reconectar ao Broker MQTT ---
void reconnect_mqtt() {
  // Loop até estar conectado
  while (!client.connected()) {
    Serial.print("Tentando conectar ao MQTT...");

    // Gera um ID de cliente único usando o endereço MAC
    String clientId = "ESP32AquariumController-";
    clientId += WiFi.macAddress();
    
    Serial.print(" com o ID: ");
    Serial.println(clientId);

    // Tenta conectar com o ID único
    if (client.connect(clientId.c_str())) {
      Serial.println("conectado!");
      // Uma vez conectado, subscreve a tópicos
      // Ex: client.subscribe("aquario/comando/#");
      
      // Publica uma mensagem de teste para confirmar
      client.publish("aquario/status", "ESP32 Conectado");

    } else {
      Serial.print("falhou, rc=");
      Serial.print(client.state());
      Serial.println(" tentando novamente em 5 segundos");
      // Espera 5 segundos antes de tentar novamente
      delay(5000);
    }
  }
}

// --- Função de Setup (executada uma vez) ---
void setup() {
  Serial.begin(115200); // Inicia a comunicação serial para depuração

  setup_wifi(); // Conecta ao Wi-Fi

  client.setServer(mqtt_server, mqtt_port); // Configura o broker MQTT
  client.setCallback(callback);             // Define a função de callback para mensagens recebidas
}

// --- Função Loop (executada repetidamente) ---
void loop() {
  if (!client.connected()) {
    reconnect_mqtt(); // Se não estiver conectado ao MQTT, tenta reconectar
  }
  client.loop(); // Processa mensagens MQTT pendentes e mantém a conexão

  // Exemplo de publicação periódica (apenas para teste)
  long now = millis();
  if (now - lastMsg > 10000) { // Publica a cada 10 segundos
    lastMsg = now;
    ++value;
    snprintf (msg, 50, "ESP32 online, contagem: %ld", value);
    Serial.print("Publicando mensagem de teste: ");
    Serial.println(msg);
    client.publish("aquario/teste", msg); // Publica no tópico "aquario/teste"
  }
}
```