import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { signup } from '../auth'

export default function Signup() {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!email || !password) {
            setError('Please fill in all fields')
            return
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters')
            return
        }

        setLoading(true)

        // Simulate API delay for better UX
        await new Promise(resolve => setTimeout(resolve, 800))

        signup(email, password)
        navigate('/dashboard')
    }

    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-icon">🚀</div>
                    <h1 className="auth-title">Get Started</h1>
                    <p className="auth-subtitle">Create your account to start processing videos</p>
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

                    <div className="form-group">
                        <label className="form-label">Confirm Password</label>
                        <input
                            type="password"
                            className="input"
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                    </div>

                    {error && <div className="error">{error}</div>}

                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', marginTop: 8 }}
                        disabled={loading}
                    >
                        {loading ? '✨ Creating Account...' : '🎬 Create Account'}
                    </button>

                    <p className="text-center muted" style={{ marginTop: 16 }}>
                        Already have an account?{' '}
                        <Link to="/login" style={{ color: 'var(--primary-light)', textDecoration: 'none' }}>
                            Sign In
                        </Link>
                    </p>
                </form>

                <div className="auth-features">
                    <div className="auth-feature">
                        <div className="auth-feature-icon">⚡</div>
                        <div className="auth-feature-text">Fast Processing</div>
                    </div>
                    <div className="auth-feature">
                        <div className="auth-feature-icon">🎯</div>
                        <div className="auth-feature-text">Multiple Formats</div>
                    </div>
                    <div className="auth-feature">
                        <div className="auth-feature-icon">📊</div>
                        <div className="auth-feature-text">Real-time Status</div>
                    </div>
                </div>
            </div>
        </div>
    )
}
