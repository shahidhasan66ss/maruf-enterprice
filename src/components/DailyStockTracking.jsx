import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Save, Plus, Minus, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { api, getApiBaseUrl } from '../utils/api';

export default function DailyStockTracking({ dbConnected }) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Modal states
  const [activeProduct, setActiveProduct] = useState(null);
  const [txType, setTxType] = useState('IN');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [recordedBy, setRecordedBy] = useState('Staff');

  const fetchDailyStock = async (selectedDate) => {
    if (!dbConnected) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.getDailyStock(selectedDate);
      setRecords(res.data?.records || []);
      setSummary(res.data?.summary || null);
    } catch (err) {
      setErrorMsg("Error fetching daily stock: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyStock(date);
  }, [date, dbConnected]);

  const handleDateChange = (e) => {
    setDate(e.target.value);
  };

  const openLogModal = (product, type) => {
    setActiveProduct(product);
    setTxType(type);
    setQuantity('');
    setNotes('');
    setSuccessMsg('');
    setErrorMsg('');
  };

  const closeLogModal = () => {
    setActiveProduct(null);
  };

  const handleSubmitTransaction = async (e) => {
    e.preventDefault();
    if (!quantity || parseInt(quantity) <= 0) {
      setErrorMsg('Quantity must be greater than 0.');
      return;
    }
    
    try {
      await api.updateDailyStock({
        product_id: activeProduct.product_id,
        date: date,
        type: txType,
        quantity: parseInt(quantity),
        notes: notes,
        recorded_by: recordedBy
      });
      
      setSuccessMsg(`Successfully logged ${quantity} units ${txType} for ${activeProduct.product_name}.`);
      closeLogModal();
      fetchDailyStock(date); // refresh the data to show updated closing stock
      
      // Auto-hide success message
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg("Transaction failed: " + err.message);
    }
  };

  return (
    <div className="fade-in">
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <div>
          <h1>Daily Stock Tracking</h1>
          <p>Monitor daily opening, in, out, and closing stocks</p>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="form-group" style={{ marginBottom: 0, flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <CalendarIcon size={18} style={{ color: 'hsl(var(--text-muted))' }} />
            <input 
              type="date" 
              className="form-input" 
              value={date} 
              onChange={handleDateChange}
              max={new Date().toISOString().split('T')[0]} // restrict to today or past
            />
          </div>
          <button className="secondary-btn" onClick={() => fetchDailyStock(date)} disabled={loading}>
            <RefreshCw size={18} className={loading ? "spin" : ""} />
          </button>
        </div>
      </header>

      {successMsg && (
        <div style={{ marginBottom: '1.5rem', padding: '1rem', borderRadius: '8px', display: 'flex', gap: '0.5rem', color: '#10B981', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
          <CheckCircle size={18} style={{ flexShrink: 0 }} />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && !activeProduct && (
        <div style={{ marginBottom: '1.5rem', padding: '1rem', borderRadius: '8px', display: 'flex', gap: '0.5rem', color: '#F43F5E', backgroundColor: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Summary Cards */}
      {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          <div className="card stat-card">
            <h3 className="stat-title">Total Opening</h3>
            <div className="stat-value">{summary.total_opening}</div>
          </div>
          <div className="card stat-card">
            <h3 className="stat-title" style={{ color: '#3B82F6' }}>Total Stock IN</h3>
            <div className="stat-value">{summary.total_in}</div>
          </div>
          <div className="card stat-card">
            <h3 className="stat-title" style={{ color: '#F59E0B' }}>Total Stock OUT</h3>
            <div className="stat-value">{summary.total_out}</div>
          </div>
          <div className="card stat-card">
            <h3 className="stat-title" style={{ color: '#10B981' }}>Total Closing</h3>
            <div className="stat-value">{summary.total_closing}</div>
          </div>
        </div>
      )}

      <div className="card table-container" style={{ padding: 0 }}>
        {loading && records.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: 'hsl(var(--text-muted))' }}>
            Loading daily stock data...
          </div>
        ) : records.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: 'hsl(var(--text-muted))' }}>
            No products found for tracking.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th style={{ textAlign: 'center' }}>Opening</th>
                <th style={{ textAlign: 'center' }}>Stock IN</th>
                <th style={{ textAlign: 'center' }}>Stock OUT</th>
                <th style={{ textAlign: 'center' }}>Closing</th>
                <th style={{ textAlign: 'center' }}>Log Action</th>
              </tr>
            </thead>
            <tbody>
              {records.map(record => (
                <tr key={record.product_id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      {record.product_image ? (
                        <img 
                          src={`${getApiBaseUrl().replace(/\/$/, '')}/${record.product_image}`} 
                          alt="" 
                          style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '4px', backgroundColor: 'var(--card-bg)' }}
                        />
                      ) : (
                        <div style={{ width: '36px', height: '36px', borderRadius: '4px', backgroundColor: 'rgba(255,255,255,0.05)' }} />
                      )}
                      <div>
                        <div style={{ fontWeight: 600, color: '#fff' }}>{record.product_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{record.product_sku}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 500 }}>{record.opening_stock}</td>
                  <td style={{ textAlign: 'center', color: '#3B82F6', fontWeight: 600 }}>{record.stock_in > 0 ? `+${record.stock_in}` : '-'}</td>
                  <td style={{ textAlign: 'center', color: '#F59E0B', fontWeight: 600 }}>{record.stock_out > 0 ? `-${record.stock_out}` : '-'}</td>
                  <td style={{ textAlign: 'center', fontWeight: 700, color: '#10B981' }}>{record.closing_stock}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                      <button 
                        className="btn primary-btn" 
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6', border: '1px solid rgba(59, 130, 246, 0.3)' }}
                        onClick={() => openLogModal(record, 'IN')}
                        title="Log Restock (IN)"
                      >
                        <Plus size={14} /> IN
                      </button>
                      <button 
                        className="btn primary-btn" 
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B', border: '1px solid rgba(245, 158, 11, 0.3)' }}
                        onClick={() => openLogModal(record, 'OUT')}
                        title="Log Sale/Damage (OUT)"
                      >
                        <Minus size={14} /> OUT
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Transaction Logging Modal */}
      {activeProduct && (
        <div className="modal-overlay">
          <form className="modal-content card" onSubmit={handleSubmitTransaction}>
            <h2 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {txType === 'IN' ? <Plus color="#3B82F6"/> : <Minus color="#F59E0B"/>}
              Log Stock {txType}
            </h2>
            <p style={{ color: 'hsl(var(--text-muted))', marginBottom: '1.5rem' }}>
              For <strong>{activeProduct.product_name}</strong> on {date}
            </p>

            {errorMsg && (
              <div style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: '6px', fontSize: '0.85rem', color: '#F43F5E', backgroundColor: 'rgba(244, 63, 94, 0.1)' }}>
                {errorMsg}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Quantity</label>
                <input 
                  type="number" 
                  min="1" 
                  className="form-input" 
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="0"
                  required
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="form-label">Staff Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={recordedBy}
                  onChange={(e) => setRecordedBy(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes / Remarks</label>
              <textarea 
                className="form-input" 
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={txType === 'IN' ? "Supplier invoice, shipment ID..." : "Sales receipt, damage report..."}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" className="secondary-btn" style={{ flex: 1 }} onClick={closeLogModal}>
                Cancel
              </button>
              <button 
                type="submit" 
                className="primary-btn" 
                style={{ 
                  flex: 1, 
                  backgroundColor: txType === 'IN' ? '#3B82F6' : '#F59E0B',
                  borderColor: txType === 'IN' ? '#3B82F6' : '#F59E0B'
                }}
              >
                <Save size={18} />
                Confirm {txType}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
