import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { FileText, Download, Filter, Printer } from 'lucide-react';

export default function Reports({ companies, dbConnected }) {
  const [reportData, setReportData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const [filter, setFilter] = useState({
    companyId: 'ALL',
    startDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  const fetchReports = async () => {
    if (!dbConnected) return;
    setLoading(true);
    try {
      const companyQuery = filter.companyId === 'ALL' ? null : filter.companyId;
      const res = await api.getReports(companyQuery, filter.startDate, filter.endDate);
      setReportData(res.data?.report_data || []);
      setSummary(res.data?.summary || null);
    } catch (err) {
      alert("Error fetching reports: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dbConnected) {
      fetchReports();
    }
  }, [dbConnected]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchReports();
  };

  const exportCSV = () => {
    if (reportData.length === 0) {
      alert("No data to export");
      return;
    }

    const reportHeaderRows = [
      ['DEALERSHIP OS - SALES HISTORY REPORT'],
      ['Date Generated:', new Date().toLocaleString().replace(/,/g, '')],
      ['Date Range:', `${filters.startDate || 'All Time'} to ${filters.endDate || 'All Time'}`],
      ['Total Records:', reportData.length],
      [], // Empty row for spacing
    ];

    const tableHeaders = ["Date", "Company", "Product Name", "SKU", "Quantity Sold", "Total Sales (BDT)"];
    const data = [...reportHeaderRows, tableHeaders];

    reportData.forEach(r => {
      data.push([
        r.sale_date,
        r.company_name || 'N/A',
        r.product_name,
        r.product_sku,
        r.total_quantity_sold,
        r.total_sales_amount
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

      ws['!cols'] = [{ wch: 15 }, { wch: 25 }, { wch: 35 }, { wch: 20 }, { wch: 15 }, { wch: 20 }];
      ws['!rows'] = [{ hpt: 40 }];
      
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Sales History");
      XLSX.writeFile(wb, `sales_history_report.xlsx`);
    }).catch(err => alert("Error exporting to Excel: " + err.message));
  };

  const handlePrint = () => {
    window.print();
  };

  if (!dbConnected) {
    return (
      <div className="fade-in card" style={{ textAlign: 'center', padding: '3rem' }}>
        <p style={{ color: '#94a3b8' }}>Reports are not available in offline demo mode. Please connect to the database.</p>
      </div>
    );
  }

  return (
    <div className="fade-in reports-container">
      <div className="header-actions no-print" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 className="page-title">Sales Reports</h1>
          <p style={{ color: '#94a3b8' }}>View and export daily sales data</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="secondary-btn" onClick={exportCSV}>
            <Download size={18} />
            <span>Export CSV</span>
          </button>
          <button className="primary-btn" onClick={handlePrint}>
            <Printer size={18} />
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      <div className="card no-print" style={{ marginBottom: '2rem' }}>
        <form onSubmit={handleFilterSubmit} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: '1 1 200px', marginBottom: 0 }}>
            <label>Company</label>
            <select
              value={filter.companyId}
              onChange={(e) => setFilter({ ...filter, companyId: e.target.value })}
              className="form-input"
            >
              <option value="ALL">All Companies</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ flex: '1 1 150px', marginBottom: 0 }}>
            <label>Start Date</label>
            <input
              type="date"
              value={filter.startDate}
              onChange={(e) => setFilter({ ...filter, startDate: e.target.value })}
              className="form-input"
            />
          </div>
          <div className="form-group" style={{ flex: '1 1 150px', marginBottom: 0 }}>
            <label>End Date</label>
            <input
              type="date"
              value={filter.endDate}
              onChange={(e) => setFilter({ ...filter, endDate: e.target.value })}
              className="form-input"
            />
          </div>
          <button type="submit" className="primary-btn" disabled={loading}>
            <Filter size={18} />
            <span>{loading ? 'Loading...' : 'Apply Filter'}</span>
          </button>
        </form>
      </div>

      <div className="print-header" style={{ display: 'none' }}>
        <h2>Sales Report</h2>
        <p>Period: {filter.startDate} to {filter.endDate}</p>
      </div>

      {summary && (
        <div className="stats-grid" style={{ marginBottom: '2rem' }}>
          <div className="stat-card">
            <h3 className="stat-title">Total Quantity Sold</h3>
            <div className="stat-value">{summary.grand_total_quantity || 0}</div>
          </div>
          <div className="stat-card">
            <h3 className="stat-title">Total Sales Amount</h3>
            <div className="stat-value" style={{ color: '#10B981' }}>
              ৳{parseFloat(summary.grand_total_sales || 0).toLocaleString()}
            </div>
          </div>
        </div>
      )}

      <div className="card table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Company</th>
              <th>Product Info</th>
              <th style={{ textAlign: 'center' }}>Quantity Sold</th>
              <th style={{ textAlign: 'right' }}>Total Amount (৳)</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '3rem' }}>Loading...</td>
              </tr>
            ) : reportData.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                  <FileText size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                  <p>No sales data found for the selected period.</p>
                </td>
              </tr>
            ) : (
              reportData.map((row, index) => (
                <tr key={index}>
                  <td style={{ color: '#e2e8f0' }}>{new Date(row.sale_date).toLocaleDateString()}</td>
                  <td style={{ fontWeight: 500, color: '#93c5fd' }}>{row.company_name || 'N/A'}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: '#fff' }}>{row.product_name}</div>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{row.product_sku}</div>
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>{row.total_quantity_sold}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: '#10B981' }}>
                    {parseFloat(row.total_sales_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
