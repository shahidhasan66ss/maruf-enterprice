import React, { useState } from 'react';
import { 
  Save, PackagePlus, Download, X, History as HistoryIcon, Layers, 
  ArrowLeft, Filter, CheckCircle2, AlertCircle, Database, PackageOpen, AlertTriangle
} from 'lucide-react';
import { api, getApiBaseUrl } from '../utils/api';

const GRADIENTS = [
  'linear-gradient(135deg,#3B82F6,#8B5CF6)',
  'linear-gradient(135deg,#10B981,#3B82F6)',
  'linear-gradient(135deg,#F59E0B,#EF4444)',
  'linear-gradient(135deg,#8B5CF6,#EC4899)',
];
const getGradient = (name = '') => GRADIENTS[name.charCodeAt(0) % GRADIENTS.length];

export default function Stock({ dbConnected, products, companies, transactions, onAddTransaction }) {
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  
  // View mode: 'current' or 'history'
  const [viewMode, setViewMode] = useState('current');
  
  // Add New Stock Modal states (RESTOCK)
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [addQuantity, setAddQuantity] = useState('');
  const [addRecordedBy, setAddRecordedBy] = useState('');
  const [addNotes, setAddNotes] = useState('');
  const [addSaving, setAddSaving] = useState(false);
  const [bulkQty, setBulkQty] = useState({});

  const closeAddStockModal = () => {
    setShowAddStockModal(false);
    setErrorMsg('');
    setSuccessMsg('');
    setAddQuantity('');
    setAddNotes('');
    setAddRecordedBy('');
    setSelectedCompanyId('');
    setSelectedProductId('');
    setBulkQty({});
  };

  // Current Stock Filter states
  const [currentStockFilterCompany, setCurrentStockFilterCompany] = useState('');

  // History Filter states
  const [historyFilterDate, setHistoryFilterDate] = useState('');
  const [historyFilterCompany, setHistoryFilterCompany] = useState('');

  // Filter current stock products
  const filteredCurrentProducts = products.filter(p => {
    if (currentStockFilterCompany) {
      return p.company_id === parseInt(currentStockFilterCompany);
    }
    return true;
  });

  // Filter transactions for Restocks
  const restockHistory = transactions.filter(tx => tx.type === 'RESTOCK');

  // Apply History Filters
  const filteredRestockHistory = restockHistory.filter(tx => {
    let matchesDate = true;
    let matchesCompany = true;

    if (historyFilterDate) {
      const txDate = new Date(tx.timestamp).toISOString().split('T')[0];
      matchesDate = txDate === historyFilterDate;
    }

    if (historyFilterCompany) {
      const selectedCompany = companies.find(c => c.id === parseInt(historyFilterCompany));
      if (selectedCompany) {
        matchesCompany = tx.company_name === selectedCompany.name;
      }
    }

    return matchesDate && matchesCompany;
  });

  // ---------------- Export CSV ----------------
  const exportToCSV = async () => {
    if (!dbConnected) { setErrorMsg('Cannot export in offline mode.'); return; }
    setIsExporting(true); setErrorMsg('');
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await api.getDailyStock(today);
      const records = res.data?.records || [];
      if (records.length === 0) { setErrorMsg('No daily stock data to export.'); setIsExporting(false); return; }

      const reportHeaderRows = [
        ['DEALERSHIP OS - DAILY STOCK REPORT'],
        ['Date Generated:', new Date().toLocaleString().replace(/,/g, '')],
        ['Report Date:', today],
        ['Total Products:', records.length],
        [], // Empty row for spacing
      ];

      const tableHeaders = ['Product Name', 'SKU', 'Opening Stock', 'Stock IN', 'Stock OUT', 'Closing Stock'];
      const data = [...reportHeaderRows, tableHeaders];

      records.forEach(record => {
        data.push([
          record.product_name, 
          record.product_sku, 
          record.opening_stock, 
          record.stock_in, 
          record.stock_out, 
          record.closing_stock
        ]);
      });
      
      import('xlsx-js-style').then(XLSX => {
        const ws = XLSX.utils.aoa_to_sheet(data);
        
        // Styles
        const titleStyle = { font: { bold: true, sz: 18, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "4F46E5" } }, alignment: { horizontal: "center", vertical: "center" } };
        const metaStyle = { font: { bold: true, sz: 12 }, alignment: { horizontal: "center", vertical: "center" } };
        const headerStyle = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "334155" } }, alignment: { horizontal: "center", vertical: "center" }, border: { top: { style: "thin", color: { auto: 1 } }, bottom: { style: "thin", color: { auto: 1 } }, left: { style: "thin", color: { auto: 1 } }, right: { style: "thin", color: { auto: 1 } } } };
        const dataStyle = { alignment: { horizontal: "left", vertical: "center" } };

        for (let R = 0; R < data.length; ++R) {
          for (let C = 0; C < data[R].length; ++C) {
            const cellRef = XLSX.utils.encode_cell({ c: C, r: R });
            if (!ws[cellRef]) continue;
            if (R === 0) ws[cellRef].s = titleStyle;
            else if (R >= 1 && R <= 3) ws[cellRef].s = metaStyle;
            else if (R === 5) ws[cellRef].s = headerStyle;
            else if (R > 5) ws[cellRef].s = dataStyle;
          }
        }

        ws['!merges'] = [
          { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
          { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
          { s: { r: 2, c: 0 }, e: { r: 2, c: 5 } },
          { s: { r: 3, c: 0 }, e: { r: 3, c: 5 } }
        ];

        ws['!cols'] = [{ wch: 35 }, { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
        ws['!rows'] = [{ hpt: 40 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Daily Stock");
        XLSX.writeFile(wb, `daily_stock_report_${today}.xlsx`);
      }).catch(err => alert("Error exporting to Excel: " + err.message));
    } catch (err) {
      setErrorMsg("Error generating export: " + err.message);
    } finally { setIsExporting(false); }
  };

  const exportHistoryCSV = () => {
    if (filteredRestockHistory.length === 0) { setErrorMsg('No stock history to export.'); return; }
    
    const reportHeaderRows = [
      ['DEALERSHIP OS - STOCK HISTORY REPORT'],
      ['Date Generated:', new Date().toLocaleString().replace(/,/g, '')],
      ['Total Transactions:', filteredRestockHistory.length],
      [], // Empty row for spacing
    ];

    const tableHeaders = ['Date', 'Product Name', 'SKU', 'Company', 'Added Quantity', 'Recorded By'];
    const data = [...reportHeaderRows, tableHeaders];

    filteredRestockHistory.forEach(tx => {
      const dateStr = new Date(tx.timestamp).toLocaleString().replace(/,/g, '');
      data.push([
        dateStr, 
        tx.product_name, 
        tx.product_sku, 
        tx.company_name || 'N/A', 
        tx.quantity, 
        tx.recorded_by
      ]);
    });
    
    import('xlsx-js-style').then(XLSX => {
      const ws = XLSX.utils.aoa_to_sheet(data);

      const titleStyle = { font: { bold: true, sz: 18, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "4F46E5" } }, alignment: { horizontal: "center", vertical: "center" } };
      const metaStyle = { font: { bold: true, sz: 12 }, alignment: { horizontal: "center", vertical: "center" } };
      const headerStyle = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "334155" } }, alignment: { horizontal: "center", vertical: "center" }, border: { top: { style: "thin", color: { auto: 1 } }, bottom: { style: "thin", color: { auto: 1 } }, left: { style: "thin", color: { auto: 1 } }, right: { style: "thin", color: { auto: 1 } } } };
      const dataStyle = { alignment: { horizontal: "left", vertical: "center" } };

      for (let R = 0; R < data.length; ++R) {
        for (let C = 0; C < data[R].length; ++C) {
          const cellRef = XLSX.utils.encode_cell({ c: C, r: R });
          if (!ws[cellRef]) continue;
          if (R === 0) ws[cellRef].s = titleStyle;
          else if (R >= 1 && R <= 2) ws[cellRef].s = metaStyle;
          else if (R === 4) ws[cellRef].s = headerStyle;
          else if (R > 4) ws[cellRef].s = dataStyle;
        }
      }

      ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
        { s: { r: 2, c: 0 }, e: { r: 2, c: 5 } }
      ];

      ws['!cols'] = [{ wch: 20 }, { wch: 35 }, { wch: 20 }, { wch: 25 }, { wch: 15 }, { wch: 20 }];
      ws['!rows'] = [{ hpt: 40 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Stock History");
      XLSX.writeFile(wb, `stock_history_report.xlsx`);
    }).catch(err => alert("Error exporting to Excel: " + err.message));
  };

  const downloadCSV = (csvString, filename) => {
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', ''); a.setAttribute('href', url); a.setAttribute('download', filename);
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  // ---------------- Add New Stock (RESTOCK) ----------------
  const openAddStockModal = () => {
    setShowAddStockModal(true);
    let defaultUser = '';
    try {
      const userStr = localStorage.getItem('adiba_auth_user');
      if (userStr) {
        const userObj = JSON.parse(userStr);
        defaultUser = userObj.name || userObj.username || '';
      }
    } catch(e) {}
    setSelectedCompanyId(''); setSelectedProductId(''); setAddQuantity(''); setAddRecordedBy(defaultUser); setAddNotes('');
    setErrorMsg(''); setSuccessMsg('');
    setBulkQty({});
  };

  const filteredProducts = products.filter(p => p.company_id === parseInt(selectedCompanyId));
  const selectedProductObj = products.find(p => p.id === parseInt(selectedProductId));

  const handleAddNewStock = async (e) => {
    e.preventDefault();
    setErrorMsg(''); setSuccessMsg('');
    if (!selectedProductId || !addQuantity || !addRecordedBy) { setErrorMsg('Please fill in all required fields.'); return; }
    const qty = parseInt(addQuantity);
    if (qty <= 0) { setErrorMsg('Quantity must be greater than 0.'); return; }

    setAddSaving(true);
    try {
      await onAddTransaction({
        product_id: parseInt(selectedProductId),
        type: 'RESTOCK',
        quantity: qty,
        recorded_by: addRecordedBy,
        notes: addNotes.trim() || null
      });

      setSuccessMsg(`Stock added successfully!`);
      setTimeout(() => {
        setSuccessMsg('');
        setShowAddStockModal(false);
      }, 1200);
    } catch (err) {
      setErrorMsg(err.message || 'Error processing transaction.');
    } finally {
      setAddSaving(false);
    }
  };

  const handleBulkRestock = async () => {
    setErrorMsg(''); setSuccessMsg('');
    if (!selectedCompanyId) { setErrorMsg('Please select a company.'); return; }
    if (!addRecordedBy.trim()) { setErrorMsg('Please enter who is recording this.'); return; }
    const entries = Object.entries(bulkQty).filter(([, v]) => parseInt(v) > 0);
    if (entries.length === 0) { setErrorMsg('Please enter a quantity for at least one product.'); return; }

    setAddSaving(true);
    try {
      for (const [productId, qty] of entries) {
        await onAddTransaction({
          product_id: parseInt(productId),
          type: 'RESTOCK',
          quantity: parseInt(qty),
          recorded_by: addRecordedBy.trim(),
          notes: addNotes.trim() || null,
        });
      }
      setSuccessMsg(`${entries.length} product(s) restocked successfully!`);
      setTimeout(() => {
        setSuccessMsg('');
        setShowAddStockModal(false);
        setBulkQty({});
      }, 1400);
    } catch (err) {
      setErrorMsg(err.message || 'Error processing restock.');
    } finally {
      setAddSaving(false);
    }
  };

  const totalStock = products.reduce((sum, p) => sum + (p.stock_level || 0), 0);
  const lowStockCount = products.filter(p => p.stock_level <= p.min_stock).length;

  return (
    <div style={{ animation: 'modalFadeIn 0.4s ease-out' }}>
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#8B5CF6,#EC4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(139,92,246,0.3)' }}>
              <Database size={22} color="#fff" />
            </div>
            <h1 style={{ margin: 0, fontSize: '1.6rem' }}>Inventory Stock</h1>
          </div>
          <p style={{ margin: 0, color: '#64748b' }}>Manage product stock levels and view restock history.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {viewMode === 'current' ? (
            <button 
              onClick={() => setViewMode('history')}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem', height: 42, padding: '0 1rem', borderRadius: 10,
                background: 'rgba(59,130,246,0.1)', color: '#3B82F6', border: '1px solid rgba(59,130,246,0.2)',
                fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.15)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
            ><HistoryIcon size={16} /> Stock History</button>
          ) : (
            <button 
              onClick={() => setViewMode('current')}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem', height: 42, padding: '0 1rem', borderRadius: 10,
                background: 'rgba(139,92,246,0.1)', color: '#8B5CF6', border: '1px solid rgba(139,92,246,0.2)',
                fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,0.15)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(139,92,246,0.1)'}
            ><ArrowLeft size={16} /> Current Stock</button>
          )}

          {viewMode === 'current' && (
            <button 
              onClick={exportToCSV} disabled={isExporting}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem', height: 42, padding: '0 1rem', borderRadius: 10,
                background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.2)',
                fontWeight: 600, cursor: isExporting ? 'not-allowed' : 'pointer', transition: 'all 0.2s'
              }}
            ><Download size={16} /> {isExporting ? 'Exporting...' : 'Daily Report'}</button>
          )}

          <button 
            onClick={openAddStockModal}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem', height: 42, padding: '0 1rem', borderRadius: 10,
              background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)', color: '#fff', border: 'none',
              fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 16px rgba(59,130,246,0.3)'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          ><PackagePlus size={16} /> Add Stock</button>
        </div>
      </div>

      {/* ── Stats Strip (Current View Only) ── */}
      {viewMode === 'current' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem', marginBottom: '1.5rem', animation: 'modalFadeIn 0.3s ease-out' }}>
          {[
            { label: 'Total Units in Stock', value: totalStock.toLocaleString(), color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' },
            { label: 'Low Stock Alerts', value: lowStockCount, color: lowStockCount > 0 ? '#F43F5E' : '#10B981', bg: lowStockCount > 0 ? 'rgba(244,63,94,0.1)' : 'rgba(16,185,129,0.1)' },
            { label: 'Total Products', value: products.length, color: '#3B82F6', bg: 'rgba(59,130,246,0.1)' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} style={{
              background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14,
              padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.3rem',
            }}>
              <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
              <span style={{ fontSize: '1.75rem', fontWeight: 700, color }}>{value}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Messages ── */}
      {errorMsg && !showAddStockModal && (
        <div style={{ marginBottom: '1.5rem', padding: '1rem', borderRadius: 10, display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#F43F5E', background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)' }}>
          <AlertCircle size={18} /> <span style={{ fontWeight: 500 }}>{errorMsg}</span>
        </div>
      )}

      {/* ── Main Container ── */}
      <div style={{
        background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255,255,255,0.07)', borderRadius: 18,
        overflow: 'hidden', padding: '1.5rem', minHeight: 400
      }}>
        {viewMode === 'current' ? (
          /* CURRENT STOCK VIEW */
          <div className="fade-in">
            {/* Current Stock Toolbar */}
            <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.4rem', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ padding: '0 0.5rem' }}><Filter size={16} color="#64748b" /></div>
                
                <select 
                  value={currentStockFilterCompany} onChange={e => setCurrentStockFilterCompany(e.target.value)}
                  style={{ height: 34, padding: '0 0.75rem', borderRadius: 6, background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.85rem', outline: 'none' }}
                >
                  <option value="" style={{ background: '#0f172a' }}>All Companies</option>
                  {companies.map(c => <option key={c.id} value={c.id} style={{ background: '#0f172a' }}>{c.name}</option>)}
                </select>

                {currentStockFilterCompany && (
                  <button onClick={() => setCurrentStockFilterCompany('')} 
                    style={{ background: 'none', border: 'none', color: '#F43F5E', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, padding: '0 0.75rem' }}
                  >Clear</button>
                )}
              </div>
            </div>

            {filteredCurrentProducts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '5rem 2rem', color: '#475569' }}>
                <Layers size={52} style={{ opacity: 0.25, marginBottom: '1rem' }} />
                <div style={{ fontWeight: 600, color: '#fff', fontSize: '1rem' }}>No products found</div>
                <div style={{ fontSize: '0.875rem' }}>Products will appear here once they are cataloged.</div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 600 }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Product</th>
                      <th style={thStyle}>SKU</th>
                      <th style={thStyle}>Company</th>
                      <th style={{ ...thStyle, textAlign: 'center' }}>Total Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCurrentProducts.map(product => {
                      const isLow = product.stock_level <= product.min_stock;
                      return (
                        <tr key={product.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.2s' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <td style={tdStyle}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                              <div style={{
                                width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                                background: product.image ? 'transparent' : 'rgba(255,255,255,0.05)',
                                border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                              }}>
                                {product.image ? (
                                  <img src={`${getApiBaseUrl().replace(/\/$/, '')}/${product.image}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  <PackageOpen size={18} color="#64748b" />
                                )}
                              </div>
                              <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{product.name}</span>
                            </div>
                          </td>
                          <td style={{ ...tdStyle, color: '#94a3b8', fontSize: '0.85rem' }}>
                            <span style={{ background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.5rem', borderRadius: 6 }}>{product.sku}</span>
                          </td>
                          <td style={{ ...tdStyle, color: '#cbd5e1' }}>{product.company_name}</td>
                          <td style={{ ...tdStyle, textAlign: 'center' }}>
                            <span style={{
                              display: 'inline-flex', minWidth: 60, padding: '0.35rem 0.75rem', borderRadius: 8,
                              fontSize: '0.95rem', fontWeight: 700,
                              background: isLow ? 'rgba(244,63,94,0.12)' : 'rgba(16,185,129,0.1)',
                              color: isLow ? '#F43F5E' : '#10B981',
                              border: `1px solid ${isLow ? 'rgba(244,63,94,0.2)' : 'rgba(16,185,129,0.2)'}`,
                            }}>
                              {product.stock_level}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* STOCK HISTORY VIEW */
          <div className="fade-in">
            {/* Toolbar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.4rem', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ padding: '0 0.5rem' }}><Filter size={16} color="#64748b" /></div>
                
                <input 
                  type="date" 
                  value={historyFilterDate} onChange={e => setHistoryFilterDate(e.target.value)}
                  style={{ height: 34, padding: '0 0.75rem', borderRadius: 6, background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.85rem', outline: 'none' }}
                />
                
                <select 
                  value={historyFilterCompany} onChange={e => setHistoryFilterCompany(e.target.value)}
                  style={{ height: 34, padding: '0 0.75rem', borderRadius: 6, background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.85rem', outline: 'none' }}
                >
                  <option value="" style={{ background: '#0f172a' }}>All Companies</option>
                  {companies.map(c => <option key={c.id} value={c.id} style={{ background: '#0f172a' }}>{c.name}</option>)}
                </select>

                {(historyFilterDate || historyFilterCompany) && (
                  <button onClick={() => { setHistoryFilterDate(''); setHistoryFilterCompany(''); }} 
                    style={{ background: 'none', border: 'none', color: '#F43F5E', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, padding: '0 0.75rem' }}
                  >Clear</button>
                )}
              </div>

              <button 
                onClick={exportHistoryCSV} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: 38, padding: '0 1rem', borderRadius: 8, background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.2)', fontWeight: 600, cursor: 'pointer' }}
              ><Download size={14} /> Export History</button>
            </div>

            {filteredRestockHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '5rem 2rem', color: '#475569' }}>
                <HistoryIcon size={52} style={{ opacity: 0.25, marginBottom: '1rem' }} />
                <div style={{ fontWeight: 600, color: '#fff', fontSize: '1rem' }}>No restock history</div>
                <div style={{ fontSize: '0.875rem' }}>No restock records match your filters.</div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Date & Time</th>
                      <th style={thStyle}>Product</th>
                      <th style={thStyle}>Company</th>
                      <th style={{ ...thStyle, textAlign: 'center' }}>Added Qty</th>
                      <th style={thStyle}>Recorded By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRestockHistory.map(tx => (
                      <tr key={tx.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ ...tdStyle, color: '#94a3b8', fontSize: '0.85rem' }}>{new Date(tx.timestamp).toLocaleString()}</td>
                        <td style={tdStyle}>
                          <div style={{ fontWeight: 600, color: '#fff' }}>{tx.product_name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{tx.product_sku}</div>
                        </td>
                        <td style={{ ...tdStyle, color: '#cbd5e1' }}>{tx.company_name}</td>
                        <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 700, color: '#10B981', fontSize: '1rem' }}>+{tx.quantity}</td>
                        <td style={{ ...tdStyle, color: '#94a3b8' }}>{tx.recorded_by}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Add Stock Panel (full overlay) ── */}
      {showAddStockModal && (
        <div onClick={closeAddStockModal} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(2,6,18,0.88)', backdropFilter: 'blur(14px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '2rem 1rem', overflowY: 'auto', animation: 'modalFadeIn 0.25s ease-out' }}>
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 820, background: 'linear-gradient(180deg, hsl(222 47% 10%) 0%, hsl(222 47% 7%) 100%)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 24, overflow: 'hidden', boxShadow: '0 30px 80px rgba(0,0,0,0.7)', animation: 'modalSlideUp 0.35s cubic-bezier(0.16,1,0.3,1)' }}>

            {/* Header */}
            <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg, rgba(59,130,246,0.06), rgba(139,92,246,0.06))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(59,130,246,0.3)' }}>
                  <PackagePlus size={20} color="#fff" />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#f8fafc' }}>Restock Inventory</h2>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.1rem' }}>Select a company, then enter quantities for each product</div>
                </div>
              </div>
              <button type="button" onClick={closeAddStockModal}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#94a3b8', cursor: 'pointer', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.15)'; e.currentTarget.style.color = '#F43F5E'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#94a3b8'; }}
              ><X size={18} /></button>
            </div>

            <div style={{ padding: '1.75rem 2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

              {/* Messages */}
              {errorMsg && <div style={{ padding: '0.85rem 1.1rem', borderRadius: 10, background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)', color: '#F43F5E', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertTriangle size={16}/> {errorMsg}</div>}
              {successMsg && <div style={{ padding: '0.85rem 1.1rem', borderRadius: 10, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', color: '#10B981', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CheckCircle2 size={16}/> {successMsg}</div>}

              {/* Step 1 — Company + Recorded By */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.04em' }}>SELECT COMPANY <span style={{ color: '#F43F5E' }}>*</span></label>
                  <select value={selectedCompanyId} onChange={e => { setSelectedCompanyId(e.target.value); setBulkQty({}); }}
                    style={{ height: 44, padding: '0 1rem', borderRadius: 10, background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', fontSize: '0.9rem', outline: 'none' }}>
                    <option value="" style={{ background: '#0f172a' }}>-- Choose Company --</option>
                    {companies.map(c => <option key={c.id} value={c.id} style={{ background: '#0f172a' }}>{c.name}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.04em' }}>RECORDED BY <span style={{ color: '#F43F5E' }}>*</span></label>
                  <input type="text" value={addRecordedBy} onChange={e => setAddRecordedBy(e.target.value)} placeholder="Staff name..."
                    style={{ height: 44, padding: '0 1rem', borderRadius: 10, background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', fontSize: '0.9rem', outline: 'none' }}
                    onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.5)'}
                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                  />
                </div>
              </div>

              {/* Notes */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.04em' }}>NOTES <span style={{ color: '#475569', fontWeight: 400 }}>(Optional)</span></label>
                <input type="text" value={addNotes} onChange={e => setAddNotes(e.target.value)} placeholder="Supplier invoice, PO number..."
                  style={{ height: 44, padding: '0 1rem', borderRadius: 10, background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', fontSize: '0.9rem', outline: 'none' }}
                  onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.5)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>

              {/* Step 2 — Product List */}
              {selectedCompanyId ? (
                filteredProducts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 2rem', color: '#475569', background: 'rgba(255,255,255,0.02)', borderRadius: 14, border: '1px dashed rgba(255,255,255,0.08)' }}>
                    <PackageOpen size={40} style={{ opacity: 0.3, display: 'block', margin: '0 auto 0.75rem' }} />
                    <div style={{ color: '#fff', fontWeight: 600 }}>No products for this company</div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {/* Column headers */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 130px 110px', gap: '0.75rem', padding: '0 1rem', marginBottom: '0.25rem' }}>
                      <div style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Product</div>
                      <div style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center' }}>Current</div>
                      <div style={{ fontSize: '0.72rem', color: '#3B82F6', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center' }}>Adding Stock</div>
                      <div style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center' }}>Total After</div>
                    </div>

                    {/* Product rows */}
                    {filteredProducts.map(product => {
                      const addQty = parseInt(bulkQty[product.id] || '') || 0;
                      const totalAfter = product.stock_level + addQty;
                      const isLow = product.stock_level <= product.min_stock;
                      const hasInput = addQty > 0;
                      return (
                        <div key={product.id} style={{
                          display: 'grid', gridTemplateColumns: '1fr 110px 130px 110px',
                          gap: '0.75rem', alignItems: 'center',
                          padding: '0.85rem 1rem', borderRadius: 12,
                          background: hasInput ? 'rgba(59,130,246,0.06)' : 'rgba(255,255,255,0.02)',
                          border: `1px solid ${hasInput ? 'rgba(59,130,246,0.2)' : 'rgba(255,255,255,0.05)'}`,
                          transition: 'all 0.2s',
                        }}>
                          {/* Product info */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                            <div style={{ width: 34, height: 34, borderRadius: 8, flexShrink: 0, background: isLow ? 'rgba(244,63,94,0.12)' : 'rgba(59,130,246,0.1)', border: `1px solid ${isLow ? 'rgba(244,63,94,0.2)' : 'rgba(59,130,246,0.15)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                              {product.image
                                ? <img src={`${getApiBaseUrl().replace(/\/$/, '')}/${product.image}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                : (isLow ? <AlertTriangle size={15} color="#F43F5E" /> : <PackageOpen size={15} color="#3B82F6" />)
                              }
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, color: '#f1f5f9', fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.name}</div>
                              <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '0.1rem' }}>{product.sku}</div>
                            </div>
                          </div>

                          {/* Current stock */}
                          <div style={{ textAlign: 'center' }}>
                            <span style={{ display: 'inline-block', minWidth: 48, padding: '0.3rem 0.6rem', borderRadius: 7, fontWeight: 700, fontSize: '0.9rem', background: isLow ? 'rgba(244,63,94,0.1)' : 'rgba(16,185,129,0.08)', color: isLow ? '#F43F5E' : '#10B981', border: `1px solid ${isLow ? 'rgba(244,63,94,0.18)' : 'rgba(16,185,129,0.18)'}` }}>
                              {product.stock_level}
                            </span>
                          </div>

                          {/* Adding qty input */}
                          <div style={{ textAlign: 'center' }}>
                            <input
                              type="number" min="0" placeholder="0"
                              value={bulkQty[product.id] || ''}
                              onChange={e => setBulkQty(prev => ({ ...prev, [product.id]: e.target.value }))}
                              style={{ width: '100%', height: 38, textAlign: 'center', borderRadius: 9, background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.25)', color: '#93C5FD', fontWeight: 700, fontSize: '0.95rem', outline: 'none', transition: 'all 0.2s' }}
                              onFocus={e => { e.target.style.borderColor = 'rgba(59,130,246,0.6)'; e.target.style.background = 'rgba(59,130,246,0.12)'; }}
                              onBlur={e => { e.target.style.borderColor = 'rgba(59,130,246,0.25)'; e.target.style.background = 'rgba(59,130,246,0.06)'; }}
                            />
                          </div>

                          {/* Total after */}
                          <div style={{ textAlign: 'center' }}>
                            <span style={{ display: 'inline-block', minWidth: 48, padding: '0.3rem 0.6rem', borderRadius: 7, fontWeight: 700, fontSize: '0.9rem', background: hasInput ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)', color: hasInput ? '#10B981' : '#475569', border: `1px solid ${hasInput ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.06)'}`, transition: 'all 0.2s' }}>
                              {hasInput ? totalAfter : product.stock_level}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {/* Summary if anything entered */}
                    {Object.values(bulkQty).some(v => parseInt(v) > 0) && (
                      <div style={{ marginTop: '0.5rem', padding: '0.75rem 1rem', borderRadius: 10, background: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#93C5FD' }}>
                        <CheckCircle2 size={15} />
                        <span><strong>{Object.values(bulkQty).filter(v => parseInt(v) > 0).length}</strong> product(s) will be restocked with a total of <strong>{Object.values(bulkQty).reduce((s, v) => s + (parseInt(v) || 0), 0)}</strong> units added.</span>
                      </div>
                    )}
                  </div>
                )
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem 2rem', color: '#475569', background: 'rgba(255,255,255,0.02)', borderRadius: 14, border: '1px dashed rgba(255,255,255,0.08)' }}>
                  <Database size={40} style={{ opacity: 0.2, display: 'block', margin: '0 auto 0.75rem' }} />
                  <div style={{ color: '#64748b', fontSize: '0.9rem' }}>Select a company above to see its products</div>
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: '1rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <button type="button" onClick={closeAddStockModal}
                  style={{ flex: 1, height: 48, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#cbd5e1', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#fff'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#cbd5e1'; }}
                >Cancel</button>
                <button type="button" onClick={handleBulkRestock}
                  disabled={addSaving || !!successMsg || !selectedCompanyId || !addRecordedBy || !Object.values(bulkQty).some(v => parseInt(v) > 0)}
                  style={{
                    flex: 2, height: 48, borderRadius: 12,
                    background: successMsg ? 'linear-gradient(135deg,#10B981,#059669)' : 'linear-gradient(135deg,#3B82F6,#8B5CF6)',
                    border: 'none', color: '#fff', fontWeight: 700,
                    cursor: (addSaving || successMsg || !selectedCompanyId || !addRecordedBy || !Object.values(bulkQty).some(v => parseInt(v) > 0)) ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem',
                    opacity: (addSaving || !selectedCompanyId || !addRecordedBy || !Object.values(bulkQty).some(v => parseInt(v) > 0)) && !successMsg ? 0.5 : 1,
                    boxShadow: '0 8px 24px rgba(59,130,246,0.3)', fontSize: '1rem', transition: 'all 0.2s'
                  }}
                  onMouseEnter={e => { if (!addSaving && !successMsg) e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  {successMsg ? <><CheckCircle2 size={18} /> Stock Added Successfully!</> : addSaving ? 'Processing...' : <><Save size={18} /> Confirm Restock</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

const thStyle = {
  padding: '1rem',
  textAlign: 'left',
  background: 'rgba(15,23,42,0.6)',
  borderBottom: '1px solid rgba(255,255,255,0.06)',
  color: '#64748b',
  fontSize: '0.75rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const tdStyle = {
  padding: '1rem',
  verticalAlign: 'middle',
};

