# Shelly Controller - Frontend Overview

## Visão Geral do Projeto

Interface web profissional, moderna e segura para monitorização e controlo de dispositivos Shelly. Desenvolvida com React 18, Vite e as melhores práticas de desenvolvimento frontend.

## Características Principais

### 1. Dashboard em Tempo Real
- **WebSocket Integration**: Comunicação bidirecional para updates instantâneos
- **Auto-reconnect**: Reconexão automática em caso de perda de conexão
- **Live Indicators**: Indicadores visuais de status de conexão

### 2. Monitorização de Energia
- **Potência Atual**: Visualização em tempo real do consumo (W)
- **Energia Acumulada**: Total de energia consumida (kWh)
- **Tensão e Corrente**: Métricas elétricas detalhadas
- **Gráficos Históricos**: Visualização temporal com Chart.js
- **Color Coding**: Sistema de cores baseado em níveis de consumo

### 3. Controlo de Temperatura
- **Multi-sensor Support**: Suporte para múltiplos sensores
- **Visual Alerts**: Alertas visuais para temperaturas anormais
- **Trending**: Indicadores de tendência (subindo/descendo)
- **Humidity Display**: Exibição de humidade quando disponível
- **Mini Charts**: Gráficos individuais por sensor

### 4. Gestão de Relés
- **Toggle Controls**: Interruptores visuais intuitivos
- **State Indicators**: Indicadores claros de estado (ON/OFF)
- **Power Metrics**: Consumo individual por dispositivo
- **Uptime Tracking**: Tempo de funcionamento
- **Error Handling**: Gestão robusta de erros

### 5. Interface Design

#### Color System
```css
Power:      Blue (#0ea5e9)   - Consumos de energia
Success:    Green (#10b981)  - Estados normais/ON
Danger:     Red (#ef4444)    - Alertas/OFF
Warning:    Orange (#f59e0b) - Avisos
Info:       Blue (#3b82f6)   - Informações
```

#### Dark Mode
- Detecção automática de preferência do sistema
- Toggle manual
- Persistência em localStorage
- Transições suaves entre temas

#### Responsive Design
- **Mobile-first**: Otimizado para dispositivos móveis
- **Breakpoints**:
  - Mobile: < 640px
  - Tablet: 640px - 1024px
  - Desktop: > 1024px
- **Adaptive Grids**: Layout ajusta-se automaticamente
- **Touch-friendly**: Áreas de toque adequadas para mobile

### 6. Performance

#### Otimizações Implementadas
- **Code Splitting**: Divisão automática de código
- **Lazy Loading**: Carregamento sob demanda
- **Tree Shaking**: Eliminação de código não usado
- **Asset Optimization**: Minificação e compressão
- **Caching**: Estratégias de cache inteligentes

#### Métricas Esperadas
- First Contentful Paint: < 1.5s
- Time to Interactive: < 3s
- Bundle Size: < 200KB (gzipped)

### 7. Segurança

#### Medidas Implementadas

1. **Input Validation & Sanitization**
   - Todos os inputs são sanitizados
   - Validação de tipos e formatos
   - Prevenção de XSS

2. **Content Security Policy**
   ```
   default-src 'self'
   script-src 'self' 'unsafe-inline'
   style-src 'self' 'unsafe-inline'
   connect-src 'self' ws://localhost:*
   ```

3. **Security Headers**
   - X-Frame-Options: SAMEORIGIN
   - X-Content-Type-Options: nosniff
   - X-XSS-Protection: 1; mode=block
   - Referrer-Policy: strict-origin-when-cross-origin

4. **HTTPS Ready**
   - Configuração preparada para TLS
   - Secure WebSocket (WSS) support
   - HSTS headers

5. **Error Handling**
   - Nunca expõe stack traces ao utilizador
   - Logs seguros no console
   - Mensagens de erro genéricas

### 8. Acessibilidade (WCAG 2.1 AA)

- **Keyboard Navigation**: Navegação completa por teclado
- **ARIA Labels**: Labels semânticos para screen readers
- **Focus Indicators**: Indicadores de foco visíveis
- **Color Contrast**: Contraste adequado para legibilidade
- **Semantic HTML**: Estrutura HTML semântica
- **Alt Text**: Texto alternativo para elementos visuais

## Estrutura Técnica

### Arquitetura

```
frontend/
├── public/                 # Assets estáticos
│   └── favicon.svg
├── src/
│   ├── components/        # Componentes React
│   │   ├── PowerConsumption.jsx/css
│   │   ├── Temperature.jsx/css
│   │   └── RelayControl.jsx/css
│   ├── hooks/            # Custom React Hooks
│   │   ├── useWebSocket.js
│   │   └── useTheme.js
│   ├── services/         # API Services
│   │   └── api.js
│   ├── utils/            # Utilities
│   │   └── mockData.js
│   ├── App.jsx/css       # Main App
│   ├── main.jsx          # Entry Point
│   └── index.css         # Global Styles
├── Dockerfile            # Docker build
├── nginx.conf            # Nginx config
├── vite.config.js        # Vite config
└── package.json          # Dependencies
```

### Stack Tecnológica

