import React, { useState, useEffect, useRef } from 'react';
import { Calendar, FileBarChart, Banknote, Activity, Truck, CreditCard, HelpCircle } from 'lucide-react';
import { api } from '../utils/api';

const categoryIcons = {
  'SR Commission': <Activity size={16} />,
  'DSR': <Truck size={16} />,
  'Baki / Dues': <CreditCard size={16} />,
  'Others': <HelpCircle size={16} />
};

export default function Expenses({ dbConnected }) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenseData, setExpenseData] = useState({});
  const [loading, setLoading] = useState(false);
  const [savingCategory, setSavingCategory] = useState(null);
  
  const saveTimeoutRef = useRef({});
  const isMounted = useRef(true);

  const categories = ['SR Commission', 'DSR', 'Baki / Dues', 'Others'];

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const loadExpenses = async () => {
    if (!dbConnected) return;
    setLoading(true);
    try {
      const res = await api.getExpenses(date);
      if (!isMounted.current) return;
      const expensesArr = res.data?.expenses || [];
      const dataMap = {};
      expensesArr.forEach(exp => {
        dataMap[exp.category] = exp.amount;
      });
      setExpenseData(dataMap);
    } catch (e) {
      console.error('Failed to load expenses', e);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, [date, dbConnected]);

  const saveExpense = async (category, value) => {
    if (!dbConnected) return;
    
    const amount = parseFloat(value);
    if (isNaN(amount) && value !== '') return;
    
    if (isMounted.current) setSavingCategory(category);
    try {
      const finalAmount = (value === '' || amount === 0) ? 0 : amount;
      await api.createExpense({ date, category, amount: finalAmount, notes: '' });
    } catch (err) {
      console.error("Error saving expense:", err);
    } finally {
      if (isMounted.current) setSavingCategory(null);
    }
  };

  const handleInputChange = (category, value) => {
    setExpenseData(prev => ({
      ...prev,
      [category]: value
    }));

    // Auto-save debounce
    if (saveTimeoutRef.current[category]) {
      clearTimeout(saveTimeoutRef.current[category]);
    }
    saveTimeoutRef.current[category] = setTimeout(() => {
      saveExpense(category, value);
    }, 600);
  };

  const handleInputBlur = (category, value) => {
    if (saveTimeoutRef.current[category]) {
      clearTimeout(saveTimeoutRef.current[category]);
    }
    saveExpense(category, value);
  };

  // Auto-calculate total from local state so it updates instantly as user types
  const displayTotal = categories.reduce((sum, cat) => {
    const val = parseFloat(expenseData[cat]);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  return (
    <div style={{ animation: 'modalFadeIn 0.4s ease-out', width: '100%', paddingBottom: '2rem' }}>
      <style>{`
        .no-spinners::-webkit-inner-spin-button, 
        .no-spinners::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
        .no-spinners {
          -moz-appearance: textfield;
        }
      `}</style>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #6366f1, #4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(99,102,241,0.3)' }}>
              <FileBarChart size={22} color="#fff" />
            </div>
            <h1 style={{ margin: 0, fontSize: '1.8rem', color: '#f8fafc', fontWeight: 700, letterSpacing: '-0.02em' }}>Daily Expenses</h1>
          </div>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.95rem' }}>Track and manage your daily operational costs.</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(15,23,42,0.6)', padding: '0.4rem', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <div style={{ padding: '0 0.5rem' }}><Calendar size={18} color="#818cf8" /></div>
          <input 
            type="date" 
            value={date} 
            onChange={e => setDate(e.target.value)}
            style={{ height: 38, padding: '0 0.75rem', borderRadius: 8, background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid rgba(255,255,255,0.05)', fontSize: '0.9rem', outline: 'none', cursor: 'pointer', transition: 'all 0.2s' }}
            onFocus={e => e.target.style.borderColor = 'rgba(129,140,248,0.5)'}
            onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.05)'}
          />
        </div>
      </div>

      {/* Expense Grid Table */}
      <div style={{ background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
            <thead>
              <tr>
                <th style={{ padding: '1.5rem 1rem', textAlign: 'center', background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(79,70,229,0.05))', borderBottom: '1px solid rgba(255,255,255,0.06)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
                  <span style={{ color: '#818cf8', fontSize: '0.9rem', textTransform: 'capitalize', letterSpacing: '0.05em', fontWeight: 800 }}>Expense Dept</span>
                </th>
                {categories.map(cat => (
                  <th key={cat} style={{ padding: '1.5rem 1rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(99,102,241,0.1)', color: '#818cf8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {categoryIcons[cat]}
                      </div>
                      <span style={{ color: '#cbd5e1', fontSize: '0.85rem', textTransform: 'capitalize', letterSpacing: '0.05em', fontWeight: 600 }}>{cat}</span>
                    </div>
                  </th>
                ))}
                <th style={{ padding: '1.5rem 1rem', textAlign: 'center', background: 'rgba(244,63,94,0.05)', borderBottom: '1px solid rgba(244,63,94,0.1)', borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(244,63,94,0.1)', color: '#fb7185', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Banknote size={18} />
                    </div>
                    <span style={{ color: '#fb7185', fontSize: '0.85rem', textTransform: 'capitalize', letterSpacing: '0.05em', fontWeight: 800 }}>Total (৳)</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={categories.length + 2} style={{ textAlign: 'center', padding: '4rem', color: '#64748b' }}>
                    <div className="spin" style={{ width: 24, height: 24, border: '2px solid rgba(129,140,248,0.2)', borderTopColor: '#818cf8', borderRadius: '50%', margin: '0 auto 1rem' }} />
                    Loading expenses...
                  </td>
                </tr>
              ) : (
                <tr>
                  {/* Row Title */}
                  <td style={{ padding: '1.5rem 1.5rem', background: 'rgba(255,255,255,0.01)', borderRight: '1px solid rgba(255,255,255,0.06)', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                    <span style={{ color: '#f8fafc', fontSize: '1.05rem', fontWeight: 600, letterSpacing: '0.02em' }}>Expense Amount</span>
                  </td>

                  {/* Input Fields */}
                  {categories.map((cat, idx) => {
                    const val = expenseData[cat] !== undefined ? expenseData[cat] : '';
                    const displayVal = val === 0 ? '' : val;
                    const isSaving = savingCategory === cat;

                    return (
                      <td key={cat} style={{ padding: '1.5rem 1rem', borderRight: '1px solid rgba(255,255,255,0.03)', verticalAlign: 'middle' }}>
                        <div style={{ position: 'relative' }}>
                          <input
                            id={`expense-input-${idx}`}
                            className="no-spinners"
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={displayVal}
                            onChange={e => handleInputChange(cat, e.target.value)}
                            onBlur={e => handleInputBlur(cat, e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                // Move to next input, but if it's the last input, just blur.
                                if (idx < categories.length - 1) {
                                  const nextInput = document.getElementById(`expense-input-${idx + 1}`);
                                  if (nextInput) nextInput.focus();
                                } else {
                                  e.target.blur();
                                }
                              }
                            }}
                            style={{
                              width: '100%', height: 48, padding: '0', borderRadius: 10, textAlign: 'center',
                              background: 'rgba(15,23,42,0.8)', color: '#fff', border: '1px solid rgba(255,255,255,0.08)',
                              outline: 'none', fontSize: '1.15rem', fontWeight: 500, transition: 'all 0.2s',
                              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)'
                            }}
                            onFocus={e => {
                              e.target.style.borderColor = '#818cf8';
                              e.target.style.background = 'rgba(30,41,59,0.8)';
                            }}
                            onBlur={e => {
                              e.target.style.borderColor = 'rgba(255,255,255,0.08)';
                              e.target.style.background = 'rgba(15,23,42,0.8)';
                              handleInputBlur(cat, e.target.value);
                            }}
                          />
                          {isSaving && (
                            <div style={{ position: 'absolute', top: -6, right: -6, width: 12, height: 12, background: '#1e293b', borderRadius: '50%', padding: 2 }}>
                              <div style={{ width: '100%', height: '100%', border: '2px solid rgba(99,102,241,0.2)', borderTopColor: '#818cf8', borderRadius: '50%' }} className="spin" />
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                  <td style={{ padding: '1.5rem 1rem', textAlign: 'center', background: 'rgba(244,63,94,0.03)', verticalAlign: 'middle', borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ fontWeight: 800, color: '#f43f5e', fontSize: '1.4rem', textShadow: '0 2px 10px rgba(244,63,94,0.2)' }}>
                      {displayTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
