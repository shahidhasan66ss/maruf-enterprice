import React, { useState, useMemo } from 'react';
import { Search, Building2, PackageCheck, Printer, Eye, EyeOff, TrendingUp, Banknote, Calendar, Download, ShoppingCart } from 'lucide-react';
import { getApiBaseUrl, api } from '../utils/api';

export default function DailySales({ products, transactions, dbConnected }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('ALL');
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [priceData, setPriceData] = useState({});
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailyExpenseTotal, setDailyExpenseTotal] = useState(0);
  const [dailyExpenses, setDailyExpenses] = useState([]);

  // Fetch expenses for the selected date
  React.useEffect(() => {
    if (!dbConnected) return;
    api.getExpenses(reportDate)
      .then(res => {
        setDailyExpenseTotal(res.data?.total || 0);
        setDailyExpenses(res.data?.expenses || []);
      })
      .catch(err => console.error("Failed to load expenses for report:", err));
  }, [reportDate, dbConnected]);

  const companies = useMemo(() => {
    const map = new Map();
    products.forEach(p => {
      if (p.company_id && !map.has(p.company_id)) {
        map.set(p.company_id, { id: p.company_id, name: p.company_name });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  const dayTotals = useMemo(() => {
    const totals = {};
    if (!transactions || !reportDate) return totals;

    transactions.forEach(t => {
      let isTargetDate = false;
      const dateMatch = t.notes && t.notes.match(/for (\d{4}-\d{2}-\d{2})/);
      
      if (dateMatch) {
        if (dateMatch[1] === reportDate) isTargetDate = true;
      } else if (t.timestamp && t.timestamp.startsWith(reportDate)) {
        isTargetDate = true;
      }

      if (isTargetDate) {
        const qty = parseInt(t.quantity, 10) || 0;
        if (t.type === 'SALE') {
          totals[t.product_id] = (totals[t.product_id] || 0) + qty;
        } else if (t.type === 'RESTOCK' && t.notes && t.notes.toLowerCase().includes('correction')) {
          totals[t.product_id] = (totals[t.product_id] || 0) - qty;
        }
      }
    });
    return totals;
  }, [transactions, reportDate]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const dbTotal = dayTotals[p.id] || 0;
      const hasSale = dbTotal > 0;

      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            p.sku.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCompany = selectedCompany === 'ALL' || p.company_id.toString() === selectedCompany.toString();
      
      const shouldShow = showAllProducts || hasSale || searchTerm !== '';

      return matchesSearch && matchesCompany && shouldShow;
    });
  }, [products, searchTerm, selectedCompany, showAllProducts, dayTotals]);

  const { totalItemsSold, totalRevenue } = useMemo(() => {
    let items = 0;
    let rev = 0;
    filteredProducts.forEach(p => {
      const dbTotal = dayTotals[p.id] || 0;
      if (dbTotal > 0) {
        items += dbTotal;
        const defaultPrice = parseFloat(p.unit_price);
        const localPriceStr = priceData[p.id];
        const displayPrice = localPriceStr !== undefined && localPriceStr !== '' ? parseFloat(localPriceStr) : defaultPrice;
        rev += (dbTotal * displayPrice);
      }
    });
    return { totalItemsSold: items, totalRevenue: rev };
  }, [filteredProducts, dayTotals, priceData]);

  const handlePriceChange = (productId, value) => {
    setPriceData(prev => ({ ...prev, [productId]: value }));
  };

  const handlePriceBlur = async (productId) => {
    if (!dbConnected) return;
    const localPriceStr = priceData[productId];
    if (localPriceStr === undefined || localPriceStr === '') return;

    const newPrice = parseFloat(localPriceStr);
    if (isNaN(newPrice)) return;

    try {
      await api.updateTransactionPrice({
        product_id: productId,
        date: reportDate,
        unit_price: newPrice
      });
      // We don't need to refresh the whole app data since DailySales dynamically calculates from priceData anyway,
      // but this permanently saves it so the Dashboard stays accurate!
    } catch (err) {
      console.error("Failed to save overridden price:", err);
    }
  };

  const handleExportCSV = () => {
    if (filteredProducts.length === 0) {
      alert('No data to export.');
      return;
    }
    const reportHeaderRows = [
      ['Date Generated:', new Date().toLocaleString().replace(/,/g, '')],
      ['Report Date:', reportDate],
      ['Total Items Sold:', totalItemsSold],
      ['Total Revenue (BDT):', totalRevenue.toFixed(2)],
      ['Total Expenses (BDT):', dailyExpenseTotal.toFixed(2)],
      ['Net Profit (BDT):', (totalRevenue - dailyExpenseTotal).toFixed(2)],
      [], // Empty row for spacing
    ];

    const tableHeaders = ['Product Name', 'SKU', 'Company', 'Current Stock', 'Sale Price (BDT)', 'Qty Sold', 'Total Revenue (BDT)'];
    
    const data = [...reportHeaderRows, tableHeaders];

    filteredProducts.forEach(p => {
      const qty = dayTotals[p.id] || 0;
      const defaultPrice = parseFloat(p.unit_price);
      const localPriceStr = priceData[p.id];
      const displayPrice = localPriceStr !== undefined && localPriceStr !== '' ? parseFloat(localPriceStr) : defaultPrice;
      const totalValue = (qty * displayPrice);

      data.push([
        p.name, 
        p.sku, 
        p.company_name || 'N/A', 
        p.stock_level, 
        displayPrice, 
        qty, 
        totalValue
      ]);
    });

    import('xlsx-js-style').then(XLSX => {
      const ws = XLSX.utils.aoa_to_sheet(data);

      // Define styles
      const titleStyle = {
        font: { bold: true, sz: 18, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "4F46E5" } }, // Indigo background
        alignment: { horizontal: "center", vertical: "center" }
      };

      const metaStyle = {
        font: { bold: true, sz: 12 },
        alignment: { horizontal: "center", vertical: "center" }
      };

      const headerStyle = {
        font: { bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "334155" } }, // Slate dark background
        alignment: { horizontal: "center", vertical: "center" },
        border: {
          top: { style: "thin", color: { auto: 1 } },
          bottom: { style: "thin", color: { auto: 1 } },
          left: { style: "thin", color: { auto: 1 } },
          right: { style: "thin", color: { auto: 1 } }
        }
      };

      const dataStyle = {
        alignment: { horizontal: "left", vertical: "center" }
      };

      // Apply styles to cells
      for (let R = 0; R < data.length; ++R) {
        for (let C = 0; C < data[R].length; ++C) {
          const cellAddress = { c: C, r: R };
          const cellRef = XLSX.utils.encode_cell(cellAddress);
          if (!ws[cellRef]) continue;

          if (R === 0) {
            ws[cellRef].s = titleStyle;
          } else if (R >= 1 && R <= 4) {
            ws[cellRef].s = metaStyle;
          } else if (R === 6) { // Table Headers
            ws[cellRef].s = headerStyle;
          } else if (R > 6) { // Data rows
            ws[cellRef].s = dataStyle;
          }
        }
      }

      // Merge header rows across all columns (columns A to G => 0 to 6)
      ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }, // Title
        { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } }, // Meta 1
        { s: { r: 2, c: 0 }, e: { r: 2, c: 6 } }, // Meta 2
        { s: { r: 3, c: 0 }, e: { r: 3, c: 6 } }, // Meta 3
        { s: { r: 4, c: 0 }, e: { r: 4, c: 6 } }, // Meta 4
      ];

      ws['!cols'] = [
        { wch: 35 }, // Product Name
        { wch: 20 }, // SKU
        { wch: 25 }, // Company
        { wch: 15 }, // Current Stock
        { wch: 18 }, // Sale Price
        { wch: 12 }, // Qty Sold
        { wch: 22 }  // Total Revenue
      ];
      
      // Also make the top title row taller
      ws['!rows'] = [{ hpt: 40 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Daily Sales");
      XLSX.writeFile(wb, `sales_report_${reportDate}.xlsx`);
    }).catch(err => {
      alert("Error exporting to Excel: " + err.message);
    });
  };

  const isToday = reportDate === new Date().toISOString().split('T')[0];

  return (
    <div style={{ animation: 'modalFadeIn 0.4s ease-out' }}>
      {/* ── Print Header (Hidden on Screen) ── */}
      <div className="print-header">
        <h1 style={{ margin: 0, fontSize: '24pt', color: '#000', fontWeight: 'bold' }}>Adiba Enterprise</h1>
        <div style={{ height: '1rem' }}></div>
        <h2 style={{ margin: '0', fontSize: '16pt', color: '#333' }}>Daily Sales Report</h2>
        <div style={{ marginTop: '0.5rem', fontSize: '12pt', color: '#555' }}>
          <strong>Date:</strong> {reportDate} &nbsp;|&nbsp; 
          <strong>Total Items Sold:</strong> {totalItemsSold} &nbsp;|&nbsp; 
          <strong>Total Revenue:</strong> ৳{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </div>
      </div>

      
      {/* ── Header ── */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#10B981,#3B82F6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(16,185,129,0.3)' }}>
              <ShoppingCart size={22} color="#fff" />
            </div>
            <h1 style={{ margin: 0, fontSize: '1.6rem' }}>Daily Sales Report</h1>
          </div>
          <p style={{ margin: 0, color: '#64748b' }}>View and export completed sales entries. Filter by any historical date.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button 
            onClick={() => window.print()}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem', height: 42, padding: '0 1rem', borderRadius: 10,
              background: 'rgba(59,130,246,0.1)', color: '#3B82F6', border: '1px solid rgba(59,130,246,0.2)',
              fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.15)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
          ><Printer size={16} /> Print PDF</button>

          <button 
            onClick={handleExportCSV}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem', height: 42, padding: '0 1rem', borderRadius: 10,
              background: 'linear-gradient(135deg,#10B981,#059669)', color: '#fff', border: 'none',
              fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 16px rgba(16,185,129,0.3)'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          ><Download size={16} /> Export CSV</button>
        </div>
      </div>

      {/* ── Stats Strip ── */}
      <div className="no-print" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem', marginBottom: '1.5rem', animation: 'modalFadeIn 0.3s ease-out' }}>
        <div style={{ background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Items Sold ({isToday ? 'Today' : reportDate})</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 700, color: '#10B981' }}>{totalItemsSold}</span>
            <TrendingUp size={24} color="#10B981" style={{ opacity: 0.5 }} />
          </div>
        </div>
        
        <div style={{ background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Revenue ({isToday ? 'Today' : reportDate})</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 700, color: '#3B82F6' }}>৳{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            <Banknote size={24} color="#3B82F6" style={{ opacity: 0.5 }} />
          </div>
        </div>


      </div>

      {/* ── Filters Container ── */}
      <div className="no-print" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem', background: 'rgba(255,255,255,0.02)', padding: '0.5rem', borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.4rem', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ padding: '0 0.5rem' }}><Calendar size={16} color="#64748b" /></div>
          <input 
            type="date" 
            value={reportDate} 
            onChange={e => {
              setReportDate(e.target.value);
              setShowAllProducts(false);
            }}
            style={{ height: 34, padding: '0 0.75rem', borderRadius: 6, background: 'rgba(255,255,255,0.04)', color: '#fff', border: 'none', fontSize: '0.85rem', outline: 'none' }}
          />
        </div>

        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <input
            type="text" placeholder="Search products..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', height: 42, paddingLeft: '2.5rem', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', outline: 'none' }}
          />
        </div>

        <div style={{ position: 'relative', flex: '1 1 180px' }}>
          <Building2 size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <select
            value={selectedCompany} onChange={(e) => setSelectedCompany(e.target.value)}
            style={{ width: '100%', height: 42, paddingLeft: '2.5rem', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', outline: 'none', appearance: 'none' }}
          >
            <option value="ALL" style={{ background: '#0f172a' }}>All Companies</option>
            {companies.map(c => <option key={c.id} value={c.id} style={{ background: '#0f172a' }}>{c.name}</option>)}
          </select>
        </div>

        <button 
          onClick={() => setShowAllProducts(!showAllProducts)}
          style={{ height: 42, padding: '0 1.25rem', borderRadius: 10, background: showAllProducts ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.04)', color: showAllProducts ? '#3B82F6' : '#94a3b8', border: `1px solid ${showAllProducts ? 'rgba(59,130,246,0.2)' : 'rgba(255,255,255,0.08)'}`, display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
        >
          {showAllProducts ? <EyeOff size={16} /> : <Eye size={16} />}
          {showAllProducts ? 'Hide Unsold' : 'Show Full Catalog'}
        </button>
      </div>

      {/* ── Main Data Table ── */}
      <div className="print-no-padding" style={{ background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 18, overflow: 'hidden', padding: '1.5rem', minHeight: 400 }}>
        <div className="print-no-overflow" style={{ overflowX: 'auto' }}>
          <table className="print-table-fit" style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width: '100%' }}>Product Info</th>
                <th style={{ ...thStyle, width: '1%' }}>Company</th>
                <th style={{ ...thStyle, width: '1%', textAlign: 'center' }}>Stock</th>
                <th style={{ ...thStyle, width: '1%', textAlign: 'center' }}>Price</th>
                <th style={{ ...thStyle, width: '1%', textAlign: 'center' }}>Qty</th>
                <th style={{ ...thStyle, width: '1%', textAlign: 'center' }}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '5rem 2rem', color: '#475569' }}>
                    <PackageCheck size={52} style={{ opacity: 0.25, marginBottom: '1rem' }} />
                    <div style={{ fontWeight: 600, color: '#fff', fontSize: '1rem' }}>No products found</div>
                    <div style={{ fontSize: '0.875rem' }}>No products match the selected filters or have sales on this date.</div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map(product => {
                  const dbTotal = dayTotals[product.id] || 0;
                  const defaultPrice = parseFloat(product.unit_price);
                  const localPriceStr = priceData[product.id];
                  const displayPrice = localPriceStr !== undefined && localPriceStr !== '' ? parseFloat(localPriceStr) : defaultPrice;
                  const totalValue = (dbTotal * displayPrice).toFixed(2);
                  const isStockLow = product.stock_level <= product.min_stock;
                  
                  return (
                    <tr key={product.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                          <div className="no-print" style={{ width: 40, height: 40, borderRadius: 10, flexShrink: 0, background: product.image ? 'transparent' : 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {product.image ? <img src={`${getApiBaseUrl().replace(/\/$/, '')}/${product.image}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <PackageCheck size={18} color="#64748b" />}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: '#f1f5f9' }}>{product.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>{product.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ ...tdStyle, color: '#cbd5e1' }}>{product.company_name || 'N/A'}</td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <span style={{ display: 'inline-flex', padding: '0.25rem 0.6rem', borderRadius: 6, fontSize: '0.85rem', fontWeight: 600, background: isStockLow ? 'rgba(244,63,94,0.1)' : 'rgba(16,185,129,0.1)', color: isStockLow ? '#F43F5E' : '#10B981', border: `1px solid ${isStockLow ? 'rgba(244,63,94,0.2)' : 'rgba(16,185,129,0.2)'}` }}>
                          {product.stock_level}
                        </span>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <input
                          type="number" min="0" step="0.01"
                          value={priceData[product.id] !== undefined ? priceData[product.id] : defaultPrice}
                          onChange={(e) => handlePriceChange(product.id, e.target.value)}
                          onBlur={() => handlePriceBlur(product.id)}
                          placeholder="Price"
                          style={{ width: '85px', padding: '0.4rem', textAlign: 'center', borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', outline: 'none' }}
                        />
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <div style={{ fontSize: '1.15rem', fontWeight: 700, color: dbTotal > 0 ? '#10B981' : '#64748b' }}>
                          {dbTotal > 0 ? dbTotal : '-'}
                        </div>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 700, color: dbTotal > 0 ? '#3B82F6' : '#64748b', fontSize: '1.1rem' }}>
                        {totalValue > 0 ? `৳${totalValue}` : '-'}
                      </td>
                    </tr>
                  );
                })
              )}
              {/* ── Totals and Expenses Row appended directly to tbody to prevent page repeat ── */}
              {filteredProducts.length > 0 && (
                <React.Fragment>
                  <tr className="total-revenue-row">
                    <td colSpan="5" style={{ ...tdStyle, textAlign: 'right', fontWeight: 700, color: '#94a3b8', borderTop: '2px solid rgba(255,255,255,0.1)' }}>Total Sales Revenue:</td>
                    <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 700, color: '#3B82F6', fontSize: '1.1rem', borderTop: '2px solid rgba(255,255,255,0.1)' }}>৳{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                  
                  {/* ── Printed Expenses Bottom Section ── */}
                  {dailyExpenses.length > 0 && (() => {
                    const expTotals = {
                      'SR Commission': 0,
                      'DSR': 0,
                      'Baki / Dues': 0,
                      'Others': 0
                    };
                    dailyExpenses.forEach(exp => {
                      let cat = exp.category;
                      if (cat === 'SC Commission') cat = 'SR Commission'; // Merge old name
                      if (expTotals[cat] !== undefined) {
                        expTotals[cat] += parseFloat(exp.amount) || 0;
                      } else {
                        expTotals['Others'] += parseFloat(exp.amount) || 0;
                      }
                    });

                    return (
                      <tr className="print-row" style={{ borderTop: '2px solid #000' }}>
                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: '#000' }}>
                          Expense Dept
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center', color: '#000' }}>
                          <strong>SR Comm:</strong><br />৳{expTotals['SR Commission'].toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center', color: '#000' }}>
                          <strong>DSR:</strong><br />৳{expTotals['DSR'].toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center', color: '#000' }}>
                          <strong>Baki/Dues:</strong><br />৳{expTotals['Baki / Dues'].toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center', color: '#000' }}>
                          <strong>Others:</strong><br />৳{expTotals['Others'].toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center', color: '#000' }}>
                          <strong>Total:</strong><br />৳{dailyExpenseTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })()}
                </React.Fragment>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const thStyle = {
  padding: '1.25rem 1rem',
  textAlign: 'left',
  background: 'rgba(15,23,42,0.8)',
  borderBottom: '1px solid rgba(255,255,255,0.06)',
  color: '#64748b',
  fontSize: '0.75rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  whiteSpace: 'nowrap'
};

const tdStyle = {
  padding: '1rem',
  verticalAlign: 'middle',
};
