import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'

const API_BASE = 'http://localhost:4000'

export default function Dashboard() {
  const navigate = useNavigate()
  const [recent, setRecent] = useState([])
  const [stats, setStats] = useState({
    totalVideos: 0,
    totalTasks: 0,
    completed: 0,
    processing: 0,
    queued: 0,
    failed: 0
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    try {
      const r = await axios.get(`${API_BASE}/videos`)
      const all = []
      let totalVideos = r.data.length
      let totalTasks = 0
      let completed = 0
      let processing = 0
      let queued = 0
      let failed = 0

      for (const item of r.data) {
        for (const t of item.tasks) {
          totalTasks++
          if (t.state === 'COMPLETED') completed++
          if (t.state === 'PROCESSING') processing++
          if (t.state === 'QUEUED') queued++
          if (t.state === 'FAILED') failed++

          const ts = Math.max(
            t.completed_at ? new Date(t.completed_at).getTime() : 0,
            t.processing_at ? new Date(t.processing_at).getTime() : 0,
            t.queued_at ? new Date(t.queued_at).getTime() : 0
          )
          all.push({
            id: t.id,
            video: item.video.original_filename,
            variant: t.variant,
            profile: t.profile,
            state: t.state,
            time: ts,
            download_url: t.download_url || null,
            error: t.error || ''
          })
        }
      }
      all.sort((a, b) => b.time - a.time)
      setRecent(all.slice(0, 8))
      setStats({ totalVideos, totalTasks, completed, processing, queued, failed })
      setLoading(false)
    } catch (e) {
      setError('Failed to load data')
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const id = setInterval(load, 3000)
    return () => clearInterval(id)
  }, [])

  const getTimeAgo = (timestamp) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000)
    if (seconds < 60) return 'Just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  const completionRate = stats.totalTasks > 0
    ? Math.round((stats.completed / stats.totalTasks) * 100)
    : 0

  return (
    <div className="container">
      {/* Hero Section */}
      <div className="hero animate-slideUp">
        <div className="hero-icon">🎬</div>
        <h1 className="hero-title">Video Processing Hub</h1>
        <p className="hero-sub">
          Transform your videos with multiple formats and quality profiles.
          Real-time processing with instant status updates.
        </p>
        <div className="hero-actions">
          <button className="btn btn-primary" onClick={() => navigate('/main')}>
            📤 Upload Video
          </button>
          <Link className="btn btn-accent" to="/batch">
            📦 Batch Upload
          </Link>
          <Link className="btn btn-ghost" to="/dataset">
            📁 Browse Dataset
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid stagger-children">
        <div className="stat-card animate-slideUp">
          <div className="stat-icon">🎥</div>
          <div className="stat-value">{stats.totalVideos}</div>
          <div className="stat-label">Total Videos</div>
        </div>
        <div className="stat-card animate-slideUp">
          <div className="stat-icon">⚡</div>
          <div className="stat-value">{stats.totalTasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card animate-slideUp">
          <div className="stat-icon">✅</div>
          <div className="stat-value">{stats.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card animate-slideUp">
          <div className="stat-icon">🔄</div>
          <div className="stat-value">{stats.processing + stats.queued}</div>
          <div className="stat-label">In Progress</div>
        </div>
      </div>

      {/* Progress Bar */}
      {stats.totalTasks > 0 && (
        <div className="card animate-slideUp" style={{ marginBottom: 24 }}>
          <div className="progress-container">
            <div className="progress-label">
              <span>Overall Completion Rate</span>
              <span className="text-gradient" style={{ fontWeight: 700 }}>{completionRate}%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${completionRate}%` }}></div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="section-header">
        <h2 className="section-title">⚡ Quick Actions</h2>
      </div>
      <div className="quick-actions">
        <Link to="/main" className="action-card">
          <div className="action-icon">📤</div>
          <div className="action-title">Upload Video</div>
          <div className="action-desc">Process a single video file</div>
        </Link>
        <Link to="/batch" className="action-card">
          <div className="action-icon">📦</div>
          <div className="action-title">Batch Upload</div>
          <div className="action-desc">Upload multiple videos or folder</div>
        </Link>
        <Link to="/dataset" className="action-card">
          <div className="action-icon">📁</div>
          <div className="action-title">Dataset Videos</div>
          <div className="action-desc">Browse pre-loaded videos</div>
        </Link>
        <div className="action-card" onClick={load}>
          <div className="action-icon">🔄</div>
          <div className="action-title">Refresh Data</div>
          <div className="action-desc">Update statistics</div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="dashboard-grid">
        {/* Recent Activity */}
        <div className="card animate-slideUp recent-card">
          <div className="section-header" style={{ marginBottom: 16 }}>
            <h3 className="card-title" style={{ margin: 0 }}>📋 Recent Activity</h3>
            <Link to="/main" className="btn btn-ghost btn-small">View All</Link>
          </div>

          {error && <div className="error">{error}</div>}

          {loading && (
            <div className="text-center muted" style={{ padding: 40 }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
              Loading...
            </div>
          )}

          {!loading && recent.length === 0 && (
            <div className="text-center muted" style={{ padding: 40 }}>
              <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>🎬</div>
              <div style={{ marginBottom: 8 }}>No tasks yet</div>
              <div style={{ fontSize: '0.85rem' }}>Upload a video to get started!</div>
            </div>
          )}

          {recent.map(r => (
            <div key={r.id} className={`task-row ${r.state.toLowerCase()}`}>
              <div className="badge">{r.variant}</div>
              <div className="badge badge-accent">{r.profile}</div>
              <div className="task-title" style={{ flex: 1, minWidth: 100 }}>
                {r.video.length > 25 ? r.video.substring(0, 25) + '...' : r.video}
              </div>
              <div className="state">{r.state}</div>
              <div className="muted" style={{ fontSize: '0.75rem' }}>{getTimeAgo(r.time)}</div>
              {r.download_url && (
                <a
                  className="btn btn-small"
                  href={`${API_BASE}${r.download_url}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  ⬇️ Download
                </a>
              )}
            </div>
          ))}
        </div>

        {/* Status Summary */}
        <div className="animate-slideUp">
          <div className="card">
            <h3 className="card-title">📊 Status Summary</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="flex-between" style={{ padding: '12px 0', borderBottom: '1px solid var(--glass-border)' }}>
                <div className="flex gap-1">
                  <span>✅</span>
                  <span>Completed</span>
                </div>
                <span className="badge badge-success">{stats.completed}</span>
              </div>
              <div className="flex-between" style={{ padding: '12px 0', borderBottom: '1px solid var(--glass-border)' }}>
                <div className="flex gap-1">
                  <span>⚡</span>
                  <span>Processing</span>
                </div>
                <span className="badge">{stats.processing}</span>
              </div>
              <div className="flex-between" style={{ padding: '12px 0', borderBottom: '1px solid var(--glass-border)' }}>
                <div className="flex gap-1">
                  <span>⏳</span>
                  <span>Queued</span>
                </div>
                <span className="badge" style={{ background: 'var(--info)' }}>{stats.queued}</span>
              </div>
              <div className="flex-between" style={{ padding: '12px 0' }}>
                <div className="flex gap-1">
                  <span>❌</span>
                  <span>Failed</span>
                </div>
                <span className="badge badge-warning">{stats.failed}</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">🎯 Supported Formats</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="check" style={{ cursor: 'default' }}>
                <span>📹</span>
                <span>MP4 / H.264 / AAC</span>
              </div>
              <div className="check" style={{ cursor: 'default' }}>
                <span>🎞️</span>
                <span>WebM / VP9 / Opus</span>
              </div>
              <div className="check" style={{ cursor: 'default' }}>
                <span>📼</span>
                <span>MOV (Input only)</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">📐 Quality Profiles</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="flex-between" style={{ padding: '8px 0' }}>
                <span className="muted">P1 - 480p</span>
                <span className="badge">~1 Mbps</span>
              </div>
              <div className="flex-between" style={{ padding: '8px 0' }}>
                <span className="muted">P2 - 720p</span>
                <span className="badge">~2.5 Mbps</span>
              </div>
              <div className="flex-between" style={{ padding: '8px 0' }}>
                <span className="muted">P3 - 1080p</span>
                <span className="badge">~5 Mbps</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
