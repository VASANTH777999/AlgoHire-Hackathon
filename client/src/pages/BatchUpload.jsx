import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

const API_BASE = 'http://localhost:4000'

export default function BatchUpload() {
    const navigate = useNavigate()
    const [files, setFiles] = useState([])
    const [dragActive, setDragActive] = useState(false)
    const [variants, setVariants] = useState({ V1: true, V2: false })
    const [profiles, setProfiles] = useState({ P1: true, P2: true, P3: false })
    const [error, setError] = useState('')
    const [uploading, setUploading] = useState(false)
    const [progress, setProgress] = useState({ current: 0, total: 0 })
    const [results, setResults] = useState([])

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

        const droppedFiles = Array.from(e.dataTransfer.files)
        addFiles(droppedFiles)
    }

    const addFiles = (newFiles) => {
        const validExts = ['.mp4', '.mov', '.webm']
        const validFiles = newFiles.filter(f => {
            const ext = f.name.toLowerCase().slice(f.name.lastIndexOf('.'))
            return validExts.includes(ext) && f.size <= 200 * 1024 * 1024
        })

        if (validFiles.length < newFiles.length) {
            setError(`${newFiles.length - validFiles.length} file(s) skipped (unsupported format or >200MB)`)
        }

        setFiles(prev => [...prev, ...validFiles])
    }

    const handleFileSelect = (e) => {
        const selectedFiles = Array.from(e.target.files)
        addFiles(selectedFiles)
        e.target.value = '' // Reset to allow selecting same files again
    }

    const handleFolderSelect = (e) => {
        const selectedFiles = Array.from(e.target.files)
        addFiles(selectedFiles)
        e.target.value = ''
    }

    const removeFile = (index) => {
        setFiles(prev => prev.filter((_, i) => i !== index))
    }

    const clearAll = () => {
        setFiles([])
        setResults([])
        setError('')
    }

    const uploadAll = async () => {
        setError('')
        if (files.length === 0) {
            setError('Please add at least one video file')
            return
        }

        const vv = Object.keys(variants).filter(k => variants[k])
        const pp = Object.keys(profiles).filter(k => profiles[k])

        if (vv.length === 0 || pp.length === 0) {
            setError('Select at least one variant and profile')
            return
        }

        setUploading(true)
        setProgress({ current: 0, total: files.length })
        setResults([])

        const uploadResults = []

        for (let i = 0; i < files.length; i++) {
            const file = files[i]
            setProgress({ current: i + 1, total: files.length })

            try {
                const fd = new FormData()
                fd.append('file', file)
                fd.append('variants', vv.join(','))
                fd.append('profiles', pp.join(','))

                const response = await axios.post(`${API_BASE}/videos`, fd)
                uploadResults.push({
                    filename: file.name,
                    success: true,
                    tasks: response.data.tasks.length
                })
            } catch (err) {
                uploadResults.push({
                    filename: file.name,
                    success: false,
                    error: 'Upload failed'
                })
            }
        }

        setResults(uploadResults)
        setUploading(false)

        const successCount = uploadResults.filter(r => r.success).length
        if (successCount === files.length) {
            // All successful - clear files
            setFiles([])
        }
    }

    const totalSize = files.reduce((acc, f) => acc + f.size, 0)
    const successCount = results.filter(r => r.success).length
    const failCount = results.filter(r => !r.success).length

    return (
        <div className="container">
            <div className="flex-between mb-3">
                <div>
                    <h1 className="page-title">📦 Batch Upload</h1>
                    <p className="page-subtitle">Upload multiple videos at once for processing</p>
                </div>
                <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
                    ← Back to Dashboard
                </button>
            </div>

            <div className="dashboard-grid">
                {/* Main Upload Area */}
                <div>
                    <div className="card card-glow animate-slideUp">
                        <h3 className="card-title">📁 Select Videos</h3>

                        {/* Drop Zone */}
                        <div
                            className={`upload-area ${dragActive ? 'active' : ''}`}
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                            style={dragActive ? { borderColor: 'var(--primary)', background: 'rgba(124, 58, 237, 0.15)' } : {}}
                        >
                            <div className="upload-icon">📂</div>
                            <div className="upload-text">Drag & drop multiple videos here</div>
                            <div className="upload-hint">MP4, MOV, WebM up to 200MB each</div>

                            <div className="flex gap-2" style={{ marginTop: 20, justifyContent: 'center' }}>
                                <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
                                    📄 Select Files
                                    <input
                                        type="file"
                                        multiple
                                        accept=".mp4,.mov,.webm"
                                        style={{ display: 'none' }}
                                        onChange={handleFileSelect}
                                    />
                                </label>
                                <label className="btn btn-accent" style={{ cursor: 'pointer' }}>
                                    📁 Select Folder
                                    <input
                                        type="file"
                                        webkitdirectory="true"
                                        directory="true"
                                        multiple
                                        style={{ display: 'none' }}
                                        onChange={handleFolderSelect}
                                    />
                                </label>
                            </div>
                        </div>

                        {/* File List */}
                        {files.length > 0 && (
                            <div style={{ marginTop: 24 }}>
                                <div className="flex-between mb-2">
                                    <div className="muted">
                                        {files.length} file(s) • {(totalSize / 1024 / 1024).toFixed(2)} MB total
                                    </div>
                                    <button className="btn btn-ghost btn-small" onClick={clearAll}>
                                        🗑️ Clear All
                                    </button>
                                </div>

                                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                                    {files.map((file, index) => (
                                        <div key={index} className="task-row" style={{ marginBottom: 8 }}>
                                            <span style={{ fontSize: 20 }}>🎬</span>
                                            <div style={{ flex: 1 }}>
                                                <div className="task-title" style={{ fontSize: '0.9rem' }}>
                                                    {file.name.length > 40 ? file.name.substring(0, 40) + '...' : file.name}
                                                </div>
                                                <div className="muted">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                                            </div>
                                            <button
                                                className="btn btn-ghost btn-small"
                                                onClick={() => removeFile(index)}
                                                style={{ padding: '4px 8px' }}
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {error && <div className="error">⚠️ {error}</div>}

                        {/* Upload Progress */}
                        {uploading && (
                            <div className="mt-3">
                                <div className="progress-container">
                                    <div className="progress-label">
                                        <span>Uploading {progress.current} of {progress.total}...</span>
                                        <span>{Math.round((progress.current / progress.total) * 100)}%</span>
                                    </div>
                                    <div className="progress-bar">
                                        <div
                                            className="progress-fill"
                                            style={{ width: `${(progress.current / progress.total) * 100}%` }}
                                        ></div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Results */}
                        {results.length > 0 && !uploading && (
                            <div className="mt-3">
                                <div className={`${failCount === 0 ? 'success-msg' : 'error'}`} style={{ marginTop: 0 }}>
                                    {failCount === 0
                                        ? `✅ All ${successCount} video(s) uploaded successfully!`
                                        : `⚠️ ${successCount} succeeded, ${failCount} failed`
                                    }
                                </div>
                                <button
                                    className="btn btn-primary mt-2"
                                    onClick={() => navigate('/main')}
                                    style={{ width: '100%' }}
                                >
                                    📋 View All Tasks
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Settings Panel */}
                <div className="animate-slideUp">
                    <div className="card card-glow">
                        <h3 className="card-title">⚙️ Processing Options</h3>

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
                            disabled={uploading || files.length === 0}
                            onClick={uploadAll}
                        >
                            {uploading
                                ? `⏳ Uploading ${progress.current}/${progress.total}...`
                                : `🚀 Upload ${files.length} Video(s)`
                            }
                        </button>
                    </div>

                    <div className="card">
                        <h3 className="card-title">💡 Tips</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div className="flex gap-1">
                                <span>📂</span>
                                <span className="muted">Select an entire folder to upload all videos inside</span>
                            </div>
                            <div className="flex gap-1">
                                <span>⚡</span>
                                <span className="muted">Videos are processed in parallel for faster completion</span>
                            </div>
                            <div className="flex gap-1">
                                <span>📊</span>
                                <span className="muted">Each video creates tasks based on selected variants & profiles</span>
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <h3 className="card-title">📊 Queue Summary</h3>
                        <div className="flex-between" style={{ padding: '12px 0' }}>
                            <span>Videos to upload</span>
                            <span className="badge">{files.length}</span>
                        </div>
                        <div className="flex-between" style={{ padding: '12px 0', borderTop: '1px solid var(--glass-border)' }}>
                            <span>Tasks per video</span>
                            <span className="badge badge-accent">
                                {Object.values(variants).filter(Boolean).length * Object.values(profiles).filter(Boolean).length}
                            </span>
                        </div>
                        <div className="flex-between" style={{ padding: '12px 0', borderTop: '1px solid var(--glass-border)' }}>
                            <span>Total tasks</span>
                            <span className="badge badge-success">
                                {files.length * Object.values(variants).filter(Boolean).length * Object.values(profiles).filter(Boolean).length}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
