export function getToken() {
    return localStorage.getItem('auth_token') || ''
}

export function isAuthed() {
    return !!getToken()
}

export function setToken(t) {
    localStorage.setItem('auth_token', t)
}

export function logout() {
    localStorage.removeItem('auth_token')
}

export function login(email, password) {
    const t = 'token_' + btoa(email + ':' + password)
    setToken(t)
}

export function signup(email, password) {
    const t = 'token_' + btoa(email + ':' + password)
    setToken(t)
}
