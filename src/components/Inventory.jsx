import React, { useState } from 'react';
import { Plus, Search, Trash2, Edit3, AlertTriangle, Archive, Image as ImageIcon } from 'lucide-react';
import { getApiBaseUrl } from '../utils/api';

export default function Inventory({ products, companies, onCreateProduct, onUpdateProduct, onDeleteProduct }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [minStock, setMinStock] = useState('5');
  const [initialStock, setInitialStock] = useState('0');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [existingImage, setExistingImage] = useState(null);

  // Search & filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCompany, setFilterCompany] = useState('all');

  const resetForm = () => {
    setName('');
    setSku('');
    setCompanyId(companies.length > 0 ? companies[0].id : '');
    setUnitPrice('');
    setMinStock('5');
    setInitialStock('0');
    setImageFile(null);
    setImagePreview(null);
    setExistingImage(null);
    setEditingProduct(null);
  };

  const handleOpenCreateModal = () => {
    if (companies.length === 0) {
      alert("Please add at least one Company before adding products.");
      return;
    }
    resetForm();
    setModalOpen(true);
  };

  const handleOpenEditModal = (product) => {
    setEditingProduct(product);
    setName(product.name);
    setSku(product.sku);
    setCompanyId(product.company_id);
    setUnitPrice(product.unit_price.toString());
    setMinStock(product.min_stock.toString());
    setInitialStock(product.stock_level.toString());
    
    setExistingImage(product.image);
    setImageFile(null);
    if (product.image) {
      const baseUrl = getApiBaseUrl().replace(/\/$/, '');
      setImagePreview(`${baseUrl}/${product.image}`);
    } else {
      setImagePreview(null);
    }
    
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim() || !companyId || !unitPrice) return;

    const productData = {
      name,
      sku: sku.toUpperCase(),
      company_id: parseInt(companyId),
      unit_price: parseFloat(unitPrice),
      min_stock: parseInt(minStock)
    };
    
    if (imageFile) {
      productData.imageFile = imageFile;
    }

    if (editingProduct) {
      onUpdateProduct({ ...productData, id: editingProduct.id });
    } else {
      onCreateProduct({ ...productData, stock_level: parseInt(initialStock) });
    }

    setModalOpen(false);
    resetForm();
  };

  // Search and filter logic
  const filteredProducts = products.filter(product => {
    const searchString = `${product.name} ${product.sku} ${product.company_name}`.toLowerCase();
    const searchMatch = searchString.includes(searchTerm.toLowerCase());
    const companyMatch = filterCompany === 'all' || product.company_id.toString() === filterCompany.toString();
    return searchMatch && companyMatch;
  });

  return (
    <div style={{ animation: 'modalFadeIn 0.4s ease-out' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Products Master</h1>
          <p>Manage products, pricing, and link them to companies</p>
        </div>
        <button className="btn btn-primary primary-btn" onClick={handleOpenCreateModal}>
          <Plus size={18} />
          <span>Add Product</span>
        </button>
      </header>

      {/* Toolbar / Search Filters */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', padding: '1rem 1.5rem', marginBottom: '1.5rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', flex: 1, minWidth: '260px', position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
          <input 
            type="text" 
            className="form-input" 
            placeholder="Search by product name, SKU..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.5rem' }}
          />
        </div>

        <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem', marginBottom: 0 }}>
          <span className="form-label" style={{ whiteSpace: 'nowrap', marginBottom: 0 }}>Company:</span>
          <select 
            value={filterCompany} 
            onChange={(e) => setFilterCompany(e.target.value)} 
            className="form-input"
            style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
          >
            <option value="all">All Companies</option>
            {companies.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Product List Table */}
      <div className="card table-container" style={{ padding: 0 }}>
        {filteredProducts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'hsl(var(--text-muted))' }}>
            <Archive size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
            <h2>No Products Found</h2>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Add items or clear your search filter to review cataloged entries.
            </p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '50px' }}>Image</th>
                <th>SKU</th>
                <th>Product Name</th>
                <th>Company</th>
                <th style={{ textAlign: 'right' }}>Unit Price</th>
                <th style={{ textAlign: 'center' }}>Stock Level</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map(product => {
                const isLowStock = product.stock_level <= product.min_stock;

                return (
                  <tr key={product.id}>
                    <td>
                      {product.image ? (
                        <img 
                          src={`${getApiBaseUrl().replace(/\/$/, '')}/${product.image}`} 
                          alt={product.name} 
                          style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px', backgroundColor: 'var(--card-bg)' }}
                        />
                      ) : (
                        <div style={{ width: '40px', height: '40px', borderRadius: '6px', backgroundColor: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <ImageIcon size={20} style={{ color: 'hsl(var(--text-muted))' }} />
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600, color: 'hsl(var(--color-primary))', fontFamily: 'monospace' }}>
                      {product.sku}
                    </td>
                    <td style={{ fontWeight: 500, color: '#fff' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>{product.name}</span>
                        {isLowStock && (
                          <span title={`Low Stock Alert! Current: ${product.stock_level}`} style={{ display: 'inline-flex', color: '#F59E0B' }}>
                            <AlertTriangle size={14} />
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ color: 'hsl(var(--text-secondary))' }}>
                      {product.company_name}
                    </td>
                    <td style={{ textAlign: 'right', color: '#fff', fontWeight: 500 }}>
                      ৳{parseFloat(product.unit_price).toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`status-badge ${isLowStock ? 'out' : 'in'}`}>
                        {product.stock_level}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                        <button className="icon-btn edit" onClick={() => handleOpenEditModal(product)} title="Edit details">
                          <Edit3 size={16} />
                        </button>
                        <button className="icon-btn delete" onClick={() => onDeleteProduct(product.id)} title="Delete product">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Product Catalog Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <form className="modal-content card" onSubmit={handleSubmit}>
            <h2 style={{ marginBottom: '1.5rem' }}>{editingProduct ? 'Edit Product Details' : 'Add New Product'}</h2>
            
            <div className="form-group">
              <label className="form-label">Product Name</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="e.g. PRAN Mango Juice" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">SKU Number</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. PRN-MJUICE" 
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Company</label>
                <select 
                  className="form-input" 
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  required
                >
                  <option value="" disabled>Select Company</option>
                  {companies.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Unit Price (৳)</label>
                <input 
                  type="number" 
                  step="0.01"
                  min="0"
                  className="form-input" 
                  placeholder="100.00" 
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Safety Stock Limit</label>
                <input 
                  type="number" 
                  min="0"
                  className="form-input" 
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                  required
                />
              </div>
            </div>

            {!editingProduct && (
              <div className="form-group">
                <label className="form-label">Initial Stock Level</label>
                <input 
                  type="number" 
                  min="0"
                  className="form-input" 
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label className="form-label">Product Image (Optional)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {imagePreview && (
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}
                  />
                )}
                <input 
                  type="file" 
                  accept="image/jpeg, image/png, image/gif, image/webp"
                  onChange={handleImageChange}
                  className="form-input"
                  style={{ flex: 1 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" className="secondary-btn" style={{ flex: 1 }} onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="primary-btn" style={{ flex: 1 }}>
                {editingProduct ? 'Save Changes' : 'Add Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
