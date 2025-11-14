# Shelly Controller - Frontend

Interface web moderna e responsiva para controlar e monitorizar dispositivos Shelly.

## Características

- **Dashboard em Tempo Real**: Monitorização de consumos, temperaturas e relés via WebSocket
- **Gráficos Interativos**: Visualização histórica de dados com Chart.js
- **Controlo de Relés**: Interface intuitiva para ligar/desligar dispositivos
- **Design Responsivo**: Mobile-first, otimizado para todos os dispositivos
- **Dark Mode**: Tema escuro/claro com detecção automática de preferências do sistema
- **Performance**: Otimizado com code splitting e lazy loading
- **Segurança**: CSP, sanitização de inputs, e headers de segurança

## Tecnologias

- **React 18** - UI framework
- **Vite** - Build tool e dev server
- **Chart.js** - Gráficos em tempo real
- **Lucide React** - Icons modernos
- **WebSocket** - Comunicação em tempo real
- **Nginx** - Web server (production)

## Estrutura do Projeto

```
frontend/
├── public/              # Ficheiros estáticos
│   └── favicon.svg
├── src/
│   ├── components/      # Componentes React
│   │   ├── PowerConsumption.jsx
│   │   ├── Temperature.jsx
│   │   └── RelayControl.jsx
│   ├── hooks/          # Custom hooks
│   │   ├── useWebSocket.js
│   │   └── useTheme.js
│   ├── services/       # API services
│   │   └── api.js
│   ├── App.jsx
│   ├── App.css
│   ├── main.jsx
│   └── index.css
├── Dockerfile
├── nginx.conf
└── package.json
```

## Instalação e Desenvolvimento

### Pré-requisitos

- Node.js 18+ e npm
- Backend API rodando em `http://localhost:3001`

### Instalação

```bash
cd frontend
npm install
```

### Desenvolvimento

```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:3000`

### Build de Produção

```bash
npm run build
```

Os ficheiros otimizados serão gerados na pasta `dist/`

### Preview da Build

```bash
npm run preview
```

## Docker

### Build da Imagem

```bash
docker build -t shelly-controller-frontend .
```

### Executar Container

```bash
docker run -p 80:80 --name frontend shelly-controller-frontend
```

## Integração com Backend

A aplicação comunica com o backend através de:

1. **REST API** (`/api/*`): Para operações CRUD e controlo de dispositivos
2. **WebSocket** (`/ws`): Para updates em tempo real

### Endpoints Esperados

```
GET  /api/devices       - Lista todos os dispositivos
GET  /api/power         - Dados de consumo
GET  /api/temperature   - Dados de temperatura
POST /api/relay/:id     - Toggle relay state
GET  /api/health        - Health check
WS   /ws                - WebSocket para updates em tempo real
```

### Formato de Dados WebSocket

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
      "name": "Aquário",
      "temperature": 26.5,
      "humidity": 65,
      "location": "Sala",
      "alert": null
    }
  ],
  "relays": [
    {
      "id": "relay1",
      "name": "Bomba",
      "state": true,
      "power": 45.2,
      "energy": 1.234,
      "uptime": 86400,
      "location": "Aquário Principal"
    }
  ]
}
```

## Segurança

### Medidas Implementadas

1. **Content Security Policy**: Restrição de recursos carregados
2. **Input Sanitization**: Todos os inputs são sanitizados
3. **Security Headers**: X-Frame-Options, X-Content-Type-Options, etc.
4. **HTTPS Ready**: Configuração preparada para HTTPS
5. **CORS**: Configurado no backend
6. **Rate Limiting**: Recomendado no backend

### Boas Práticas

- Nunca exponha credenciais no código
- Use variáveis de ambiente para configurações sensíveis
- Mantenha as dependências atualizadas
- Revise regularmente os logs de segurança

## Performance

### Otimizações Implementadas

- Code splitting automático
- Lazy loading de componentes
- Compressão Gzip
- Cache de assets estáticos
- Minificação de JS/CSS
- Tree shaking

### Métricas Esperadas

- First Contentful Paint: < 1.5s
- Time to Interactive: < 3s
- Cumulative Layout Shift: < 0.1

## Acessibilidade

- Navegação por teclado completa
- ARIA labels e roles
- Contraste adequado (WCAG AA)
- Focus indicators visíveis
- Suporte a screen readers

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Opera 76+

## Troubleshooting

### WebSocket não conecta

1. Verifique se o backend está rodando
2. Confirme a URL do WebSocket em `App.jsx`
3. Verifique logs do browser console

### Build falha

1. Limpe o cache: `rm -rf node_modules dist && npm install`
2. Verifique a versão do Node.js
3. Reveja os logs de erro

### Proxy não funciona

1. Verifique `vite.config.js`
2. Confirme que o backend está em `localhost:3001`
3. Teste o endpoint diretamente

## Contribuir

1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## Licença

Este projeto está sob licença MIT.

## Contato

Para questões e suporte, abra uma issue no repositório.
