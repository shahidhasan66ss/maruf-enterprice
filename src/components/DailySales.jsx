import React, { useState, useMemo } from 'react';
import { ShoppingCart, Search, Building2 } from 'lucide-react';

export default function DailySales({ products, onAddSale, dbConnected }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('ALL');
  const [salesData, setSalesData] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get unique companies from products
  const companies = useMemo(() => {
    const map = new Map();
    products.forEach(p => {
      if (p.company_id && !map.has(p.company_id)) {
        map.set(p.company_id, { id: p.company_id, name: p.company_name });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            p.sku.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCompany = selectedCompany === 'ALL' || p.company_id.toString() === selectedCompany.toString();
      return matchesSearch && matchesCompany;
    });
  }, [products, searchTerm, selectedCompany]);

  const handleQuantityChange = (productId, value) => {
    const qty = parseInt(value, 10);
    setSalesData(prev => ({
      ...prev,
      [productId]: isNaN(qty) ? '' : qty
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dbConnected) {
      alert("Offline Mode: Please connect to the database to log sales.");
      return;
    }

    const itemsToSubmit = Object.entries(salesData).filter(([_, qty]) => qty > 0);
    
    if (itemsToSubmit.length === 0) {
      alert("Please enter at least one sales quantity.");
      return;
    }

    setIsSubmitting(true);
    try {
      for (const [productId, quantity] of itemsToSubmit) {
        await onAddSale({
          product_id: parseInt(productId, 10),
          type: 'SALE',
          quantity: quantity,
          recorded_by: 'System User', // In a real app, use logged-in user
          notes: 'Daily sales entry'
        });
      }
      alert(`Successfully recorded ${itemsToSubmit.length} sales entries!`);
      setSalesData({}); // Reset form
    } catch (err) {
      alert("Error recording sales: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="header-actions" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Daily Sales Entry</h1>
          <p style={{ color: '#94a3b8' }}>Record daily product sales to automatically deduct stock.</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flex: '1 1 300px', marginBottom: 0 }}>
            <div style={{ position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Search products by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>
          <div className="form-group" style={{ flex: '1 1 200px', marginBottom: 0 }}>
            <div style={{ position: 'relative' }}>
              <Building2 size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.5rem', appearance: 'none' }}
              >
                <option value="ALL">All Companies</option>
                {companies.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product Info</th>
                <th>Company</th>
                <th>Price (৳)</th>
                <th>Current Stock</th>
                <th style={{ width: '150px' }}>Quantity Sold</th>
                <th style={{ width: '150px', textAlign: 'right' }}>Total (৳)</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map(product => {
                  const qty = salesData[product.id] || 0;
                  const total = (qty * parseFloat(product.unit_price)).toFixed(2);
                  const isStockLow = product.stock_level <= product.min_stock;

                  return (
                    <tr key={product.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#fff' }}>{product.name}</div>
                        <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{product.sku}</div>
                      </td>
                      <td style={{ color: '#e2e8f0' }}>{product.company_name || 'N/A'}</td>
                      <td style={{ color: '#10B981', fontWeight: 500 }}>{parseFloat(product.unit_price).toFixed(2)}</td>
                      <td>
                        <span className={`status-badge ${isStockLow ? 'out' : 'in'}`}>
                          {product.stock_level} units
                        </span>
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          max={product.stock_level}
                          value={salesData[product.id] === 0 ? '' : (salesData[product.id] || '')}
                          onChange={(e) => handleQuantityChange(product.id, e.target.value)}
                          placeholder="0"
                          className="form-input"
                          style={{ padding: '0.4rem', textAlign: 'center' }}
                        />
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: '#fff' }}>
                        {total > 0 ? total : '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
          <button 
            type="submit" 
            className="primary-btn" 
            disabled={isSubmitting || Object.values(salesData).every(v => !v || v <= 0)}
            style={{ padding: '0.8rem 2rem', fontSize: '1.1rem' }}
          >
            <ShoppingCart size={20} />
            <span>{isSubmitting ? 'Processing...' : 'Submit Daily Sales'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
