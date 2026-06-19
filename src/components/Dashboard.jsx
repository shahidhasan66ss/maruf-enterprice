import React from 'react';
import { 
  Package, 
  AlertTriangle, 
  DollarSign, 
  Activity,
  ArrowRightLeft,
  Building2
} from 'lucide-react';

export default function Dashboard({ stats, activities, lowStockProducts, setActiveTab }) {
  const totalProducts = stats?.total_products || 0;
  const lowStockCount = stats?.low_stock_count || 0;
  const totalStockValue = stats?.total_stock_value || 0;
  const salesToday = stats?.sales_today || 0;
  const totalCompanies = stats?.total_companies || 0;
  
  // Calculate percentage of products that are healthy (not low stock)
  const healthyCount = totalProducts - lowStockCount;
  const stockHealthRate = totalProducts > 0 ? Math.round((healthyCount / totalProducts) * 100) : 100;

  return (
    <div style={{ animation: 'modalFadeIn 0.4s ease-out' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1>Wholesale Dealership Dashboard</h1>
        <p>Real-time analytics for your daily sales and overall stock</p>
      </header>

      {/* Stats Cards */}
      <div className="dashboard-grid">
        <div className="card stat-card" onClick={() => setActiveTab('daily-sales')} style={{ cursor: 'pointer' }}>
          <div>
            <span className="stat-label">Daily Sales (Today)</span>
            <div className="stat-value" style={{ color: '#10B981' }}>
              ৳{salesToday.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="stat-icon success">
            <DollarSign size={24} />
          </div>
        </div>

        <div className="card stat-card" onClick={() => setActiveTab('inventory')} style={{ cursor: 'pointer' }}>
          <div>
            <span className="stat-label">Total Stock Value</span>
            <div className="stat-value">
              ৳{totalStockValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="stat-icon purple">
            <Package size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <span className="stat-label">Stock Alerts</span>
            <div className="stat-value" style={{ color: lowStockCount > 0 ? '#F43F5E' : '#fff' }}>
              {lowStockCount}
            </div>
          </div>
          <div className="stat-icon warning" style={{ backgroundColor: lowStockCount > 0 ? 'rgba(244, 63, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: lowStockCount > 0 ? '#F43F5E' : '#F59E0B' }}>
            <AlertTriangle size={24} />
          </div>
        </div>

        <div className="card stat-card" onClick={() => setActiveTab('companies')} style={{ cursor: 'pointer' }}>
          <div>
            <span className="stat-label">Partner Companies</span>
            <div className="stat-value">{totalCompanies}</div>
          </div>
          <div className="stat-icon primary">
            <Building2 size={24} />
          </div>
        </div>
      </div>

      {/* Analytics Visuals & Activity */}
      <div className="analytics-container">
        {/* Main Analytics Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h2>Stock Health & Distribution</h2>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'center', justifyContent: 'space-around', margin: '1rem 0' }}>
            {/* Circle Progress */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ position: 'relative', width: '120px', height: '120px' }}>
                <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
                  <circle 
                    cx="60" cy="60" r="50" 
                    fill="transparent" 
                    stroke="rgba(255,255,255,0.05)" 
                    strokeWidth="10" 
                  />
                  <circle 
                    cx="60" cy="60" r="50" 
                    fill="transparent" 
                    stroke="url(#blue-purple-grad)" 
                    strokeWidth="10" 
                    strokeDasharray="314"
                    strokeDashoffset={314 - (314 * stockHealthRate) / 100}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
                  />
                  <defs>
                    <linearGradient id="blue-purple-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#3B82F6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.5rem', fontWeight: 700, color: '#fff'
                }}>
                  {stockHealthRate}%
                </div>
              </div>
              <span style={{ fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', fontWeight: 500 }}>
                Stock Health Rate
              </span>
            </div>

            {/* Custom SVG Line Chart */}
            <div style={{ flex: 1, minWidth: '200px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
                <span>Sales Trend</span>
                <span>Weekly Movement</span>
              </div>
              <div style={{ height: '100px', width: '100%', position: 'relative' }}>
                <svg viewBox="0 0 300 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                  <path 
                    d="M 0 70 Q 75 20 150 40 T 300 10 L 300 100 L 0 100 Z" 
                    fill="url(#chart-gradient)" 
                  />
                  <path 
                    d="M 0 70 Q 75 20 150 40 T 300 10" 
                    fill="transparent" 
                    stroke="#10B981" 
                    strokeWidth="3" 
                  />
                  <defs>
                    <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(16, 185, 129, 0.3)" />
                      <stop offset="100%" stopColor="rgba(16, 185, 129, 0)" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
                <span>Mon</span>
                <span>Wed</span>
                <span>Fri</span>
                <span>Today</span>
              </div>
            </div>
          </div>

          {/* Low Stock Items table */}
          <div style={{ marginTop: '1rem', borderTop: '1px solid hsl(var(--border-color) / 0.5)', paddingTop: '1rem' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={16} style={{ color: '#F59E0B' }} />
              <span>Low Stock Alerts</span>
            </h3>
            {lowStockProducts.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>
                All products are at healthy stock levels.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {lowStockProducts.map(product => (
                  <div 
                    key={product.id} 
                    onClick={() => setActiveTab('inventory')}
                    style={{ 
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      background: 'rgba(255, 255, 255, 0.02)', padding: '0.75rem 1rem', borderRadius: '8px',
                      borderLeft: '4px solid #F59E0B', cursor: 'pointer'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{product.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                        SKU: {product.sku} | Company: {product.company_name || 'N/A'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="badge badge-high" style={{ backgroundColor: 'rgba(244,63,94,0.15)', color: '#F43F5E' }}>
                        Stock: {product.stock_level}
                      </span>
                      <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem' }}>
                        Min Limit: {product.min_stock}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Log */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <Activity size={20} style={{ color: '#8B5CF6' }} />
            <h2>System Activity Logs</h2>
          </div>
          
          <div className="activity-list">
            {activities && activities.length > 0 ? (
              activities.map((act) => {
                const initial = act.user_name ? act.user_name[0].toUpperCase() : 'I';
                return (
                  <div key={act.id} className="activity-item">
                    <div className="activity-avatar" style={{ color: '#10B981' }}>{initial}</div>
                    <div>
                      <div className="activity-text">
                        <strong style={{ color: '#fff' }}>{act.user_name}</strong> {act.action}
                      </div>
                      <div className="activity-time">
                        {new Date(act.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem 0', color: 'hsl(var(--text-muted))' }}>
                No database activity logged. Connect your local server to load logs.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
