import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

const API_BASE = 'http://localhost:4000'

function UploadForm({ onUploaded }) {
  const [file, setFile] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [variants, setVariants] = useState({ V1: true, V2: false })
  const [profiles, setProfiles] = useState({ P1: true, P2: true, P3: false })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const toggle = (obj, key) => ({ ...obj, [key]: !obj[key] })

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0])
    }
  }

  const submit = async () => {
    setError('')
    if (!file) { setError('Select a video file'); return }
    if (file.size > 200 * 1024 * 1024) { setError('Max size 200MB'); return }
    const exts = ['.mp4', '.mov', '.webm']
    const ok = exts.some(e => file.name.toLowerCase().endsWith(e))
    if (!ok) { setError('Unsupported format. Use MP4, MOV, or WebM'); return }
    const vv = Object.keys(variants).filter(k => variants[k])
    const pp = Object.keys(profiles).filter(k => profiles[k])
    if (vv.length === 0 || pp.length === 0) { setError('Select at least one variant and profile'); return }
    const fd = new FormData()
    fd.append('file', file)
    fd.append('variants', vv.join(','))
    fd.append('profiles', pp.join(','))
    setLoading(true)
    try {
      const r = await axios.post(`${API_BASE}/videos`, fd)
      onUploaded(r.data)
      setFile(null)
    } catch (e) {
      setError('Upload failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card card-glow animate-slideUp">
      <h2 className="card-title">📤 Upload Video</h2>

      <div
        className={`upload-area ${dragActive ? 'active' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => document.getElementById('file-input').click()}
        style={dragActive ? { borderColor: 'var(--primary)', background: 'rgba(124, 58, 237, 0.15)' } : {}}
      >
        <input
          id="file-input"
          type="file"
          accept=".mp4,.mov,.webm"
          style={{ display: 'none' }}
          onChange={e => setFile(e.target.files[0] || null)}
        />
        <div className="upload-icon">📁</div>
        {file ? (
          <div>
            <div className="upload-text" style={{ color: 'var(--success)', fontWeight: 600 }}>
              ✅ {file.name}
            </div>
            <div className="upload-hint">
              {(file.size / 1024 / 1024).toFixed(2)} MB • Click to change
            </div>
          </div>
        ) : (
          <div>
            <div className="upload-text">Drag & drop your video here</div>
            <div className="upload-hint">or click to browse (MP4, MOV, WebM up to 200MB)</div>
          </div>
        )}
      </div>

      <div className="grid-2" style={{ marginTop: 24 }}>
        <div>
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
        <div>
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
      </div>

      {error && <div className="error">⚠️ {error}</div>}

      <button
        className="btn btn-primary"
        disabled={loading}
        onClick={submit}
        style={{ width: '100%', marginTop: 20 }}
      >
        {loading ? '⏳ Uploading & Creating Tasks...' : '🚀 Upload & Create Tasks'}
      </button>
    </div>
  )
}

function VideosList() {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    try {
      const r = await axios.get(`${API_BASE}/videos`)
      setItems(r.data)
      setLoading(false)
    } catch (e) {
      setError('Failed to load tasks')
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const id = setInterval(load, 2000)
    return () => clearInterval(id)
  }, [])

  const getStatusIcon = (state) => {
    switch (state) {
      case 'COMPLETED': return '✅'
      case 'PROCESSING': return '⚡'
      case 'QUEUED': return '⏳'
      case 'FAILED': return '❌'
      default: return '📋'
    }
  }

  return (
    <div className="card animate-slideUp">
      <h2 className="card-title">📋 Processing Tasks</h2>

      {error && <div className="error">{error}</div>}

      {loading && (
        <div className="text-center muted" style={{ padding: 40 }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
          Loading tasks...
        </div>
      )}

      {!loading && items.length === 0 && (
        <div className="text-center muted" style={{ padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.5 }}>📹</div>
          <div style={{ marginBottom: 8 }}>No videos yet</div>
          <div style={{ fontSize: '0.85rem' }}>Upload a video above to create processing tasks</div>
        </div>
      )}

      {items.map(({ video, tasks }) => (
        <div key={video.id} className="task-card">
          <div className="task-head">
            <div className="flex gap-1">
              <span>🎬</span>
              <div className="task-title">{video.original_filename}</div>
            </div>
            <div className="muted">{(video.size / 1024 / 1024).toFixed(2)} MB</div>
          </div>
          <div className="task-list">
            {tasks.map(t => (
              <div key={t.id} className={`task-row ${t.state.toLowerCase()}`}>
                <div className="badge">{t.variant}</div>
                <div className="badge badge-accent">{t.profile}</div>
                <div className="state">{getStatusIcon(t.state)} {t.state}</div>
                <div className="times">
                  Q: {t.queued_at ? new Date(t.queued_at).toLocaleTimeString() : '-'} •
                  P: {t.processing_at ? new Date(t.processing_at).toLocaleTimeString() : '-'} •
                  C: {t.completed_at ? new Date(t.completed_at).toLocaleTimeString() : '-'}
                </div>
                {t.error && <div className="error" style={{ marginTop: 0 }}>❌ {t.error}</div>}
                {t.state === 'COMPLETED' && t.download_url && (
                  <a className="btn btn-small" href={`${API_BASE}${t.download_url}`} target="_blank" rel="noreferrer">
                    ⬇️ Download
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Main() {
  const [lastUpload, setLastUpload] = useState(null)
  const navigate = useNavigate()

  return (
    <div className="container">
      <div className="flex-between mb-3">
        <div>
          <h1 className="page-title">Video Processing</h1>
          <p className="page-subtitle">Upload videos and create transcoding tasks</p>
        </div>
        <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
          ← Back to Dashboard
        </button>
      </div>

      <UploadForm onUploaded={setLastUpload} />
      <VideosList key={lastUpload ? lastUpload.video.id : 'list'} />
    </div>
  )
}
