import React, { useState, useMemo, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Plus, Calendar, Search, X, PackageOpen, CheckCircle2, AlertTriangle, Image as ImageIcon, Upload, ChevronLeft, ChevronRight, Trash2, Edit3 } from 'lucide-react';
import { getApiBaseUrl } from '../utils/api';

export default function CompanyProductGrid({
  company, companies, products, transactions,
  onAddSale, onCreateProduct, onUpdateProduct, onDeleteProduct,
  globalSearchTerm, setGlobalSearchTerm
}) {
  const companyProducts = company.id === 'all'
    ? products
    : products.filter(p => p.company_id === company.id);

  const [saleData,       setSaleData]       = useState({});
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [processingKey,  setProcessingKey]  = useState(null);
  const [hoveredProductId, setHoveredProductId] = useState(null);
  const [showAddModal,   setShowAddModal]   = useState(false);
  const [newProduct,     setNewProduct]     = useState({
    name: '', sku: '', stock_level: '', min_stock: 10, unit_price: '',
    company_id: company.id === 'all' ? '' : company.id,
  });
  const [productImage,   setProductImage]   = useState(null);   // base64 preview
  const [productImageFile, setProductImageFile] = useState(null); // raw File
  const [imgDragOver,    setImgDragOver]    = useState(false);
  const [addSaving,      setAddSaving]      = useState(false);
  const [addSaved,       setAddSaved]       = useState(false);
  const [searchTerm,     setSearchTerm]     = useState(globalSearchTerm || '');
  const [dateOffset,     setDateOffset]     = useState(0);
  const scrollRef    = useRef(null);
  const imgInputRef  = useRef(null);

  useEffect(() => {
    if (globalSearchTerm) {
      setSearchTerm(globalSearchTerm);
      if (setGlobalSearchTerm) setGlobalSearchTerm('');
    }
  }, [globalSearchTerm, setGlobalSearchTerm]);

  /* ── Date columns (Fixed 3-day sliding window) ── */
  const dates = useMemo(() => {
    const dts = [];
    // The right-most date in the window
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() - dateOffset);

    // The left-most date in the window (3 days total)
    const start = new Date(end);
    start.setDate(start.getDate() - 2);

    let current = new Date(start);
    while (current <= end) {
      const yyyy = current.getFullYear();
      const mm   = String(current.getMonth() + 1).padStart(2, '0');
      const dd   = String(current.getDate()).padStart(2, '0');
      dts.push({
        display: current.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        value: `${yyyy}-${mm}-${dd}`,
        isToday: `${yyyy}-${mm}-${dd}` === new Date().toISOString().split('T')[0],
      });
      current.setDate(current.getDate() + 1);
    }
    return dts;
  }, [dateOffset]);

  useEffect(() => {
    if (scrollRef.current && dateOffset === 0) {
      setTimeout(() => { if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth; }, 50);
    }
  }, [dates, dateOffset]);

  /* ── Daily totals ── */
  const dailySalesTotals = useMemo(() => {
    const totals = {};
    transactions?.forEach(t => {
      const match = t.notes?.match(/for (\d{4}-\d{2}-\d{2})/);
      if (match) {
        const key = `${t.product_id}_${match[1]}`;
        const qty = parseInt(t.quantity, 10) || 0;
        if (t.type === 'SALE') totals[key] = (totals[key] || 0) + qty;
        else if (t.type === 'RESTOCK' && t.notes.includes('correction')) totals[key] = (totals[key] || 0) - qty;
      }
    });
    return totals;
  }, [transactions]);

  const filteredProducts = useMemo(() => {
    if (!searchTerm) return companyProducts;
    const term = searchTerm.toLowerCase();
    return companyProducts.filter(p =>
      p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term)
    );
  }, [companyProducts, searchTerm]);

  /* ── Sale input handlers ── */
  const handleSaleChange = (productId, dateValue, qty) =>
    setSaleData(prev => ({ ...prev, [`${productId}_${dateValue}`]: qty }));

  const handleInputBlur = async (productId, dateValue, qtyStr) => {
    const key = `${productId}_${dateValue}`;
    if (saleData[key] === undefined || processingKey === key) return;
    const newVal = qtyStr === '' ? 0 : parseInt(qtyStr, 10);
    const oldVal = dailySalesTotals[key] || 0;
    const diff   = newVal - oldVal;
    if (diff === 0) { setSaleData(p => { const n = {...p}; delete n[key]; return n; }); return; }
    const product = companyProducts.find(p => p.id.toString() === productId.toString());
    if (!product) return;
    if (diff > 0 && diff > product.stock_level) {
      alert(`Cannot increase by ${diff}. Only ${product.stock_level} in stock.`);
      setSaleData(p => { const n = {...p}; delete n[key]; return n; });
      return;
    }
    setProcessingKey(key);
    try {
      await onAddSale({
        product_id: parseInt(productId, 10),
        type: diff > 0 ? 'SALE' : 'RESTOCK',
        quantity: Math.abs(diff),
        recorded_by: 'System User',
        notes: `Sale${diff < 0 ? ' correction' : ''} for ${dateValue}`,
      });
      setSaleData(p => { const n = {...p}; delete n[key]; return n; });
    } catch (e) {
      alert('Error saving sale: ' + e.message);
    } finally {
      setProcessingKey(null);
    }
  };

  /* ── Add product ── */
  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.sku) { alert('Name and SKU are required.'); return; }
    const finalCompanyId = company.id === 'all' ? parseInt(newProduct.company_id, 10) : company.id;
    if (!finalCompanyId) { alert('Please select a company.'); return; }
    setAddSaving(true);
    try {
      const payload = {
        ...newProduct,
        stock_level: parseInt(newProduct.stock_level, 10) || 0,
        unit_price:  parseFloat(newProduct.unit_price)    || 0,
        company_id:  finalCompanyId,
        imageFile:   productImageFile || null,
      };

      if (newProduct.id) {
        await onUpdateProduct(payload);
      } else {
        await onCreateProduct(payload);
      }
      setAddSaved(true);
      setTimeout(() => {
        setAddSaved(false);
        setShowAddModal(false);
        setNewProduct({ name: '', sku: '', stock_level: '', min_stock: 10, unit_price: '', company_id: company.id === 'all' ? '' : company.id });
        setProductImage(null);
        setProductImageFile(null);
      }, 1100);
    } catch (e) {
      alert('Error adding product: ' + e.message);
    } finally {
      setAddSaving(false);
    }
  };

  const handleEditClick = (p) => {
    setNewProduct({ ...p, stock_level: p.stock_level, min_stock: p.min_stock, unit_price: p.unit_price, company_id: p.company_id });
    setProductImage(p.image ? `${getApiBaseUrl().replace(/\/$/, '')}/${p.image}` : null);
    setProductImageFile(null);
    setShowAddModal(true);
  };

  const handleDeleteClick = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await onDeleteProduct(id);
      } catch (e) {
        alert('Failed to delete product: ' + e.message);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${selectedProducts.length} product(s)?`)) {
      try {
        for (const id of selectedProducts) {
          await onDeleteProduct(id);
        }
        setSelectedProducts([]);
      } catch (e) {
        alert('Error during bulk delete: ' + e.message);
      }
    }
  };

  const handleImageFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('Please select an image file.'); return; }
    if (file.size > 3 * 1024 * 1024) { alert('Image too large — max 3 MB.'); return; }
    setProductImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setProductImage(reader.result);
    reader.readAsDataURL(file);
  };

  const removeImage = (e) => {
    e.stopPropagation();
    setProductImage(null);
    setProductImageFile(null);
    if (imgInputRef.current) imgInputRef.current.value = '';
  };

  const inp = (field, label, type = 'text', extra = {}) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: extra.flex || '1 1 160px' }}>
      <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.02em' }}>{label}</label>
      <input
        type={type}
        placeholder={label}
        value={newProduct[field]}
        onChange={e => setNewProduct(p => ({ ...p, [field]: e.target.value }))}
        style={{
          height: 44, padding: '0 1rem', borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.1)',
          background: 'rgba(255,255,255,0.04)', color: '#fff',
          fontSize: '0.9rem', outline: 'none', transition: 'all 0.25s ease',
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.2)',
        }}
        onFocus={e => { e.target.style.borderColor = 'rgba(59,130,246,0.6)'; e.target.style.boxShadow = 'inset 0 1px 2px rgba(0,0,0,0.2), 0 0 0 3px rgba(59,130,246,0.1)'; }}
        onBlur={e  => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; e.target.style.boxShadow = 'inset 0 1px 2px rgba(0,0,0,0.2)'; }}
      />
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0, position: 'relative' }}>

      {/* ── Toolbar ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)',
        gap: '1rem', flexWrap: 'wrap',
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 380 }}>
          <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
          <input
            type="text"
            placeholder="Search by name or SKU…"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{
              width: '100%', height: 38, paddingLeft: '2.3rem', paddingRight: searchTerm ? '2.3rem' : '0.85rem',
              borderRadius: 9, border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.03)', color: '#fff',
              fontSize: '0.875rem', outline: 'none', transition: 'border-color 0.2s',
            }}
            onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.4)'}
            onBlur={e  => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', display: 'flex' }}>
              <X size={14} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {selectedProducts.length > 0 && (
            <button onClick={handleBulkDelete}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: 38, padding: '0 1rem', borderRadius: 10, background: 'linear-gradient(135deg,#F43F5E,#E11D48)', border: 'none', color: '#fff', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 14px rgba(244,63,94,0.3)' }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <Trash2 size={16} /> Delete ({selectedProducts.length})
            </button>
          )}

          {/* Add Product button */}
          <button onClick={() => {
            setNewProduct({ name: '', sku: '', stock_level: '', min_stock: 10, unit_price: '', company_id: company.id === 'all' ? '' : company.id });
            setProductImage(null);
            setProductImageFile(null);
            setShowAddModal(true);
          }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: 38, padding: '0 1rem', borderRadius: 10, background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)', border: 'none', color: '#fff', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 14px rgba(59,130,246,0.3)' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* ── Scrollable Table ── */}
      <div ref={scrollRef} style={{ flex: 1, overflowX: 'auto', overflowY: 'auto', scrollBehavior: 'smooth' }}>
        {processingKey && (
          <div style={{ position: 'absolute', top: 12, right: 16, display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(59,130,246,0.15)', color: '#60A5FA', padding: '0.3rem 0.8rem', borderRadius: 20, fontSize: '0.75rem', fontWeight: 600, border: '1px solid rgba(59,130,246,0.3)' }}>
            <div className="spinner" style={{ width: 12, height: 12, border: '2px solid #60A5FA', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            Updating...
          </div>
        )}
        <table style={{ borderCollapse: 'collapse', width: '100%', tableLayout: 'fixed', minWidth: 'max-content' }}>
          <colgroup>
            <col style={{ width: 44 }} />
            <col style={{ width: 260 }} />
            <col style={{ width: 110 }} />
            {dates.map(d => <col key={d.value} style={{ width: 100 }} />)}
          </colgroup>
          <thead>
            {/* Row 1 — group header */}
            <tr>
              <th colSpan={3} style={{ ...thBase, textAlign: 'left', paddingLeft: '1rem', background: 'rgba(15,23,42,0.9)', position: 'sticky', top: 0, zIndex: 3 }}>
                <span style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Product Info
                </span>
              </th>
              {dates.length > 0 && (
                <th colSpan={dates.length} style={{ ...thBase, textAlign: 'center', background: 'rgba(15,23,42,0.9)', position: 'sticky', top: 0, zIndex: 3, borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', position: 'relative' }}>
                    <button 
                      onClick={() => setDateOffset(p => p + 3)}
                      title="Previous 3 days"
                      style={{ 
                        position: 'absolute', left: '0.5rem', 
                        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', 
                        borderRadius: 6, color: '#94a3b8', cursor: 'pointer', 
                        width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#94a3b8'; }}
                    >
                      <ChevronLeft size={16} />
                    </button>

                    <Calendar size={13} color="#3B82F6" />
                    <span style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      Daily Sales <span style={{ color: '#64748b', opacity: 0.7 }}>{new Date().getFullYear()}</span>
                    </span>

                    {dateOffset > 0 && (
                      <button 
                        onClick={() => setDateOffset(p => Math.max(0, p - 3))}
                        title="Next 3 days"
                        style={{ 
                          position: 'absolute', right: '0.5rem', 
                          background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', 
                          borderRadius: 6, color: '#94a3b8', cursor: 'pointer', 
                          width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#94a3b8'; }}
                      >
                        <ChevronRight size={16} />
                      </button>
                    )}
                  </div>
                </th>
              )}
            </tr>
            {/* Row 2 — date cols */}
            <tr>
              <th style={{ ...thBase2, width: 44, position: 'sticky', top: 36, left: 0, zIndex: 4 }}>
                {selectedProducts.length > 0 ? (
                  <input 
                    type="checkbox" 
                    checked={filteredProducts.length > 0 && selectedProducts.length === filteredProducts.length} 
                    onChange={e => {
                      if (e.target.checked) setSelectedProducts(filteredProducts.map(p => p.id));
                      else setSelectedProducts([]);
                    }} 
                    style={{ cursor: 'pointer' }} 
                  />
                ) : '#'}
              </th>
              <th style={{ ...thBase2, textAlign: 'left', paddingLeft: '1rem', position: 'sticky', top: 36, left: 44, zIndex: 4 }}>Product</th>
              <th style={{ ...thBase2, position: 'sticky', top: 36, left: 304, zIndex: 4, borderRight: '1px solid rgba(255,255,255,0.07)' }}>Stock</th>
              {dates.map(d => (
                <th key={d.value} style={{
                  ...thBase2, top: 36,
                  background: d.isToday ? 'rgba(59,130,246,0.12)' : 'rgba(15,23,42,0.9)',
                  color: d.isToday ? '#93C5FD' : '#475569',
                  borderLeft: '1px solid rgba(255,255,255,0.04)',
                  fontWeight: d.isToday ? 700 : 600,
                }}>
                  {d.display}
                  {d.isToday && <div style={{ width: 4, height: 4, borderRadius: '50%', background: '#3B82F6', margin: '2px auto 0' }} />}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={3 + dates.length} style={{ textAlign: 'center', padding: '5rem 2rem', color: '#475569' }}>
                  <PackageOpen size={52} style={{ opacity: 0.25, marginBottom: '1rem', display: 'block', margin: '0 auto 1rem' }} />
                  <div style={{ fontWeight: 600, color: '#fff', marginBottom: '0.4rem', fontSize: '1rem' }}>
                    {searchTerm ? `No results for "${searchTerm}"` : 'No products yet'}
                  </div>
                  <div style={{ fontSize: '0.875rem' }}>
                    {searchTerm ? 'Try a different keyword.' : "Click 'Add Product' to get started."}
                  </div>
                </td>
              </tr>
            ) : filteredProducts.map((product, idx) => {
              const isLow = product.stock_level <= product.min_stock;
              return (
                <tr key={product.id} style={{ transition: 'background 0.15s' }}>

                  {/* Checkbox / Index */}
                  <td
                    onMouseEnter={() => setHoveredProductId(product.id)} onMouseLeave={() => setHoveredProductId(null)}
                    style={{ ...tdFrozen, left: 0, width: 44, textAlign: 'center', color: '#334155', fontSize: '0.8rem', fontWeight: 600, background: hoveredProductId === product.id ? 'hsl(222 47% 12%)' : tdFrozen.background }}
                  >
                    {(selectedProducts.length > 0 || hoveredProductId === product.id || selectedProducts.includes(product.id)) ? (
                      <input 
                        type="checkbox" 
                        checked={selectedProducts.includes(product.id)} 
                        onChange={() => setSelectedProducts(prev => prev.includes(product.id) ? prev.filter(x => x !== product.id) : [...prev, product.id])}
                        style={{ cursor: 'pointer' }}
                      />
                    ) : (idx + 1)}
                  </td>

                  {/* Product info */}
                  <td
                    onMouseEnter={() => setHoveredProductId(product.id)} onMouseLeave={() => setHoveredProductId(null)}
                    style={{ ...tdFrozen, left: 44, width: 260, paddingLeft: '1rem', paddingRight: '0.75rem', background: hoveredProductId === product.id ? 'hsl(222 47% 12%)' : tdFrozen.background }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: 9, flexShrink: 0,
                        background: `linear-gradient(135deg, ${isLow ? 'rgba(244,63,94,0.2)' : 'rgba(59,130,246,0.15)'}, rgba(139,92,246,0.1))`,
                        border: `1px solid ${isLow ? 'rgba(244,63,94,0.2)' : 'rgba(59,130,246,0.15)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        {isLow
                          ? <AlertTriangle size={16} color="#F43F5E" />
                          : <PackageOpen size={16} color="#3B82F6" />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, color: '#f1f5f9', fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {product.name}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.2rem', flexWrap: 'nowrap' }}>
                          <span style={{ fontSize: '0.72rem', color: '#475569', background: 'rgba(255,255,255,0.05)', padding: '0.1rem 0.4rem', borderRadius: 4 }}>
                            {product.sku}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>৳{parseFloat(product.unit_price).toFixed(2)}</span>
                          {company.id === 'all' && (
                            <span style={{ fontSize: '0.72rem', color: '#8B5CF6', fontWeight: 600 }}>{product.company_name}</span>
                          )}
                        </div>
                      </div>
                      
                      {/* Hover Actions */}
                      {hoveredProductId === product.id && (
                        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.3rem', animation: 'modalFadeIn 0.2s ease-out' }}>
                          <button onClick={() => handleEditClick(product)} title="Edit Product"
                            style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', color: '#3B82F6', borderRadius: 6, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.2)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
                          ><Edit3 size={14} /></button>
                          
                          <button onClick={() => handleDeleteClick(product.id)} title="Delete Product"
                            style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)', color: '#F43F5E', borderRadius: 6, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(244,63,94,0.2)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(244,63,94,0.1)'}
                          ><Trash2 size={14} /></button>
                        </div>
                      )}

                    </div>
                  </td>

                  {/* Stock badge */}
                  <td
                    onMouseEnter={() => setHoveredProductId(product.id)} onMouseLeave={() => setHoveredProductId(null)}
                    style={{ ...tdFrozen, left: 304, width: 110, textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.06)', background: hoveredProductId === product.id ? 'hsl(222 47% 12%)' : tdFrozen.background }}
                  >
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      minWidth: 52, padding: '0.3rem 0.7rem', borderRadius: 8,
                      fontSize: '0.88rem', fontWeight: 700,
                      background: isLow ? 'rgba(244,63,94,0.12)' : 'rgba(16,185,129,0.1)',
                      color: isLow ? '#F43F5E' : '#10B981',
                      border: `1px solid ${isLow ? 'rgba(244,63,94,0.2)' : 'rgba(16,185,129,0.2)'}`,
                    }}>
                      {product.stock_level}
                    </span>
                  </td>

                  {/* Daily sale inputs */}
                  {dates.map(date => {
                    const key = `${product.id}_${date.value}`;
                    const isBusy = processingKey === key;
                    const displayVal = saleData[key] !== undefined ? saleData[key] : (dailySalesTotals[key] || '');
                    const hasVal = displayVal !== '' && displayVal !== 0;
                    return (
                      <td key={key} style={{ padding: '0.45rem 0.35rem', borderLeft: '1px solid rgba(255,255,255,0.03)', background: date.isToday ? 'rgba(59,130,246,0.04)' : 'transparent' }}>
                        <input
                          id={`sale-input-${idx}-${date.value}`}
                          type="number" min="0" placeholder="—"
                          value={displayVal === 0 ? '' : displayVal}
                          onChange={e => handleSaleChange(product.id, date.value, e.target.value)}
                          onBlur={e => handleInputBlur(product.id, date.value, e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const nextInput = document.getElementById(`sale-input-${idx + 1}-${date.value}`);
                              if (nextInput) {
                                nextInput.focus();
                              } else {
                                e.target.blur();
                              }
                            }
                          }}
                          disabled={isBusy}
                          style={{
                            width: '100%', height: 34, textAlign: 'center',
                            borderRadius: 7, border: '1px solid',
                            borderColor: hasVal ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.06)',
                            background: isBusy ? 'rgba(255,255,255,0.02)' : hasVal ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.02)',
                            color: hasVal ? '#10B981' : '#64748b',
                            fontWeight: hasVal ? 700 : 400,
                            fontSize: '0.875rem', outline: 'none',
                            opacity: isBusy ? 0.4 : 1,
                            transition: 'all 0.15s',
                          }}
                          onFocus={e => { e.target.style.borderColor = '#3B82F6'; e.target.style.background = 'rgba(59,130,246,0.07)'; e.target.style.color = '#fff'; }}
                          onBlurCapture={e => { if (!hasVal) { e.target.style.borderColor = 'rgba(255,255,255,0.06)'; e.target.style.background = 'rgba(255,255,255,0.02)'; e.target.style.color = '#64748b'; } }}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Add Product Modal (portal → renders at document.body level) ── */}
      {showAddModal && ReactDOM.createPortal(
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(2,6,18,0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
            animation: 'modalFadeIn 0.25s ease-out',
            overflowY: 'auto',
            padding: '2.5rem 1rem',
          }}
          onClick={() => setShowAddModal(false)}
        >
          <div
            style={{
              width: '100%', maxWidth: 560,
              background: 'linear-gradient(180deg, hsl(222 47% 10%) 0%, hsl(222 47% 7%) 100%)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 22,
              boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.03) inset',
              animation: 'modalSlideUp 0.3s cubic-bezier(0.16,1,0.3,1)',
              display: 'flex', flexDirection: 'column',
              overflow: 'hidden',
              margin: 'auto',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* ── Header with gradient accent ── */}
            <div style={{
              padding: '1.5rem 2rem',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'linear-gradient(135deg, rgba(59,130,246,0.06) 0%, rgba(139,92,246,0.06) 100%)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 12,
                  background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(59,130,246,0.35)',
                }}>
                  <PackageOpen size={20} color="#fff" />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#f8fafc', letterSpacing: '-0.02em' }}>{newProduct.id ? 'Edit Product' : 'Add New Product'}</h2>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.1rem' }}>{newProduct.id ? 'Update product details in catalog' : 'Create a new product in the catalog'}</div>
                </div>
              </div>
              <button onClick={() => setShowAddModal(false)}
                style={{
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10, color: '#94a3b8', cursor: 'pointer',
                  width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(244,63,94,0.15)'; e.currentTarget.style.color = '#F43F5E'; e.currentTarget.style.borderColor = 'rgba(244,63,94,0.3)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
              ><X size={16} /></button>
            </div>

            {/* ── Body ── */}
            <div style={{ padding: '1.75rem 2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

              {/* Section: Company selector (only for All Companies view) */}
              {company.id === 'all' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.02em' }}>Company *</label>
                  <select
                    value={newProduct.company_id}
                    onChange={e => setNewProduct(p => ({ ...p, company_id: e.target.value }))}
                    style={{
                      height: 44, padding: '0 1rem', borderRadius: 10,
                      border: '1px solid rgba(255,255,255,0.1)',
                      background: '#1a1f2e', color: '#fff',
                      fontSize: '0.9rem', outline: 'none', transition: 'all 0.25s ease',
                      boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.2)',
                    }}
                  >
                    <option value="" disabled style={{ background: '#1a1f2e', color: '#94a3b8' }}>Select a company…</option>
                    {companies.map(c => <option key={c.id} value={c.id} style={{ background: '#1a1f2e', color: '#e2e8f0' }}>{c.name}</option>)}
                  </select>
                </div>
              )}

              {/* Section: Product Info */}
              <div style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.05)',
                borderRadius: 14, padding: '1.25rem',
                display: 'flex', flexDirection: 'column', gap: '1rem',
              }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Product Information</div>
                <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                  {inp('name',        'Product Name *',  'text',   { flex: '1 1 220px' })}
                  {inp('sku',         'SKU *',           'text',   { flex: '1 1 140px' })}
                </div>
              </div>

              {/* Section: Pricing & Stock */}
              <div style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.05)',
                borderRadius: 14, padding: '1.25rem',
                display: 'flex', flexDirection: 'column', gap: '1rem',
              }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Pricing & Stock</div>
                <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                  {inp('unit_price',  'Unit Price (৳)',  'number', { flex: '1 1 140px' })}
                  {inp('stock_level', 'Opening Stock',   'number', { flex: '1 1 140px' })}
                  {inp('min_stock',   'Min Stock Alert', 'number', { flex: '1 1 140px' })}
                </div>
              </div>

              {/* Section: Product Image */}
              <div style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.05)',
                borderRadius: 14, padding: '1.25rem',
                display: 'flex', flexDirection: 'column', gap: '0.6rem',
              }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Product Image <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>— optional · max 3 MB</span></div>
                <div
                  onClick={() => imgInputRef.current?.click()}
                  onDragOver={e => { e.preventDefault(); setImgDragOver(true); }}
                  onDragLeave={() => setImgDragOver(false)}
                  onDrop={e => { e.preventDefault(); setImgDragOver(false); handleImageFile(e.dataTransfer.files[0]); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '1.25rem',
                    padding: '1rem 1.25rem', borderRadius: 12, cursor: 'pointer',
                    border: `1.5px dashed ${imgDragOver ? '#3B82F6' : 'rgba(255,255,255,0.1)'}`,
                    background: imgDragOver ? 'rgba(59,130,246,0.08)' : 'rgba(0,0,0,0.15)',
                    transition: 'all 0.25s ease',
                  }}
                >
                  {/* Preview box */}
                  <div style={{
                    width: 68, height: 68, borderRadius: 12, flexShrink: 0, overflow: 'hidden',
                    background: productImage ? 'transparent' : 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
                  }}>
                    {productImage
                      ? <img src={productImage} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <ImageIcon size={24} color="#334155" />}
                    {productImage && (
                      <button
                        onClick={(e) => { e.stopPropagation(); removeImage(); }}
                        style={{
                          position: 'absolute', top: 3, right: 3, width: 20, height: 20,
                          borderRadius: 6, border: 'none', background: 'rgba(244,63,94,0.9)',
                          color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                        title="Remove image"
                      ><X size={11} /></button>
                    )}
                  </div>
                  {/* Text cue */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: productImage ? '#10B981' : '#94a3b8', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                      <Upload size={14} />
                      {productImage ? 'Image ready · click to change' : 'Click or drag & drop image'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#475569' }}>PNG, JPG, WEBP — up to 3 MB</div>
                  </div>
                  <input
                    ref={imgInputRef} type="file" accept="image/*"
                    style={{ display: 'none' }}
                    onChange={e => handleImageFile(e.target.files[0])}
                  />
                </div>
              </div>

              {/* ── Action Buttons ── */}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <button type="button" onClick={() => setShowAddModal(false)}
                  style={{ flex: 1, height: 48, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#cbd5e1', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#fff' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#cbd5e1' }}
                >Cancel</button>
                <button type="button" onClick={handleAddProduct} disabled={addSaving || addSaved}
                  style={{
                    flex: 2, height: 48, borderRadius: 12,
                    background: addSaved ? 'linear-gradient(135deg,#10B981,#059669)' : 'linear-gradient(135deg,#3B82F6,#8B5CF6)',
                    border: 'none', color: '#fff', fontWeight: 700,
                    cursor: (addSaving || addSaved) ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                    boxShadow: addSaved ? '0 8px 24px rgba(16,185,129,0.3)' : '0 8px 24px rgba(59,130,246,0.3)',
                    opacity: addSaving ? 0.7 : 1, transition: 'all 0.2s', fontSize: '1rem'
                  }}
                  onMouseEnter={e => { if (!addSaving && !addSaved) e.currentTarget.style.transform = 'translateY(-2px)' }}
                  onMouseLeave={e => { if (!addSaving && !addSaved) e.currentTarget.style.transform = 'translateY(0)' }}
                >
                  {addSaved ? <><CheckCircle2 size={18} /> {newProduct.id ? 'Updated!' : 'Saved!'}</> : addSaving ? 'Processing...' : <><Plus size={18} /> {newProduct.id ? 'Save Changes' : 'Create Product'}</>}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

/* ── Style helpers ── */
const thBase = {
  padding: '0.6rem 0.5rem',
  background: 'rgba(15,23,42,0.9)',
  borderBottom: '1px solid rgba(255,255,255,0.07)',
  fontSize: '0.72rem', fontWeight: 600,
  color: '#475569', letterSpacing: '0.06em',
  textTransform: 'uppercase',
  userSelect: 'none',
};

const thBase2 = {
  ...thBase,
  position: 'sticky',
  textAlign: 'center',
  padding: '0.55rem 0.4rem',
};

const tdFrozen = {
  position: 'sticky',
  background: 'hsl(222 47% 8%)',
  zIndex: 2,
  padding: '0.6rem 0.4rem',
  borderBottom: '1px solid rgba(255,255,255,0.04)',
  verticalAlign: 'middle',
};
