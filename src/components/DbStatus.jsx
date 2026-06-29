import React, { useState, useEffect } from 'react';
import { Database, Server, RefreshCw, CheckCircle, AlertTriangle, Save, Code } from 'lucide-react';
import { getApiBaseUrl, setApiBaseUrl } from '../utils/api';

export default function DbStatus({ dbConnected, onTestConnection, onSetupDatabase }) {
  const [apiUrl, setApiUrl] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [setupResult, setSetupResult] = useState(null);

  useEffect(() => {
    setApiUrl(getApiBaseUrl());
  }, []);

  const handleSaveUrl = () => {
    setApiUrl(apiUrl.trim());
    setApiBaseUrl(apiUrl.trim());
    setTestResult({ status: 'warning', message: 'API Base URL saved! Please test connection.' });
  };

  const handleTest = async () => {
    setLoading(true);
    setTestResult(null);
    try {
      const res = await onTestConnection();
      if (res.connected) {
        setTestResult({
          status: 'success',
          message: 'Connected to PHP backend successfully! Database connection verified.'
        });
      } else {
        setTestResult({
          status: 'error',
          message: `Could not connect to database. Backend message: ${res.error || 'Connection timed out'}`
        });
      }
    } catch (err) {
      setTestResult({
        status: 'error',
        message: 'Could not reach PHP API. Make sure your local PHP server is running.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSetup = async () => {
    setLoading(true);
    setSetupResult(null);
    try {
      const res = await onSetupDatabase();
      if (res.status === 'success') {
        setSetupResult({
          status: 'success',
          message: `${res.message || 'Database configured successfully!'} (Executed ${res.data?.statements_executed || 0} SQL statements)`
        });
        // Retest connection
        await onTestConnection();
      } else {
        setSetupResult({
          status: 'error',
          message: res.message || 'Database initialization failed.'
        });
      }
    } catch (err) {
      setSetupResult({
        status: 'error',
        message: 'Failed to run setup.php. Verify your local server configuration.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ animation: 'modalFadeIn 0.4s ease-out' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1>Database & API Settings</h1>
        <p>Configure and initialize your localhost server environment</p>
      </header>

      <div className="db-status-container">
        {/* Status indicator */}
        <div className={`status-indicator ${dbConnected ? 'connected' : 'disconnected'}`}>
          <Server size={24} />
          <div>
            <div style={{ fontSize: '1.1rem' }}>
              Database Connection: {dbConnected ? 'CONNECTED' : 'DISCONNECTED'}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'inherit', opacity: 0.85, marginTop: '0.15rem' }}>
              {dbConnected 
                ? 'Your React frontend is successfully talking to PHP and MySQL!' 
                : 'Action required: Set up your local PHP server and MySQL connection.'}
            </p>
          </div>
        </div>

        {/* API Endpoint configuration */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h2>Localhost Server Configuration</h2>
          <p>
            If you are running the PHP backend on a custom port or path (e.g. XAMPP, Laragon, or built-in server), input the URL below.
          </p>

          <div className="form-group">
            <label className="form-label">PHP API Base URL</label>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <input 
                type="text" 
                className="form-input" 
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                style={{ flex: 1 }}
                placeholder="http://localhost:8000"
              />
              <button className="btn btn-secondary" onClick={handleSaveUrl}>
                <Save size={18} />
                <span>Save</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={handleTest} disabled={loading} style={{ flex: 1 }}>
              <RefreshCw size={16} className={loading ? 'spin' : ''} />
              <span>Test Connection</span>
            </button>
            
            <button className="btn btn-primary" onClick={handleSetup} disabled={loading} style={{ flex: 1 }}>
              <Database size={16} />
              <span>Initialize Database</span>
            </button>
          </div>

          <style>{`
            @keyframes spin { 100% { transform:rotate(360deg); } }
            .spin { animation: spin 1s linear infinite; }
          `}</style>

          {/* Connection Test Response */}
          {testResult && (
            <div style={{
              padding: '1rem', 
              borderRadius: '8px', 
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
              backgroundColor: testResult.status === 'success' ? 'rgba(16, 185, 129, 0.1)' : testResult.status === 'warning' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(244, 63, 94, 0.1)',
              color: testResult.status === 'success' ? '#10B981' : testResult.status === 'warning' ? '#F59E0B' : '#F43F5E',
              border: `1px solid ${testResult.status === 'success' ? 'rgba(16, 185, 129, 0.2)' : testResult.status === 'warning' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(244, 63, 94, 0.2)'}`
            }}>
              {testResult.status === 'success' ? <CheckCircle size={18} style={{ flexShrink: 0 }} /> : <AlertTriangle size={18} style={{ flexShrink: 0 }} />}
              <span>{testResult.message}</span>
            </div>
          )}

          {/* Setup Response */}
          {setupResult && (
            <div style={{
              padding: '1rem', 
              borderRadius: '8px', 
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
              backgroundColor: setupResult.status === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
              color: setupResult.status === 'success' ? '#10B981' : '#F43F5E',
              border: `1px solid ${setupResult.status === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)'}`
            }}>
              {setupResult.status === 'success' ? <CheckCircle size={18} style={{ flexShrink: 0 }} /> : <AlertTriangle size={18} style={{ flexShrink: 0 }} />}
              <span>{setupResult.message}</span>
            </div>
          )}
        </div>

        {/* Running instructions */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Code size={20} style={{ color: '#3B82F6' }} />
            <h2>How to Run Backend & Database</h2>
          </div>
          
          <div className="db-instructions">
            <p>To run this website, you need to spin up the PHP backend and start your MySQL database server locally:</p>
            <ol>
              <li>
                <strong>Start MySQL Database:</strong>
                <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                  Open your database management panel (like <strong>XAMPP</strong> or <strong>Laragon</strong>) and click <strong>Start</strong> next to MySQL. (By default, it uses username <code>root</code> with no password).
                </p>
              </li>
              <li>
                <strong>Start PHP Local Server:</strong>
                <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                  Open your terminal inside the project root folder (<code>adiba-enterprise</code>) and run the built-in PHP server using the backend folder as the document root:
                </p>
                <div className="code-box">php -S localhost:8000 -t backend</div>
              </li>
              <li>
                <strong>Click "Initialize Database":</strong>
                <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                  Click the blue <strong>Initialize Database</strong> button above. The frontend will trigger the PHP backend installer to automatically build tables and inject dummy seed data!
                </p>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
