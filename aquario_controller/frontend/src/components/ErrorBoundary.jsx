import React from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'

/**
 * Error Boundary - Captura erros de renderização e previne crash completo da aplicação
 *
 * Uso:
 * <ErrorBoundary>
 *   <ComponenteQuePoderaCrashar />
 * </ErrorBoundary>
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0
    }
  }

  static getDerivedStateFromError(error) {
    // Atualiza o estado para renderizar UI de fallback
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    // Log do erro para debugging
    console.error('[ErrorBoundary] Erro capturado:', error)
    console.error('[ErrorBoundary] Stack trace:', errorInfo.componentStack)

    this.setState(prevState => ({
      error,
      errorInfo,
      errorCount: prevState.errorCount + 1
    }))

    // Em produção, poderia enviar para serviço de monitorização
    // exemplo: Sentry.captureException(error)
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    })
  }

  render() {
    if (this.state.hasError) {
      // UI de fallback customizada
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '400px',
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '12px',
          margin: '2rem'
        }}>
          <AlertCircle
            size={64}
            style={{
              color: 'var(--color-danger)',
              marginBottom: '1rem'
            }}
          />
          <h2 style={{
            marginBottom: '0.5rem',
            color: 'var(--text-primary)'
          }}>
            Algo correu mal
          </h2>
          <p style={{
            marginBottom: '1.5rem',
            color: 'var(--text-secondary)',
            maxWidth: '500px'
          }}>
            Ocorreu um erro inesperado na aplicação. Por favor, tente recarregar a página ou contacte o suporte se o problema persistir.
          </p>

          {/* Mostra detalhes do erro em desenvolvimento */}
          {import.meta.env.DEV && this.state.error && (
            <details style={{
              marginBottom: '1.5rem',
              padding: '1rem',
              backgroundColor: 'var(--bg-primary)',
              borderRadius: '8px',
              textAlign: 'left',
              maxWidth: '600px',
              width: '100%'
            }}>
              <summary style={{
                cursor: 'pointer',
                fontWeight: 'bold',
                marginBottom: '0.5rem',
                color: 'var(--text-primary)'
              }}>
                Detalhes do erro (desenvolvimento)
              </summary>
              <pre style={{
                fontSize: '0.75rem',
                overflow: 'auto',
                padding: '0.5rem',
                backgroundColor: 'rgba(0,0,0,0.2)',
                borderRadius: '4px',
                color: 'var(--text-secondary)'
              }}>
                {this.state.error.toString()}
                {'\n\n'}
                {this.state.errorInfo?.componentStack}
              </pre>
            </details>
          )}

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              onClick={this.handleReset}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1.5rem',
                backgroundColor: 'var(--color-primary)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '500',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
              onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
            >
              <RefreshCw size={18} />
              Tentar novamente
            </button>

            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '500',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = 'var(--bg-hover)'}
              onMouseOut={(e) => e.target.style.backgroundColor = 'var(--bg-tertiary)'}
            >
              Recarregar página
            </button>
          </div>

          {this.state.errorCount > 1 && (
            <p style={{
              marginTop: '1rem',
              fontSize: '0.875rem',
              color: 'var(--text-tertiary)'
            }}>
              Este erro ocorreu {this.state.errorCount} vezes
            </p>
          )}
        </div>
      )
    }

    // Renderiza children normalmente se não houver erro
    return this.props.children
  }
}

export default ErrorBoundary
