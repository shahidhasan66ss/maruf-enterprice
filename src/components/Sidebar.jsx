import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Building2,
  Package, 
  ShoppingCart,
  FileBarChart,
  Database, 
  Server,
  X,
  ChevronsLeft,
  ChevronsRight,
  Settings
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, dbConnected, isOpen, setIsOpen, onCollapsedChange }) {
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { id: 'dashboard',        label: 'Dashboard',      icon: LayoutDashboard },
    { id: 'companies',        label: 'Companies',       icon: Building2 },
    { id: 'company-products', label: 'Products',       icon: Package },
    { id: 'stock',            label: 'Stock',           icon: Database },
    { id: 'daily-sales',      label: 'Daily Sales',     icon: ShoppingCart },
    { id: 'expenses',         label: 'Daily Expense',   icon: FileBarChart },
    { id: 'settings',         label: 'Settings',        icon: Settings },
  ];

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    if (onCollapsedChange) onCollapsedChange(next);
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>

      {/* ── Brand ── */}
      <div className="sidebar-brand">
        <div className="sidebar-logo">W</div>
        <span className="sidebar-title">Dealership OS</span>

        {/* Mobile close */}
        {isOpen && (
          <button
            className="sidebar-collapse-btn"
            style={{ marginLeft: 'auto', width: 'auto', padding: '0.4rem' }}
            onClick={() => setIsOpen(false)}
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* ── Nav Items ── */}
      <nav className="sidebar-nav">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => { setActiveTab(id); setIsOpen(false); }}
            className={`nav-link ${activeTab === id ? 'active' : ''}`}
          >
            <Icon size={19} style={{ flexShrink: 0 }} />
            <span className="nav-label">{label}</span>
            {/* Tooltip shown only in icon-only mode */}
            <span className="nav-tooltip">{label}</span>
          </button>
        ))}
      </nav>

      {/* ── Footer ── */}
      <div className="sidebar-footer">

        {/* Collapse toggle — always at the very bottom */}
        {!isOpen && (
          <button
            className="sidebar-collapse-btn"
            onClick={toggleCollapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed
              ? <ChevronsRight size={18} style={{ flexShrink: 0 }} />
              : <ChevronsLeft  size={18} style={{ flexShrink: 0 }} />}
            <span className="collapse-btn-label">
              {collapsed ? 'Expand' : 'Collapse'}
            </span>
          </button>
        )}
      </div>
    </aside>
  );
}
