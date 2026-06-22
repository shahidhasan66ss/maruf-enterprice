import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error('App Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0f1117',
          fontFamily: "'Inter', sans-serif",
          padding: '2rem'
        }}>
          <div style={{
            maxWidth: '520px',
            width: '100%',
            background: 'linear-gradient(135deg, rgba(244,63,94,0.08) 0%, rgba(15,17,23,0.95) 100%)',
            border: '1px solid rgba(244,63,94,0.25)',
            borderRadius: '16px',
            padding: '2.5rem',
            textAlign: 'center'
          }}>
            {/* Icon */}
            <div style={{
              width: '64px', height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(244,63,94,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.5rem',
              fontSize: '2rem'
            }}>
              ⚠️
            </div>

            <h1 style={{ color: '#F43F5E', fontSize: '1.4rem', marginBottom: '0.75rem', fontWeight: 700 }}>
              Something Went Wrong
            </h1>
            <p style={{ color: '#94a3b8', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              The application encountered an unexpected error. This is usually caused by a database or network issue.
              Please check your connection or try again.
            </p>

            {/* Error Details */}
            {this.state.error && (
              <div style={{
                background: 'rgba(0,0,0,0.3)',
                borderRadius: '8px',
                padding: '0.75rem 1rem',
                marginBottom: '1.5rem',
                textAlign: 'left',
                border: '1px solid rgba(255,255,255,0.05)'
              }}>
                <p style={{ color: '#64748b', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Error Details
                </p>
                <p style={{ color: '#F59E0B', fontSize: '0.82rem', fontFamily: 'monospace', wordBreak: 'break-word' }}>
                  {this.state.error.toString()}
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                onClick={() => window.location.reload()}
                style={{
                  padding: '0.65rem 1.5rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
                  color: '#fff',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                🔄 Reload Page
              </button>
              <button
                onClick={() => this.setState({ hasError: false, error: null })}
                style={{
                  padding: '0.65rem 1.5rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: 'transparent',
                  color: '#94a3b8',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
