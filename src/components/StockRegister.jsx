import React, { useState } from 'react';
import { PackagePlus, FileText, CheckCircle, AlertCircle } from 'lucide-react';

export default function StockRegister({ products, transactions, onAddTransaction }) {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [recordedBy, setRecordedBy] = useState('');
  const [notes, setNotes] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Find selected product to show current stock
  const selectedProduct = products.find(p => p.id === parseInt(productId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!productId || !quantity || !recordedBy) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    const qty = parseInt(quantity);
    if (qty <= 0) {
      setErrorMsg('Quantity must be greater than 0.');
      return;
    }

    try {
      await onAddTransaction({
        product_id: parseInt(productId),
        type: 'RESTOCK', // This component is now for restocking only
        quantity: qty,
        recorded_by: recordedBy,
        notes: notes.trim() || null
      });

      setSuccessMsg(`Stock added successfully for "${selectedProduct.name}"!`);
      setQuantity('');
      setNotes('');
    } catch (err) {
      setErrorMsg(err.message || 'Error processing transaction.');
    }
  };

  return (
    <div className="fade-in">
      <header style={{ marginBottom: '2rem' }}>
        <h1>Stock History & Restocking</h1>
        <p>Add new stock and view historical stock transactions</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* Transaction Logger Form */}
        <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h2>Add New Stock</h2>

          {/* Product selector */}
          <div className="form-group">
            <label className="form-label">Select Product *</label>
            <select 
              className="form-input" 
              value={productId} 
              onChange={(e) => {
                setProductId(e.target.value);
                setErrorMsg('');
                setSuccessMsg('');
              }}
              required
            >
              <option value="">-- Select Product --</option>
              {products.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) - {p.company_name}
                </option>
              ))}
            </select>
            {selectedProduct && (
              <span style={{ fontSize: '0.85rem', color: selectedProduct.stock_level <= selectedProduct.min_stock ? '#F59E0B' : '#10B981', fontWeight: 600, marginTop: '0.25rem', display: 'block' }}>
                Current Warehouse Stock: {selectedProduct.stock_level} units
              </span>
            )}
          </div>

          {/* Quantity & Recorded By */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Add Quantity *</label>
              <input 
                type="number" 
                className="form-input" 
                placeholder="Quantity" 
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Recorded By *</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Employee name" 
                value={recordedBy}
                onChange={(e) => setRecordedBy(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Notes */}
          <div className="form-group">
            <label className="form-label">Transaction Notes</label>
            <textarea 
              className="form-input" 
              placeholder="Supplier invoice no, order details, etc." 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows="2"
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Messages */}
          {errorMsg && (
            <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', display: 'flex', gap: '0.5rem', color: '#F43F5E', backgroundColor: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', display: 'flex', gap: '0.5rem', color: '#10B981', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <CheckCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{successMsg}</span>
            </div>
          )}

          <button type="submit" className="primary-btn" style={{ marginTop: '0.5rem' }}>
            <PackagePlus size={18} />
            <span>Add Stock to Inventory</span>
          </button>
        </form>

        {/* Transaction History Logs */}
        <div className="card table-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1.5rem 1.5rem 0 1.5rem' }}>
            <FileText size={20} style={{ color: '#8B5CF6' }} />
            <h2>Historical Transactions</h2>
          </div>

          <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
            {transactions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: 'hsl(var(--text-muted))', fontSize: '0.9rem' }}>
                No stock transactions logged yet.
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th style={{ textAlign: 'center' }}>Type</th>
                    <th style={{ textAlign: 'right' }}>Qty</th>
                    <th>Staff</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(tx => (
                    <tr key={tx.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#fff' }}>{tx.product_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', fontFamily: 'monospace' }}>
                          {tx.product_sku} | {tx.company_name}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ 
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.5rem',
                          borderRadius: '6px',
                          backgroundColor: tx.type === 'RESTOCK' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                          color: tx.type === 'RESTOCK' ? '#3B82F6' : '#F59E0B'
                        }}>
                          {tx.type}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: '#fff' }}>
                        {tx.quantity}
                      </td>
                      <td style={{ color: 'hsl(var(--text-secondary))' }}>
                        {tx.recorded_by}
                      </td>
                      <td style={{ color: 'hsl(var(--text-muted))', fontSize: '0.8rem' }}>
                        {new Date(tx.timestamp).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
