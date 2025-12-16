import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

const API_BASE = 'http://localhost:4000'

export default function Dataset() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [variants, setVariants] = useState({ V1: true, V2: false })
  const [profiles, setProfiles] = useState({ P1: true, P2: true, P3: false })
  const [creating, setCreating] = useState(false)
  const [success, setSuccess] = useState('')

  const toggle = (obj, key) => ({ ...obj, [key]: !obj[key] })

  async function load() {
    try {
      const r = await axios.get(`${API_BASE}/dataset/videos`)
      setItems(r.data)
      setLoading(false)
    } catch (e) {
      setError('Failed to load dataset')
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function createTasks() {
    setError('')
    setSuccess('')
    if (!selected) { setError('Select a video first'); return }
    const vv = Object.keys(variants).filter(k => variants[k])
    const pp = Object.keys(profiles).filter(k => profiles[k])
    if (vv.length === 0 || pp.length === 0) { setError('Select at least one variant and profile'); return }
    setCreating(true)
    try {
      await axios.post(`${API_BASE}/dataset/videos`, {
        filename: selected.filename,
        variants: vv.join(','),
        profiles: pp.join(',')
      })
      setSuccess('Tasks created successfully! Redirecting...')
      setTimeout(() => navigate('/main'), 1500)
    } catch (e) {
      setError('Failed to create tasks')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="container">
      <div className="flex-between mb-3">
        <div>
          <h1 className="page-title">Dataset Browser</h1>
          <p className="page-subtitle">Select from pre-loaded videos for processing</p>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
          ← Back to Dashboard
        </button>
      </div>

      {error && <div className="error">⚠️ {error}</div>}
      {success && <div className="success-msg">✅ {success}</div>}

      <div className="dashboard-grid">
        {/* Video List */}
        <div className="card animate-slideUp">
          <h3 className="card-title">📁 Available Videos</h3>

          {loading && (
            <div className="text-center muted" style={{ padding: 40 }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
              Loading dataset...
            </div>
          )}

          {!loading && items.length === 0 && (
            <div className="text-center muted" style={{ padding: 40 }}>
              <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>📂</div>
              <div style={{ marginBottom: 8 }}>No videos in dataset</div>
              <div style={{ fontSize: '0.85rem' }}>Add videos to the dataset folder to see them here</div>
            </div>
          )}

          <div style={{ maxHeight: 500, overflowY: 'auto' }}>
            {items.map(it => (
              <div
                key={it.filename}
                className={`task-row ${selected && selected.filename === it.filename ? 'processing' : ''}`}
                onClick={() => setSelected(it)}
                style={{ cursor: 'pointer' }}
              >
                <div style={{ fontSize: 24 }}>🎬</div>
                <div style={{ flex: 1 }}>
                  <div className="task-title">
                    {it.filename.length > 35 ? it.filename.substring(0, 35) + '...' : it.filename}
                  </div>
                  <div className="muted">{(it.size / 1024 / 1024).toFixed(2)} MB</div>
                </div>
                {selected && selected.filename === it.filename && (
                  <div className="badge badge-success">Selected</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Configuration Panel */}
        <div className="animate-slideUp">
          <div className="card card-glow">
            <h3 className="card-title">⚙️ Processing Options</h3>

            {selected ? (
              <div className="mb-3" style={{ padding: 16, background: 'rgba(124, 58, 237, 0.1)', borderRadius: 12 }}>
                <div className="muted" style={{ marginBottom: 4 }}>Selected Video</div>
                <div style={{ fontWeight: 600 }}>🎬 {selected.filename}</div>
                <div className="muted">{(selected.size / 1024 / 1024).toFixed(2)} MB</div>
              </div>
            ) : (
              <div className="mb-3" style={{ padding: 16, background: 'var(--glass-bg)', borderRadius: 12, textAlign: 'center' }}>
                <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.5 }}>👈</div>
                <div className="muted">Select a video from the list</div>
              </div>
            )}

            <div className="mb-3">
              <div className="muted mb-2">🎯 Output Variants</div>
              <label className="check">
                <input type="checkbox" checked={variants.V1} onChange={() => setVariants(toggle(variants, 'V1'))} />
                <span>V1 - MP4/H.264/AAC</span>
              </label>
              <label className="check">
                <input type="checkbox" checked={variants.V2} onChange={() => setVariants(toggle(variants, 'V2'))} />
                <span>V2 - WebM/VP9/Opus</span>
              </label>
            </div>

            <div className="mb-3">
              <div className="muted mb-2">📐 Quality Profiles</div>
              <label className="check">
                <input type="checkbox" checked={profiles.P1} onChange={() => setProfiles(toggle(profiles, 'P1'))} />
                <span>P1 - 480p (~1Mbps)</span>
              </label>
              <label className="check">
                <input type="checkbox" checked={profiles.P2} onChange={() => setProfiles(toggle(profiles, 'P2'))} />
                <span>P2 - 720p (~2.5Mbps)</span>
              </label>
              <label className="check">
                <input type="checkbox" checked={profiles.P3} onChange={() => setProfiles(toggle(profiles, 'P3'))} />
                <span>P3 - 1080p (~5Mbps)</span>
              </label>
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={creating || !selected}
              onClick={createTasks}
            >
              {creating ? '⏳ Creating Tasks...' : '🚀 Create Processing Tasks'}
            </button>
          </div>

          <div className="card">
            <h3 className="card-title">💡 Tips</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="flex gap-1">
                <span>📊</span>
                <span className="muted">Select multiple profiles for different quality outputs</span>
              </div>
              <div className="flex gap-1">
                <span>⚡</span>
                <span className="muted">V1 (MP4) is best for compatibility</span>
              </div>
              <div className="flex gap-1">
                <span>🌐</span>
                <span className="muted">V2 (WebM) is best for web streaming</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
