# Quick Start - Shelly Controller Frontend

Guia rápido para começar a usar a interface web do Shelly Controller.

## Opção 1: Desenvolvimento Local

### Pré-requisitos
- Node.js 18+ instalado
- Backend API rodando em `http://localhost:3001`

### Passos

1. **Navegar para a pasta do frontend**
   ```bash
   cd frontend
   ```

2. **Executar script de setup**
   ```bash
   ./setup.sh
   ```
   Ou manualmente:
   ```bash
   npm install
   ```

3. **Iniciar servidor de desenvolvimento**
   ```bash
   npm run dev
   ```

4. **Abrir no browser**
   ```
   http://localhost:3000
   ```

### Comandos Disponíveis

```bash
npm run dev      # Servidor de desenvolvimento com hot-reload
npm run build    # Build de produção
npm run preview  # Preview da build de produção
```

## Opção 2: Docker

### Usando Docker Compose

1. **Build e start de todos os serviços**
   ```bash
   docker-compose -f docker-compose.frontend.yml up -d
   ```

2. **Abrir no browser**
   ```
   http://localhost
   ```

### Apenas o Frontend

1. **Build da imagem**
   ```bash
   cd frontend
   docker build -t shelly-frontend .
   ```

2. **Executar container**
   ```bash
   docker run -p 80:80 --name frontend shelly-frontend
   ```

## Opção 3: Build de Produção (Standalone)

1. **Build da aplicação**
   ```bash
   cd frontend
   npm run build
   ```

2. **Servir ficheiros estáticos**

   Com Python:
   ```bash
   cd dist
   python3 -m http.server 8080
   ```

   Com Node.js serve:
   ```bash
   npx serve -s dist -l 8080
   ```

   Com nginx (recomendado):
   ```bash
   # Copiar ficheiros para pasta do nginx
   sudo cp -r dist/* /var/www/html/

   # Copiar configuração nginx
   sudo cp nginx.conf /etc/nginx/sites-available/shelly
   sudo ln -s /etc/nginx/sites-available/shelly /etc/nginx/sites-enabled/
   sudo nginx -s reload
   ```

## Configuração do Backend

A aplicação frontend espera que o backend esteja disponível em:

- **API REST**: `http://localhost:3001/api`
- **WebSocket**: `ws://localhost:3001/ws`

### Alterar URL do Backend

Se o backend estiver em outro endereço, edite:

1. **Durante desenvolvimento** - `frontend/vite.config.js`:
   ```javascript
   server: {
     proxy: {
       '/api': {
         target: 'http://SEU_BACKEND:3001',
         // ...
       }
     }
   }
   ```

2. **Em produção** - `frontend/src/App.jsx`:
   ```javascript
   const { data, isConnected } = useWebSocket('ws://SEU_BACKEND:3001/ws')
   ```

   E `frontend/src/services/api.js`:
   ```javascript
   const API_BASE_URL = 'http://SEU_BACKEND:3001/api'
   ```

## Estrutura de Dados Esperada

O backend deve retornar dados no seguinte formato via WebSocket:

```json
{
  "power": {
    "current_power": 150.5,
    "total_energy": 2.345,
    "voltage": 230.0,
    "current": 0.65
  },
  "temperature": [
    {
      "id": "sensor1",
      "name": "Aquário Principal",
      "temperature": 26.5,
      "humidity": 65,
      "location": "Sala",
      "alert": null
    }
  ],
  "relays": [
    {
      "id": "relay1",
      "name": "Bomba Principal",
      "state": true,
      "power": 45.2,
      "energy": 1.234,
      "uptime": 86400,
      "location": "Aquário Principal"
    }
  ]
}
```

## Troubleshooting

### Problema: "Cannot connect to backend"

**Solução:**
1. Verifique se o backend está rodando
2. Confirme a URL em `vite.config.js` (dev) ou variáveis de ambiente
3. Verifique CORS no backend

### Problema: "WebSocket connection failed"

**Solução:**
1. Verifique se o backend suporta WebSocket
2. Confirme a URL do WebSocket em `App.jsx`
3. Verifique firewall e proxy

### Problema: "npm install fails"

**Solução:**
1. Limpe o cache: `npm cache clean --force`
2. Delete `node_modules` e `package-lock.json`
3. Execute `npm install` novamente

### Problema: "Port 3000 already in use"

**Solução:**
```bash
# Encontre o processo usando a porta
lsof -i :3000

# Mate o processo
kill -9 PID

# Ou use outra porta
npm run dev -- --port 3001
```

## Próximos Passos

1. Configure o backend para fornecer dados reais
2. Ajuste as configurações de WebSocket
3. Personalize cores e temas em `src/index.css`
4. Adicione mais sensores em `src/components/`
5. Configure HTTPS para produção

## Recursos Adicionais

- [Documentação React](https://react.dev/)
- [Documentação Vite](https://vitejs.dev/)
- [Documentação Chart.js](https://www.chartjs.org/)
- [Guia WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)

## Suporte

Para questões e problemas:
1. Verifique a documentação completa em `frontend/README.md`
2. Reveja os logs do console do browser (F12)
3. Verifique os logs do servidor backend
4. Abra uma issue no repositório

---

**Bom desenvolvimento!** 🚀
