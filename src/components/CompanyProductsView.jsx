import React from 'react';
import { Package, Building2, ChevronDown } from 'lucide-react';
import CompanyProductGrid from './CompanyProductGrid';

const GRADIENTS = [
  'linear-gradient(135deg,#3B82F6,#8B5CF6)',
  'linear-gradient(135deg,#10B981,#3B82F6)',
  'linear-gradient(135deg,#F59E0B,#EF4444)',
  'linear-gradient(135deg,#8B5CF6,#EC4899)',
  'linear-gradient(135deg,#06B6D4,#3B82F6)',
  'linear-gradient(135deg,#EF4444,#F59E0B)',
];
const getGradient = (name = '') => GRADIENTS[name.charCodeAt(0) % GRADIENTS.length];

export default function CompanyProductsView({
  companyId, companies, products, transactions,
  onAddSale, onCreateProduct, onUpdateProduct, onDeleteProduct,
  setActiveTab, setSelectedCompanyId,
  globalSearchTerm, setGlobalSearchTerm
}) {
  const isAll = companyId === 'all' || !companyId;
  const company = isAll
    ? { id: 'all', name: 'All Companies' }
    : companies.find(c => c.id === companyId) || { id: 'all', name: 'All Companies' };

  const companyProducts = isAll
    ? products
    : products.filter(p => p.company_id === company.id);

  const lowStock = companyProducts.filter(p => p.stock_level <= p.min_stock).length;
  const totalUnits = companyProducts.reduce((s, p) => s + (p.stock_level || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', animation: 'modalFadeIn 0.35s ease-out' }}>

      {/* ── Page Header ── */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          {/* Left: Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: 48, height: 48, borderRadius: 14, flexShrink: 0,
              background: isAll ? 'linear-gradient(135deg,#3B82F6,#8B5CF6)' : getGradient(company.name),
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(59,130,246,0.3)',
            }}>
              <Package size={22} color="#fff" />
            </div>
            <div>
              <h1 style={{ margin: 0, lineHeight: 1.1 }}>Products</h1>
              <p style={{ margin: '0.3rem 0 0', color: '#64748b', fontSize: '0.875rem' }}>
                {isAll ? 'All companies · full catalogue' : `${company.name} · product catalogue`}
              </p>
            </div>
          </div>

          {/* Right: Company Switcher */}
          <div style={{ position: 'relative' }}>
            <Building2 size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
            <ChevronDown size={14} style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
            <select
              value={isAll ? 'all' : company.id}
              onChange={e => setSelectedCompanyId(e.target.value === 'all' ? 'all' : parseInt(e.target.value, 10))}
              style={{
                paddingLeft: '2.3rem', paddingRight: '2.3rem',
                height: 40, borderRadius: 10, appearance: 'none',
                border: '1px solid rgba(255,255,255,0.09)',
                background: 'rgba(15,23,42,0.6)', color: '#fff',
                fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer', outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.5)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.09)'}
            >
              <option value="all">All Companies</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {/* ── Quick Stats Strip ── */}
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
          {[
            { label: 'Products', value: companyProducts.length, color: '#3B82F6', bg: 'rgba(59,130,246,0.1)' },
            { label: 'Low Stock', value: lowStock, color: lowStock > 0 ? '#F43F5E' : '#10B981', bg: lowStock > 0 ? 'rgba(244,63,94,0.1)' : 'rgba(16,185,129,0.1)' },
            { label: 'Total Units', value: totalUnits.toLocaleString(), color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' },
            { label: 'Companies', value: isAll ? companies.length : 1, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} style={{
              display: 'flex', alignItems: 'center', gap: '0.6rem',
              padding: '0.5rem 1rem', borderRadius: 10,
              background: bg, border: `1px solid ${color}22`,
            }}>
              <span style={{ fontSize: '1rem', fontWeight: 700, color }}>{value}</span>
              <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 500 }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Main Product Grid Card ── */}
      <div style={{
        flex: 1,
        background: 'rgba(15,23,42,0.5)',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: 18,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <CompanyProductGrid
          company={company}
          companies={companies}
          products={products}
          transactions={transactions}
          onAddSale={onAddSale}
          onCreateProduct={onCreateProduct}
          onUpdateProduct={onUpdateProduct}
          onDeleteProduct={onDeleteProduct}
          globalSearchTerm={globalSearchTerm}
          setGlobalSearchTerm={setGlobalSearchTerm}
        />
      </div>
    </div>
  );
}
