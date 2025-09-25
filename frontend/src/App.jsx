import { useEffect, useState } from 'react';

const API_URL = 'http://127.0.0.1:5050/api';

function App() {
  const userName = 'Griffin';

  function getGreeting() {
    const hour = new Date().getHours();
    if (hour <12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
}
  const [bets, setBets] = useState([]);
  const [form, setForm] = useState({
    date: '',
    description: '',
    odds: '',
    wager: '',
    result: 'pending',
  });
  const [editId, setEditId] = useState(null);
  const [summary, setSummary] = useState({
    wins: 0,
    losses: 0,
    pending: 0,
    total_profit: 0,
  });

  useEffect(() => {
    fetchBets();
    fetchSummary();

    // Add hover effect for purple buttons
    const style = document.createElement('style');
    style.innerHTML = `
      button:hover {
        background-color: #c084fc !important;
      }
    `;
    document.head.appendChild(style);
  }, []);

  function fetchBets() {
    fetch(`${API_URL}/bets`)
      .then((res) => res.json())
      .then((data) => {
        const sorted = data.sort((a, b) => new Date(b.date) - new Date(a.date));
        setBets(sorted);
      })
      .catch((err) => console.error('Failed to fetch bets:', err));
  }

  function fetchSummary() {
    fetch(`${API_URL}/summary`)
      .then((res) => res.json())
      .then(setSummary)
      .catch((err) => console.error('Failed to fetch summary:', err));
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const newBet = {
      ...form,
      odds: parseInt(form.odds),
      wager: parseFloat(form.wager),
    };

    const method = editId ? 'PUT' : 'POST';
    const url = editId ? `${API_URL}/bets/${editId}` : `${API_URL}/bets`;

    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newBet),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to save bet');
        return res.json();
      })
      .then(() => {
        setForm({
          date: '',
          description: '',
          odds: '',
          wager: '',
          result: 'pending',
        });
        setEditId(null);
        fetchBets();
        fetchSummary();
      })
      .catch((err) => console.error(err.message));
  }

  function handleEdit(bet) {
    setForm({
      date: bet.date,
      description: bet.description,
      odds: bet.odds,
      wager: bet.wager,
      result: bet.result,
    });
    setEditId(bet.id);
  }

  function handleDelete(id) {
    if (!window.confirm('Are you sure you want to delete this bet?')) return;

    fetch(`${API_URL}/bets/${id}`, { method: 'DELETE' })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to delete bet');
        return res.json();
      })
      .then(() => {
        fetchBets();
        fetchSummary();
      })
      .catch((err) => console.error(err.message));
  }

  // Format YYYY-MM-DD -> MM/DD
  function formatDate(dateStr) {
    const [year, month, day] = dateStr.split('-');
    return `${month}/${day}`;
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '900px', margin: 'auto' }}>
      <h2 style={{ textAlign: 'center '}}>{getGreeting()}, {userName}</h2>
      <h1 style={{ textAlign: 'center' }}>ruta</h1>

      {/* Form */}
      <h2>{editId ? 'Edit Bet' : '2025 College Football Bets'}</h2>
      <form onSubmit={handleSubmit} style={{ marginBottom: '2rem' }}>
        <input
          type="date"
          name="date"
          value={form.date}
          onChange={handleInputChange}
          required
        />
        <input
          type="text"
          name="description"
          placeholder="Bet info"
          value={form.description}
          onChange={handleInputChange}
          required
        />
        <input
          type="number"
          name="odds"
          placeholder="Odds (-110)"
          value={form.odds}
          onChange={handleInputChange}
          required
        />
        <input
          type="number"
          name="wager"
          placeholder="Wager"
          value={form.wager}
          onChange={handleInputChange}
          required
        />
        <select name="result" value={form.result} onChange={handleInputChange}>
          <option value="pending">Pending</option>
          <option value="win">Win</option>
          <option value="loss">Loss</option>
        </select>

        <button
          type="submit"
          style={{
            marginLeft: '10px',
            backgroundColor: '#d8b4fe',
            border: 'none',
            padding: '6px 12px',
            cursor: 'pointer',
            borderRadius: '4px',
          }}
        >
          {editId ? 'Update Bet' : 'Add Bet'}
        </button>

        {editId && (
          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setForm({
                date: '',
                description: '',
                odds: '',
                wager: '',
                result: 'pending',
              });
            }}
            style={{
              marginLeft: '10px',
              backgroundColor: '#d8b4fe',
              border: 'none',
              padding: '6px 12px',
              cursor: 'pointer',
              borderRadius: '4px',
            }}
          >
            Cancel
          </button>
        )}
      </form>

      {/* Summary */}
      <div style={{ marginBottom: '2rem' }}>
  <h3>Summary</h3>
  <p>Total Bets: {summary.wins + summary.losses + summary.pending}</p>
  <p>Wins: {summary.wins}</p>
  <p>Losses: {summary.losses}</p>
  <p>Pending: {summary.pending}</p>
  <p>
    Win Percentage:{' '}
    {summary.wins + summary.losses > 0
      ? ((summary.wins / (summary.wins + summary.losses)) * 100).toFixed(1) + '%'
      : 'N/A'}
  </p>
  <p>
    Total Profit:{' '}
    <strong style={{ color: summary.total_profit >= 0 ? 'green' : 'red' }}>
      ${summary.total_profit.toFixed(2)}
    </strong>
  </p>
</div>


      {/* Bets Table */}
      {bets.length === 0 ? (
        <p>No bets found.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table border="1" cellPadding="8" style={{ width: '100%', minWidth: '600px' }}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Odds</th>
                <th>Wager</th>
                <th>Result</th>
                <th>Returned</th>
                <th>Profit</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bets.map((bet) => (
                <tr key={bet.id}>
                  <td>{formatDate(bet.date)}</td>
                  <td>{bet.description}</td>
                  <td>{bet.odds}</td>
                  <td>${bet.wager.toFixed(2)}</td>
                  <td>{bet.result}</td>
                  <td>
                    {typeof bet.returned === 'number'
                      ? `$${bet.returned.toFixed(2)}`
                      : 'N/A'}
                  </td>
                  <td>
                    {typeof bet.profit === 'number' ? (
                      <span style={{ color: bet.profit >= 0 ? 'green' : 'red' }}>
                        ${bet.profit.toFixed(2)}
                      </span>
                    ) : (
                      'N/A'
                    )}
                  </td>
                  <td>
                    <button
                      onClick={() => handleEdit(bet)}
                      style={{
                        backgroundColor: '#d8b4fe',
                        border: 'none',
                        padding: '4px 8px',
                        cursor: 'pointer',
                        borderRadius: '4px',
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(bet.id)}
                      style={{
                        marginLeft: '5px',
                        backgroundColor: '#d8b4fe',
                        border: 'none',
                        padding: '4px 8px',
                        cursor: 'pointer',
                        borderRadius: '4px',
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default App;