| Categoria | Tecnologia | Versão | Propósito |
|-----------|-----------|--------|-----------|
| Framework | React | 18.3+ | UI Framework |
| Build Tool | Vite | 5.1+ | Dev & Build |
| Charts | Chart.js | 4.4+ | Gráficos |
| Charts (React) | react-chartjs-2 | 5.2+ | React wrapper |
| Icons | Lucide React | 0.344+ | Icon library |
| Server (Prod) | Nginx | Alpine | Web server |

### Dependências

#### Production
```json
{
  "react": "^18.3.1",
  "react-dom": "^18.3.1",
  "chart.js": "^4.4.1",
  "react-chartjs-2": "^5.2.0",
  "lucide-react": "^0.344.0"
}
```

#### Development
```json
{
  "@vitejs/plugin-react": "^4.2.1",
  "vite": "^5.1.4"
}
```

## API Integration

### REST Endpoints

```
GET  /api/devices           - Lista todos os dispositivos
GET  /api/power             - Dados de consumo de energia
GET  /api/temperature       - Dados de temperatura
GET  /api/relay/:id         - Estado de um relé específico
POST /api/relay/:id         - Toggle relay state
GET  /api/history/:type     - Dados históricos
GET  /api/health            - Health check
```

### WebSocket Protocol

**URL**: `ws://localhost:3001/ws`

**Message Format**:
```json
{
  "power": { ... },
  "temperature": [ ... ],
  "relays": [ ... ]
}
```

## Deployment Options

### 1. Development
```bash
npm run dev
```
- Hot Module Replacement
- Source maps
- Debug mode

### 2. Production Build
```bash
npm run build
npm run preview
```
- Minification
- Optimization
- Production mode

### 3. Docker
```bash
docker build -t shelly-frontend .
docker run -p 80:80 shelly-frontend
```
- Multi-stage build
- Nginx server
- Health checks

### 4. Docker Compose
```bash
docker-compose -f docker-compose.frontend.yml up -d
```
- Full stack deployment
- Service orchestration
- Network isolation

## Configuração

### Environment Variables

```env
VITE_API_BASE_URL=http://localhost:3001/api
VITE_WS_URL=ws://localhost:3001/ws
VITE_ENABLE_MOCK_DATA=false
```

### Vite Config

```javascript
{
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:3001',
      '/ws': { target: 'ws://localhost:3001', ws: true }
    }
  }
}
```

### Nginx Config

- Reverse proxy para API
- WebSocket upgrade
- Gzip compression
- Static file caching
- Security headers

## Testing

### Manual Testing Checklist

- [ ] Todos os componentes renderizam corretamente
- [ ] WebSocket conecta e recebe dados
- [ ] Relés podem ser ligados/desligados
- [ ] Gráficos atualizam em tempo real
- [ ] Dark mode funciona corretamente
- [ ] Responsive em mobile/tablet/desktop
- [ ] Navegação por teclado funciona
- [ ] Sem erros no console
- [ ] Performance adequada

### Browser Testing

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers

## Maintenance

### Atualização de Dependências

```bash
npm outdated              # Ver packages desatualizados
npm update               # Atualizar minor/patch versions
npm install package@latest  # Atualizar major version
```

### Security Audit

```bash
npm audit                # Verificar vulnerabilidades
npm audit fix            # Corrigir automaticamente
```

### Performance Monitoring

- Lighthouse CI
- Web Vitals
- Bundle analyzer

## Extensibilidade

### Adicionar Novo Componente

1. Criar ficheiro em `src/components/`
2. Implementar lógica e estilos
3. Importar e usar em `App.jsx`
4. Atualizar tipos de dados

### Adicionar Nova API Endpoint

1. Adicionar função em `src/services/api.js`
2. Implementar sanitização de inputs
3. Adicionar error handling
4. Documentar formato de resposta

### Customizar Tema

1. Editar variáveis CSS em `src/index.css`
2. Ajustar cores em `:root` e `[data-theme="dark"]`
3. Testar contraste e acessibilidade

## Troubleshooting

### Problemas Comuns

1. **WebSocket não conecta**
   - Verificar URL do backend
   - Confirmar CORS configurado
   - Revisar firewall/proxy

2. **Build falha**
   - Limpar cache: `rm -rf node_modules dist`
   - Reinstalar: `npm install`
   - Verificar versão Node.js

3. **Performance lenta**
   - Verificar tamanho do bundle
   - Otimizar imports
   - Implementar lazy loading

## Roadmap Futuro

### Possíveis Melhorias

- [ ] PWA support (offline mode)
- [ ] Push notifications
- [ ] User authentication
- [ ] Multi-language support (i18n)
- [ ] Advanced analytics
- [ ] Export data (CSV/PDF)
- [ ] Scheduling/automation UI
- [ ] Mobile app (React Native)
- [ ] Unit tests (Vitest)
- [ ] E2E tests (Playwright)

## Conclusão

Este frontend representa uma solução profissional, segura e performante para controlo de dispositivos IoT. Foi desenvolvido seguindo as melhores práticas da indústria, com foco em:

- **User Experience**: Interface intuitiva e responsiva
- **Developer Experience**: Código limpo e bem documentado
- **Security**: Múltiplas camadas de segurança
- **Performance**: Otimizações agressivas
- **Accessibility**: Inclusivo para todos os utilizadores
- **Maintainability**: Fácil de manter e estender

---

**Desenvolvido com precisão e atenção aos detalhes** 🎨⚡
