import React from 'react';
import { 
  LayoutDashboard, 
  Building2,
  Package, 
  ShoppingCart,
  History,
  FileBarChart,
  Database, 
  Server,
  X,
  CalendarDays
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, dbConnected, isOpen, setIsOpen }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'companies', label: 'Companies', icon: Building2 },
    { id: 'inventory', label: 'Products Master', icon: Package },
    { id: 'daily-stock', label: 'Daily Stock', icon: CalendarDays },
    { id: 'daily-sales', label: 'Daily Sales', icon: ShoppingCart },
    { id: 'stock-register', label: 'Stock History', icon: History },
    { id: 'reports', label: 'Sales Reports', icon: FileBarChart },
    { id: 'db-status', label: 'Database Setup', icon: Database },
  ];

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <div className="sidebar-logo">W</div>
        <span className="sidebar-title">Dealership OS</span>
        {isOpen && (
          <button 
            className="delete-member-btn" 
            style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}
            onClick={() => setIsOpen(false)}
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsOpen(false);
              }}
              className={`nav-link ${activeTab === item.id ? 'active' : ''}`}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="connection-badge">
          <Server size={14} style={{ color: dbConnected ? '#10B981' : '#F43F5E' }} />
          <span>Localhost API:</span>
          <span className={`dot ${dbConnected ? 'online' : ''}`} />
          <span style={{ fontWeight: 700, color: dbConnected ? '#10B981' : '#F43F5E' }}>
            {dbConnected ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>
      </div>
    </aside>
  );
}
