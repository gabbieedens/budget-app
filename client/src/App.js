import React, { useState, useEffect } from 'react';
import './App.css';

function calculatePayoff(balance, monthlyPayment, apr) {
  if (balance <= 0 || monthlyPayment <= 0) return { months: 0, totalInterest: 0, payoffDate: null };

  const monthlyRate = apr / 12 / 100;

  if (monthlyRate === 0) {
    const months = Math.ceil(balance / monthlyPayment);
    return {
      months,
      totalInterest: 0,
      payoffDate: getPayoffDate(months),
    };
  }

  const interestPerMonth = balance * monthlyRate;
  if (monthlyPayment <= interestPerMonth) {
    return { months: Infinity, totalInterest: Infinity, payoffDate: null };
  }

  const months = Math.ceil(
    -Math.log(1 - (balance * monthlyRate) / monthlyPayment) /
    Math.log(1 + monthlyRate)
  );
  const totalPaid = months * monthlyPayment;
  const totalInterest = totalPaid - balance;

  return {
    months,
    totalInterest: Math.max(0, totalInterest),
    payoffDate: getPayoffDate(months),
  };
}

function getPayoffDate(months) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date;
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatDate(date) {
  if (!date) return 'Never';
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
}

function App() {
  const [debts, setDebts] = useState([]);
  const [form, setForm] = useState({ name: '', totalBalance: '', monthlyPayment: '', apr: '' });
  const [editingId, setEditingId] = useState(null);
  const [customPayments, setCustomPayments] = useState({});

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');

  // What-if calculator state
  const [calcDebtId, setCalcDebtId] = useState('');
  const [calcPayment, setCalcPayment] = useState('');

  useEffect(() => {
    fetchDebts();
  }, []);

  useEffect(() => {
    document.body.className = darkMode ? 'dark' : '';
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const fetchDebts = async () => {
    try {
      const response = await fetch('/api/debts');
      const data = await response.json();
      setDebts(data);
    } catch (error) {
      console.error('Error fetching debts:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        const response = await fetch(`/api/debts/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const updated = await response.json();
        setDebts(debts.map(d => d.id === editingId ? updated : d));
        setEditingId(null);
      } else {
        const response = await fetch('/api/debts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const newDebt = await response.json();
        setDebts([...debts, newDebt]);
      }
      setForm({ name: '', totalBalance: '', monthlyPayment: '', apr: '' });
    } catch (error) {
      console.error('Error saving debt:', error);
    }
  };

  const startEdit = (debt) => {
    setEditingId(debt.id);
    setForm({
      name: debt.name,
      totalBalance: String(debt.totalBalance),
      monthlyPayment: String(debt.monthlyPayment),
      apr: String(debt.apr),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ name: '', totalBalance: '', monthlyPayment: '', apr: '' });
  };

  const deleteDebt = async (id) => {
    try {
      await fetch(`/api/debts/${id}`, { method: 'DELETE' });
      setDebts(debts.filter(d => d.id !== id));
    } catch (error) {
      console.error('Error deleting debt:', error);
    }
  };

  // Dashboard totals
  const totalDebt = debts.reduce((sum, d) => sum + d.totalBalance, 0);
  const totalMonthly = debts.reduce((sum, d) => sum + d.monthlyPayment, 0);
  const totalInterest = debts.reduce((sum, d) => {
    const { totalInterest } = calculatePayoff(d.totalBalance, d.monthlyPayment, d.apr);
    return sum + (totalInterest === Infinity ? 0 : totalInterest);
  }, 0);

  // What-if calculator
  const calcDebt = debts.find(d => d.id === calcDebtId);
  const calcCurrent = calcDebt ? calculatePayoff(calcDebt.totalBalance, calcDebt.monthlyPayment, calcDebt.apr) : null;
  const calcAdjusted = calcDebt && calcPayment ? calculatePayoff(calcDebt.totalBalance, parseFloat(calcPayment), calcDebt.apr) : null;

  return (
    <div className="app">
      <div className="header">
        <div className="title-block">
          <h1>Debt Tracker</h1>
          <p className="subtitle">Take control of your finances.</p>
        </div>
        <button className="btn-toggle-dark" onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? 'Light Mode' : 'Dark Mode'}
        </button>
      </div>

      {/* Dashboard */}
      <div className="dashboard">
        <div className="card">
          <h3>Total Debt</h3>
          <p className="amount debt">{formatCurrency(totalDebt)}</p>
        </div>
        <div className="card">
          <h3>Monthly Payments</h3>
          <p className="amount">{formatCurrency(totalMonthly)}</p>
        </div>
        <div className="card">
          <h3>Total Interest</h3>
          <p className="amount interest">{formatCurrency(totalInterest)}</p>
        </div>
      </div>

      {/* Debt Table */}
      {debts.length > 0 && (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Balance</th>
                <th>Monthly Minimum Payment</th>
                <th>APR %</th>
                <th>Months Left</th>
                <th>Payoff Date</th>
                <th>Total Interest</th>
                <th>Custom Payment</th>
                <th>Custom Payoff Date</th>
                <th>Interest Saved</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {debts.map((debt) => {
                const payoff = calculatePayoff(debt.totalBalance, debt.monthlyPayment, debt.apr);
                const customAmt = customPayments[debt.id];
                const customNum = parseFloat(customAmt);
                const hasCustom = customAmt && customNum > debt.monthlyPayment;
                const customPayoff = hasCustom ? calculatePayoff(debt.totalBalance, customNum, debt.apr) : null;
                const interestSaved = hasCustom && payoff.totalInterest !== Infinity && customPayoff.totalInterest !== Infinity
                  ? payoff.totalInterest - customPayoff.totalInterest
                  : null;
                return (
                  <tr key={debt.id}>
                    <td>{debt.name}</td>
                    <td>{formatCurrency(debt.totalBalance)}</td>
                    <td>{formatCurrency(debt.monthlyPayment)}</td>
                    <td>{debt.apr}%</td>
                    <td>{payoff.months === Infinity ? 'Never' : payoff.months}</td>
                    <td>{payoff.months === Infinity ? 'Never' : formatDate(payoff.payoffDate)}</td>
                    <td>{payoff.totalInterest === Infinity ? 'N/A' : formatCurrency(payoff.totalInterest)}</td>
                    <td>
                      <input
                        type="number"
                        className="custom-payment-input"
                        placeholder="$0.00"
                        value={customPayments[debt.id] || ''}
                        onChange={(e) => setCustomPayments({ ...customPayments, [debt.id]: e.target.value })}
                        step="0.01"
                        min="0"
                      />
                    </td>
                    <td>{hasCustom ? (customPayoff.months === Infinity ? 'Never' : formatDate(customPayoff.payoffDate)) : '—'}</td>
                    <td>{interestSaved !== null ? <span className="savings-positive">{formatCurrency(interestSaved)}</span> : '—'}</td>
                    <td className="actions">
                      <button className="btn-edit" onClick={() => startEdit(debt)}>Edit</button>
                      <button className="btn-delete" onClick={() => deleteDebt(debt.id)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Form */}
      <form onSubmit={handleSubmit} className="debt-form">
        <h3>{editingId ? 'Edit Debt' : 'Add New Debt'}</h3>
        <div className="form-row">
          <input
            type="text"
            placeholder="Name (e.g. Chase Visa)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Balance Owed"
            value={form.totalBalance}
            onChange={(e) => setForm({ ...form, totalBalance: e.target.value })}
            step="0.01"
            min="0"
            required
          />
          <input
            type="number"
            placeholder="Monthly Minimum Payment"
            value={form.monthlyPayment}
            onChange={(e) => setForm({ ...form, monthlyPayment: e.target.value })}
            step="0.01"
            min="0"
            required
          />
          <input
            type="number"
            placeholder="APR %"
            value={form.apr}
            onChange={(e) => setForm({ ...form, apr: e.target.value })}
            step="0.01"
            min="0"
            required
          />
        </div>
        <div className="form-actions">
          <button type="submit">{editingId ? 'Save Changes' : 'Add Debt'}</button>
          {editingId && <button type="button" onClick={cancelEdit} className="btn-cancel">Cancel</button>}
        </div>
      </form>

      {/* What-If Calculator */}
      <div className="calculator">
        <h3>What-If Calculator</h3>
        <p className="calc-description">See how different payment amounts affect your payoff timeline.</p>
        <div className="calc-controls">
          <select
            value={calcDebtId}
            onChange={(e) => {
              setCalcDebtId(e.target.value);
              const d = debts.find(d => d.id === e.target.value);
              if (d) setCalcPayment(String(d.monthlyPayment));
            }}
          >
            <option value="">Select a debt...</option>
            {debts.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          {calcDebt && (
            <div className="calc-input">
              <label>Adjusted Monthly Payment:</label>
              <input
                type="number"
                value={calcPayment}
                onChange={(e) => setCalcPayment(e.target.value)}
                step="0.01"
                min="0"
              />
            </div>
          )}
        </div>
        {calcDebt && calcCurrent && calcAdjusted && (
          <div className="calc-results">
            <div className="calc-column">
              <h4>Current Plan</h4>
              <p>Payment: {formatCurrency(calcDebt.monthlyPayment)}/mo</p>
              <p>Months: {calcCurrent.months === Infinity ? 'Never' : calcCurrent.months}</p>
              <p>Payoff: {calcCurrent.months === Infinity ? 'Never' : formatDate(calcCurrent.payoffDate)}</p>
              <p>Interest: {calcCurrent.totalInterest === Infinity ? 'N/A' : formatCurrency(calcCurrent.totalInterest)}</p>
            </div>
            <div className="calc-column adjusted">
              <h4>New Plan</h4>
              <p>Payment: {formatCurrency(parseFloat(calcPayment))}/mo</p>
              <p>Months: {calcAdjusted.months === Infinity ? 'Never' : calcAdjusted.months}</p>
              <p>Payoff: {calcAdjusted.months === Infinity ? 'Never' : formatDate(calcAdjusted.payoffDate)}</p>
              <p>Interest: {calcAdjusted.totalInterest === Infinity ? 'N/A' : formatCurrency(calcAdjusted.totalInterest)}</p>
            </div>
            {calcAdjusted.months !== Infinity && calcCurrent.months !== Infinity && (
              <div className="calc-savings">
                {calcAdjusted.months < calcCurrent.months ? (
                  <p className="savings-positive">
                    You'd pay off <strong>{calcCurrent.months - calcAdjusted.months} months faster</strong> and save <strong>{formatCurrency(calcCurrent.totalInterest - calcAdjusted.totalInterest)}</strong> in interest!
                  </p>
                ) : calcAdjusted.months > calcCurrent.months ? (
                  <p className="savings-negative">
                    This would take <strong>{calcAdjusted.months - calcCurrent.months} months longer</strong> and cost <strong>{formatCurrency(calcAdjusted.totalInterest - calcCurrent.totalInterest)}</strong> more in interest.
                  </p>
                ) : (
                  <p>Same payoff timeline as current.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
