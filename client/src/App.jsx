import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom'
import { isAuthed, logout } from './auth'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import Main from './pages/Main'
import Dataset from './pages/Dataset'
import BatchUpload from './pages/BatchUpload'
import './styles.css'

// Protected route component - redirects to signup if not authenticated
function Protected({ children }) {
    const location = useLocation()

    if (!isAuthed()) {
        // Redirect to signup, but save the intended destination
        return <Navigate to="/signup" state={{ from: location }} replace />
    }

    return children
}

// Public route component - redirects to dashboard if already authenticated
function PublicOnly({ children }) {
    if (isAuthed()) {
        return <Navigate to="/dashboard" replace />
    }
    return children
}

function NavBar() {
    const navigate = useNavigate()
    const authed = isAuthed()

    const onLogout = () => {
        logout()
        navigate('/signup')
    }

    return (
        <nav className="nav">
            <div className="nav-left">
                <Link to={authed ? "/dashboard" : "/signup"} className="brand">
                    🎬 Algohire Video
                </Link>
            </div>
            <div className="nav-right">
                {!authed && (
                    <>
                        <Link to="/login" className="nav-link">
                            🔐 Login
                        </Link>
                        <Link to="/signup" className="btn btn-primary" style={{ padding: '10px 20px' }}>
                            ✨ Get Started
                        </Link>
                    </>
                )}
                {authed && (
                    <>
                        <Link to="/dashboard" className="nav-link">
                            📊 Dashboard
                        </Link>
                        <Link to="/main" className="nav-link">
                            📤 Upload
                        </Link>
                        <Link to="/batch" className="nav-link">
                            📦 Batch
                        </Link>
                        <Link to="/dataset" className="nav-link">
                            📁 Dataset
                        </Link>
                        <div className="user-welcome">
                            <div className="user-avatar">👤</div>
                            <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>User</span>
                        </div>
                        <button className="btn btn-ghost" onClick={onLogout}>
                            🚪 Logout
                        </button>
                    </>
                )}
            </div>
        </nav>
    )
}

export default function App() {
    return (
        <BrowserRouter>
            <div className="app">
                <NavBar />
                <div className="content">
                    <Routes>
                        {/* Default route - always go to signup first if not authenticated */}
                        <Route path="/" element={
                            isAuthed() ? <Navigate to="/dashboard" replace /> : <Navigate to="/signup" replace />
                        } />

                        {/* Public routes - redirect to dashboard if already logged in */}
                        <Route path="/login" element={
                            <PublicOnly><Login /></PublicOnly>
                        } />
                        <Route path="/signup" element={
                            <PublicOnly><Signup /></PublicOnly>
                        } />

                        {/* Protected routes - require authentication */}
                        <Route path="/dashboard" element={
                            <Protected><Dashboard /></Protected>
                        } />
                        <Route path="/dataset" element={
                            <Protected><Dataset /></Protected>
                        } />
                        <Route path="/main" element={
                            <Protected><Main /></Protected>
                        } />
                        <Route path="/batch" element={
                            <Protected><BatchUpload /></Protected>
                        } />

                        {/* Catch all - redirect to home */}
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </div>
            </div>
        </BrowserRouter>
    )
}
