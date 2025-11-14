# Backend Node.js para comunicação com dispositivos Shelly
FROM node:18-alpine

# Metadados
LABEL maintainer="Shelly Backend"
LABEL description="Backend Node.js para comunicação com dispositivos Shelly"

# Instala dependências do sistema
RUN apk add --no-cache \
    dumb-init \
    avahi \
    avahi-tools \
    dbus

# Define diretório de trabalho
WORKDIR /app

# Copia arquivos de dependências
COPY package*.json ./

# Instala dependências de produção
RUN npm ci --only=production && \
    npm cache clean --force

# Copia código fonte
COPY src ./src

# Cria usuário não-root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Define permissões
RUN chown -R nodejs:nodejs /app

# Muda para usuário não-root
USER nodejs

# Expõe portas
EXPOSE 3001

# Variáveis de ambiente padrão
ENV NODE_ENV=production \
    PORT=3001 \
    LOG_LEVEL=info \
    NETWORK_PREFIX=10.1.100

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3001/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Usa dumb-init para gerenciar processos
ENTRYPOINT ["dumb-init", "--"]

# Comando de inicialização
CMD ["node", "src/server.js"]
