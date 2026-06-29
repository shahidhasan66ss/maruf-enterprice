import React, { useState, useEffect } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Companies from './components/Companies';
import DailySales from './components/DailySales';
import Stock from './components/Stock';
import Reports from './components/Reports';
import DbStatus from './components/DbStatus';
import CompanyProductsView from './components/CompanyProductsView';
import CompaniesView from './components/CompaniesView';
import Login from './components/Login';
import Expenses from './components/Expenses';
import Settings from './components/Settings';
import { api } from './utils/api';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem('adiba_auth_token');
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dbConnected, setDbConnected] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');

  // Global State
  const [companies, setCompanies] = useState([]);
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch all data
  const refreshData = async () => {
    try {
      const connTest = await api.testConnection();
      
      if (connTest.connected) {
        setDbConnected(true);
        
        const [companiesRes, productsRes, transactionsRes, statsRes] = await Promise.all([
          api.getCompanies(),
          api.getProducts(),
          api.getTransactions(),
          api.getStats()
        ]);

        setCompanies(companiesRes.data || []);
        setProducts(productsRes.data || []);
        setTransactions(transactionsRes.data || []);
        setStats(statsRes.data?.stats || null);
        setActivities(statsRes.data?.activities || []);
        setLowStockProducts(statsRes.data?.low_stock_products || []);
      } else {
        setDbConnected(false);
        loadMockData();
      }
    } catch (err) {
      if (err.message && (err.message.includes('401') || err.message.includes('Unauthorized'))) {
        console.warn("Unauthorized access. Logging out...");
        api.logout();
        setIsAuthenticated(false);
      } else {
        console.warn("Failed to reach PHP backend. Loading mock data.", err);
        setDbConnected(false);
        loadMockData();
      }
    } finally {
      setLoading(false);
    }
  };

  const loadMockData = () => {
    // Offline Mock Data
    const mockCompanies = [
      { id: 1, name: 'PRAN' },
      { id: 2, name: 'Square' },
      { id: 3, name: 'Akij Food & Beverage' }
    ];
    setCompanies(mockCompanies);

    const mockProducts = [
      { id: 1, name: 'PRAN Mango Juice 250ml', sku: 'PRN-MJUICE-250', company_id: 1, company_name: 'PRAN', stock_level: 500, min_stock: 50, unit_price: 25.00 },
      { id: 2, name: 'Square Toiletries Radhuni Masala', sku: 'SQR-RDN-MSL', company_id: 2, company_name: 'Square', stock_level: 150, min_stock: 20, unit_price: 60.00 }
    ];
    setProducts(mockProducts);

    setTransactions([]);
    
    setStats({
      total_products: 2,
      low_stock_count: 0,
      total_stock_value: 21500,
      sales_today: 0,
      total_companies: 3
    });

    setLowStockProducts([]);
    setActivities([
      { id: 1, user_name: 'Demo System', action: 'Running in demo mode.', timestamp: new Date().toISOString() }
    ]);
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshData();
    }
  }, [isAuthenticated]);

  const handleCreateCompany = async (companyData) => {
    if (dbConnected) {
      await api.createCompany(companyData);
      await refreshData();
    } else {
      alert("Offline Mode: Please connect to the database.");
    }
  };

  const handleCreateProduct = async (productData) => {
    if (dbConnected) {
      try {
        let finalData = { ...productData };
        if (productData.imageFile) {
          const uploadRes = await api.uploadImage(productData.imageFile);
          finalData.image = uploadRes.data.image_path;
          delete finalData.imageFile;
        }
        await api.createProduct(finalData);
        await refreshData();
      } catch (err) {
        alert("Error cataloging product: " + err.message);
      }
    } else {
      alert("Offline Mode: Please connect to the database.");
    }
  };

  const handleUpdateProduct = async (productData) => {
    if (dbConnected) {
      try {
        let finalData = { ...productData };
        if (productData.imageFile) {
          const uploadRes = await api.uploadImage(productData.imageFile);
          finalData.image = uploadRes.data.image_path;
          delete finalData.imageFile;
        }
        await api.updateProduct(finalData);
        await refreshData();
      } catch (err) {
        alert("Error updating product: " + err.message);
      }
    }
  };

  const handleDeleteProduct = async (id) => {
    if (dbConnected) {
      try {
        await api.deleteProduct(id);
        await refreshData();
      } catch (err) {
        alert("Error deleting product: " + err.message);
      }
    }
  };

  const handleCreateTransaction = async (txData) => {
    if (dbConnected) {
      try {
        await api.createTransaction(txData);
        await refreshData();
      } catch (err) {
        alert("Transaction Error: " + err.message);
      }
    } else {
      alert("Offline Mode: Please connect to the database.");
    }
  };

  const renderActiveView = () => {
    if (loading) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
          <div className="spin" style={{ width: '40px', height: '40px', border: '4px solid rgba(255,255,255,0.1)', borderTopColor: '#3B82F6', borderRadius: '50%' }} />
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            stats={stats} 
            activities={activities} 
            lowStockProducts={lowStockProducts}
            setActiveTab={setActiveTab}
            companies={companies}
            products={products}
            transactions={transactions}
            onAddSale={handleCreateTransaction}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            setSelectedCompanyId={setSelectedCompanyId}
            setGlobalSearchTerm={setGlobalSearchTerm}
          />
        );
      case 'company-products':
        return (
          <CompanyProductsView 
            companyId={selectedCompanyId}
            companies={companies}
            products={products}
            transactions={transactions}
            onAddSale={handleCreateTransaction}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            setActiveTab={setActiveTab}
            setSelectedCompanyId={setSelectedCompanyId}
            globalSearchTerm={globalSearchTerm}
            setGlobalSearchTerm={setGlobalSearchTerm}
          />
        );
      case 'companies':
        return (
          <CompaniesView 
            companies={companies} 
            products={products}
            onCreateCompany={handleCreateCompany}
            onUploadImage={api.uploadImage}
            refreshData={refreshData}
            setActiveTab={setActiveTab}
            setSelectedCompanyId={setSelectedCompanyId}
          />
        );
      case 'inventory':
        return (
          <Inventory 
            products={products}
            companies={companies}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        );
      case 'daily-sales':
        return (
          <DailySales 
            products={products}
            transactions={transactions}
            onAddSale={handleCreateTransaction}
            dbConnected={dbConnected}
          />
        );
      case 'stock':
        return (
          <Stock 
            dbConnected={dbConnected}
            products={products}
            companies={companies}
            transactions={transactions}
            onAddTransaction={handleCreateTransaction}
          />
        );
      case 'reports':
        return (
          <Reports companies={companies} dbConnected={dbConnected} />
        );
      case 'expenses':
        return (
          <Expenses dbConnected={dbConnected} />
        );
      case 'settings':
        return (
          <Settings 
            onLogout={() => {
              api.logout();
              setIsAuthenticated(false);
            }} 
          />
        );
      case 'db-status':
        return (
          <DbStatus 
            dbConnected={dbConnected} 
            onTestConnection={api.testConnection}
            onSetupDatabase={api.setupDatabase}
          />
        );
      default:
        return <div>View not found.</div>;
    }
  };

  if (!isAuthenticated) {
    return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="app-container">
      <div className="mobile-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="sidebar-logo" style={{ width: '30px', height: '30px', borderRadius: '8px', fontSize: '1rem' }}>W</div>
          <span className="sidebar-title" style={{ fontSize: '1rem' }}>Wholesale Dealership</span>
        </div>
        <button 
          onClick={() => setMenuOpen(!menuOpen)}
          style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}
        >
          <Menu size={24} />
        </button>
      </div>

      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        dbConnected={dbConnected} 
        isOpen={menuOpen}
        setIsOpen={setMenuOpen}
        onCollapsedChange={setSidebarCollapsed}
      />

      <main className={`main-content${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
        {!dbConnected && !loading && (
          <div 
            onClick={() => setActiveTab('db-status')}
            style={{ 
              backgroundColor: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.2)',
              borderRadius: '10px', color: '#F59E0B', padding: '0.85rem 1.25rem', marginBottom: '2rem',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer',
              fontSize: '0.85rem', fontWeight: 500, transition: 'var(--transition-smooth)'
            }}
          >
            <span>⚠️ Running in Demo Mode (Offline). Click here to connect your local PHP/MySQL server.</span>
            <span style={{ textDecoration: 'underline', fontWeight: 600 }}>Configure API ↗</span>
          </div>
        )}

        {renderActiveView()}
      </main>
    </div>
  );
}
