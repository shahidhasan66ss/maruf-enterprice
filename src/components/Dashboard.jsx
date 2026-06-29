import React, { useMemo } from 'react';
import { 
  Package, 
  AlertTriangle, 
  Banknote, 
  Activity,
  ArrowRightLeft,
  Layers,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

export default function Dashboard({ stats, activities, lowStockProducts, setActiveTab, transactions = [], products = [], setSelectedCompanyId, setGlobalSearchTerm }) {
  const totalProducts = stats?.total_products || 0;
  const lowStockCount = stats?.low_stock_count || 0;
  const totalStockValue = stats?.total_stock_value || 0;
  
  // Calculate real accurate sales
  const { realSalesToday, realAllTimeSales } = useMemo(() => {
    let today = 0;
    let allTime = 0;
    // Get local date string YYYY-MM-DD
    const todayDateStr = new Date().toLocaleString('sv').split(' ')[0];

    const priceMap = {};
    if (products) {
      products.forEach(p => { priceMap[p.id] = parseFloat(p.unit_price) || 0; });
    }

    if (transactions && transactions.length > 0) {
      transactions.forEach(t => {
        if (t.type === 'SALE') {
          const dateMatch = t.notes && t.notes.match(/for (\d{4}-\d{2}-\d{2})/);
          let txDateStr = '';
          if (dateMatch) {
            txDateStr = dateMatch[1];
          } else if (t.timestamp) {
            txDateStr = t.timestamp.split('T')[0].split(' ')[0];
          }
          
          const qty = parseInt(t.quantity, 10) || 0;
          const price = priceMap[t.product_id] || 0;
          const value = qty * price;

          allTime += value;
          if (txDateStr === todayDateStr) {
            today += value;
          }
        }
      });
    }
    return { realSalesToday: today, realAllTimeSales: allTime };
  }, [transactions, products]);

  // Calculate percentage of products that are healthy (not low stock)
  const healthyCount = totalProducts - lowStockCount;
  const stockHealthRate = totalProducts > 0 ? Math.round((healthyCount / totalProducts) * 100) : 100;

  // Generate real 7-day sales trend data
  const { pathFill, pathStroke, labels } = useMemo(() => {
    const data = [];
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Create 7 day buckets
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      data.push({ 
        date: d, 
        label: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
        value: 0 
      });
    }

    if (transactions && transactions.length > 0) {
      transactions.forEach(tx => {
        if (tx.type === 'OUT' || tx.type === 'SALE') {
          const txDate = new Date(tx.timestamp);
          txDate.setHours(0,0,0,0);
          const target = data.find(item => item.date.getTime() === txDate.getTime());
          if (target) {
            target.value += parseInt(tx.quantity, 10) || 0;
          }
        }
      });
    }

    const values = data.map(d => d.value);
    const maxVal = Math.max(...values, 10); // Use min max of 10 for visual scale
    const width = 300;
    const height = 100;
    const padding = 15;
    const chartHeight = height - padding * 2;

    const getY = (val) => height - padding - (val / maxVal) * chartHeight;
    const getX = (index) => (index / (values.length - 1)) * width;

    // Build stroke path
    let pStroke = `M 0 ${getY(values[0])}`;
    for (let i = 1; i < values.length; i++) {
      // Use simple linear connections
      pStroke += ` L ${getX(i)} ${getY(values[i])}`;
    }

    // Build fill path
    let pFill = `${pStroke} L ${width} ${height} L 0 ${height} Z`;

    return {
      pathFill: pFill,
      pathStroke: pStroke,
      labels: data.map(d => d.label)
    };
  }, [transactions]);

  return (
    <div style={{ animation: 'modalFadeIn 0.4s ease-out' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1>Wholesale Dealership Dashboard</h1>
        <p style={{ color: 'hsl(var(--text-muted))' }}>Real-time analytics and inventory health overview</p>
      </header>

      {/* Top Row: Quick Stats */}
      <div className="dashboard-grid" style={{ marginBottom: '2rem' }}>
        <div className="card stat-card" onClick={() => setActiveTab('daily-sales')} style={{ cursor: 'pointer' }}>
          <div className="stat-header">
            <div className="stat-icon success">
              <Banknote size={20} />
            </div>
            <span className="stat-label">Today's Total Sales</span>
          </div>
          <div className="stat-value" style={{ color: '#10B981', marginTop: 0 }}>
            ৳{realSalesToday.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="card stat-card" onClick={() => setActiveTab('daily-sales')} style={{ cursor: 'pointer' }}>
          <div className="stat-header">
            <div className="stat-icon primary">
              <Activity size={20} />
            </div>
            <span className="stat-label">All-Time Sales</span>
          </div>
          <div className="stat-value" style={{ color: '#3B82F6', marginTop: 0 }}>
            ৳{realAllTimeSales.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="card stat-card" onClick={() => {
          if (setSelectedCompanyId) setSelectedCompanyId('all');
          if (setGlobalSearchTerm) setGlobalSearchTerm('');
          setActiveTab('company-products');
        }} style={{ cursor: 'pointer' }}>
          <div className="stat-header">
            <div className="stat-icon purple">
              <Package size={20} />
            </div>
            <span className="stat-label">Current Total Stocks</span>
          </div>
          <div className="stat-value" style={{ color: '#8B5CF6', marginTop: 0 }}>
            {products ? products.reduce((sum, p) => sum + (parseInt(p.stock_level, 10) || 0), 0).toLocaleString() : 0} Items
          </div>
        </div>

        <div className="card stat-card" onClick={() => setActiveTab('stock')} style={{ cursor: 'pointer' }}>
          <div className="stat-header">
            <div className="stat-icon warning" style={{ backgroundColor: lowStockCount > 0 ? 'rgba(244, 63, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: lowStockCount > 0 ? '#F43F5E' : '#F59E0B' }}>
              <AlertTriangle size={20} />
            </div>
            <span className="stat-label">Stock Alerts</span>
          </div>
          <div className="stat-value" style={{ color: lowStockCount > 0 ? '#F43F5E' : '#fff', marginTop: 0 }}>
            {lowStockCount}
          </div>
        </div>
      </div>

      {/* Middle Row: Analytics Visuals */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
        
        {/* Dynamic Sales Trend Chart */}
        <div className="card" style={{ flex: 2, display: 'flex', flexDirection: 'column', minWidth: '400px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <TrendingUp size={22} color="#3B82F6" />
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Sales Movement Trend (7 Days)</h2>
          </div>
          
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '1rem 0' }}>
            <div style={{ height: '140px', width: '100%', position: 'relative' }}>
              <svg viewBox="0 0 300 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                <defs>
                  <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(59, 130, 246, 0.4)" />
                    <stop offset="100%" stopColor="rgba(59, 130, 246, 0)" />
                  </linearGradient>
                </defs>
                <path 
                  d={pathFill} 
                  fill="url(#chart-gradient)" 
                  style={{ transition: 'd 0.5s ease-in-out' }}
                />
                <path 
                  d={pathStroke} 
                  fill="transparent" 
                  stroke="#3B82F6" 
                  strokeWidth="3" 
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ transition: 'd 0.5s ease-in-out' }}
                />
              </svg>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', fontSize: '0.8rem', color: 'hsl(var(--text-muted))', padding: '0 5px' }}>
              {labels.map((lbl, idx) => (
                <span key={idx} style={{ color: lbl === 'Today' ? '#fff' : 'inherit', fontWeight: lbl === 'Today' ? 600 : 400 }}>{lbl}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Stock Health Circle */}
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h2 style={{ width: '100%', textAlign: 'left', margin: '0 0 1rem 0', fontSize: '1.25rem' }}>Overall Stock Health</h2>
          
          <div style={{ position: 'relative', width: '160px', height: '160px', margin: '1rem 0' }}>
            <svg width="160" height="160" style={{ transform: 'rotate(-90deg)' }}>
              <circle 
                cx="80" cy="80" r="70" 
                fill="transparent" 
                stroke="rgba(255,255,255,0.05)" 
                strokeWidth="12" 
              />
              <circle 
                cx="80" cy="80" r="70" 
                fill="transparent" 
                stroke="url(#blue-green-grad)" 
                strokeWidth="12" 
                strokeDasharray="440"
                strokeDashoffset={440 - (440 * stockHealthRate) / 100}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
              />
              <defs>
                <linearGradient id="blue-green-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
            </svg>
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', lineHeight: 1 }}>
                {stockHealthRate}%
              </span>
              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginTop: '0.25rem' }}>Healthy</span>
            </div>
          </div>
          
          <p style={{ textAlign: 'center', color: 'hsl(var(--text-muted))', fontSize: '0.9rem', marginTop: '1rem' }}>
            {healthyCount} out of {totalProducts} products have sufficient stock levels.
          </p>
        </div>
      </div>

      {/* Bottom Row: Activities & Alerts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        
        {/* Recent Activity Log */}
        <div className="card" style={{ flex: 2, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <Activity size={22} style={{ color: '#8B5CF6' }} />
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>System Activity Logs</h2>
          </div>
          
          <div className="activity-list" style={{ maxHeight: '350px', overflowY: 'auto', paddingRight: '0.5rem' }}>
            {activities && activities.length > 0 ? (
              activities.map((act) => {
                const initial = act.user_name ? act.user_name[0].toUpperCase() : 'S';
                return (
                  <div key={act.id} className="activity-item" style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
                    <div className="activity-avatar" style={{ color: '#10B981', background: 'rgba(16, 185, 129, 0.1)', flexShrink: 0 }}>{initial}</div>
                    <div>
                      <div className="activity-text" style={{ fontSize: '0.95rem' }}>
                        <strong style={{ color: '#fff' }}>{act.user_name}</strong> {act.action}
                      </div>
                      <div className="activity-time" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                        {new Date(act.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: 'hsl(var(--text-muted))' }}>
                No database activity logged recently.
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <AlertCircle size={22} style={{ color: '#F43F5E' }} />
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Critical Low Stock</h2>
          </div>
          
          <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
            {lowStockProducts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: 'hsl(var(--text-muted))', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Package size={30} color="#10B981" />
                </div>
                <span>All products are well stocked!</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {lowStockProducts.map(product => (
                  <div 
                    key={product.id} 
                    onClick={() => {
                      if(setSelectedCompanyId) setSelectedCompanyId(product.company_id);
                      if(setGlobalSearchTerm) setGlobalSearchTerm(product.sku);
                      setActiveTab('company-products');
                    }}
                    style={{ 
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      background: 'rgba(244, 63, 94, 0.05)', padding: '1rem', borderRadius: '8px',
                      borderLeft: '4px solid #F43F5E', cursor: 'pointer', transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(244, 63, 94, 0.1)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(244, 63, 94, 0.05)'}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem', color: '#fff' }}>{product.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginTop: '0.2rem' }}>
                        SKU: {product.sku}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ 
                        display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: '6px',
                        backgroundColor: '#F43F5E', color: '#fff', fontSize: '0.85rem', fontWeight: 700 
                      }}>
                        {product.stock_level} Left
                      </span>
                      <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '0.3rem' }}>
                        Min: {product.min_stock}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
