import { useState } from 'react';
import './index.css';

function App() {
  const [input, setInput] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Parse input: comma-separated or JSON array
      let data;
      try {
        data = JSON.parse(input);
        if (!Array.isArray(data)) {
          throw new Error('Not an array');
        }
      } catch (e) {
        // Try comma-separated
        data = input.split(',').map(s => s.trim()).filter(s => s !== '');
      }

      if (data.length === 0) {
        throw new Error('Please provide some nodes');
      }

      const response = await fetch('http://localhost:5000/bfhl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'API request failed');
      }

      const resData = await response.json();
      setResults(resData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderTree = (subtree, node) => {
    const children = Object.keys(subtree || {});
    return (
      <div key={node} className="tree-node-container">
        <span className="badge badge-blue">{node}</span>
        {children.length > 0 && (
          <div className="tree-children">
            {children.map(child => (
              <div key={child} className="tree-node">
                {renderTree(subtree[child], child)}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="container">
      <header>
        <h1>SRM Hierarchy Processor</h1>
      </header>

      <main>
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="nodes">Input Nodes (e.g., A-&gt;B, B-&gt;D or ["A-&gt;B", "B-&gt;D"])</label>
              <textarea
                id="nodes"
                placeholder='["A->B", "A->C", "B->D"]'
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </div>
            {error && <div className="error-message">{error}</div>}
            <button type="submit" disabled={loading}>
              {loading ? 'Processing...' : 'Process Hierarchy'}
            </button>
          </form>
        </div>

        {results && (
          <div className="results-grid">
            <div className="left-col">
              <div className="card">
                <h2 className="section-title">Hierarchies</h2>
                {results.hierarchies.length === 0 ? (
                  <p style={{ color: '#64748b', fontSize: '0.875rem' }}>No groups found to build hierarchies.</p>
                ) : (
                  results.hierarchies.map((h, i) => (
                    <div key={i} style={{ marginBottom: '2rem' }}>
                      <div style={{ marginBottom: '0.5rem' }}>
                        <span className="badge badge-gray">Root: {h.root}</span>
                        {h.has_cycle && <span className="badge badge-red">Cycle Detected</span>}
                        {h.depth && <span className="badge badge-blue">Depth: {h.depth}</span>}
                      </div>
                      {h.has_cycle ? (
                        <p style={{ fontSize: '0.8125rem', color: '#64748b', fontStyle: 'italic', marginTop: '0.5rem' }}>
                          This group contains a cycle — no valid tree can be built.
                        </p>
                      ) : (
                        <div className="tree-view" style={{ padding: '1rem', background: '#f8fafc', borderRadius: '6px' }}>
                          {renderTree(h.tree[h.root], h.root)}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="right-col">
              <div className="card">
                <h2 className="section-title">Summary</h2>
                <div className="summary-item">
                  <span>Total Trees</span>
                  <span className="summary-value">{results.summary.total_trees}</span>
                </div>
                <div className="summary-item">
                  <span>Total Cycles</span>
                  <span className="summary-value">{results.summary.total_cycles}</span>
                </div>
                <div className="summary-item">
                  <span>Largest Tree Root</span>
                  <span className="summary-value">{results.summary.largest_tree_root || 'N/A'}</span>
                </div>
              </div>

              <div className="card">
                <h2 className="section-title">Validation</h2>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.75rem' }}>Invalid Entries</label>
                  {results.invalid_entries.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {results.invalid_entries.map((e, i) => (
                        <span key={i} className="badge badge-red">{e}</span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>None</p>
                  )}
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem' }}>Duplicate Edges</label>
                  {results.duplicate_edges.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {results.duplicate_edges.map((e, i) => (
                        <span key={i} className="badge badge-gray">{e}</span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ fontSize: '0.8125rem', color: '#94a3b8' }}>None</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer style={{ marginTop: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.75rem' }}>
        <p>User ID: {results?.user_id || '---'}</p>
        <p>Email: {results?.email_id || '---'}</p>
        <p>Roll: {results?.college_roll_number || '---'}</p>
      </footer>
    </div>
  );
}

export default App;
