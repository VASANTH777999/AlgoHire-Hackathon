import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login } from '../auth'

export default function Login() {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!email || !password) {
            setError('Please fill in all fields')
            return
        }

        setLoading(true)

        // Simulate API delay for better UX
        await new Promise(resolve => setTimeout(resolve, 800))

        login(email, password)
        navigate('/dashboard')
    }

    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-icon">👋</div>
                    <h1 className="auth-title">Welcome Back</h1>
                    <p className="auth-subtitle">Sign in to continue processing videos</p>
                </div>

                <form className="form" onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            className="input"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            className="input"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    {error && <div className="error">{error}</div>}

                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', marginTop: 8 }}
                        disabled={loading}
                    >
                        {loading ? '🔐 Signing In...' : '🎬 Sign In'}
                    </button>

                    <p className="text-center muted" style={{ marginTop: 16 }}>
                        Don't have an account?{' '}
                        <Link to="/signup" style={{ color: 'var(--primary-light)', textDecoration: 'none' }}>
                            Create Account
                        </Link>
                    </p>
                </form>

                <div className="auth-features">
                    <div className="auth-feature">
                        <div className="auth-feature-icon">🔒</div>
                        <div className="auth-feature-text">Secure Login</div>
                    </div>
                    <div className="auth-feature">
                        <div className="auth-feature-icon">💾</div>
                        <div className="auth-feature-text">Save Progress</div>
                    </div>
                    <div className="auth-feature">
                        <div className="auth-feature-icon">🌐</div>
                        <div className="auth-feature-text">Access Anywhere</div>
                    </div>
                </div>
            </div>
        </div>
    )
}
