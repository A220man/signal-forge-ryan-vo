/** PKCE-based OIDC authentication hook with sessionStorage persistence. */

import { useEffect, useState, useCallback } from 'react'

// PKCE code verifier/challenge generation
function generateCodeVerifier(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/,-)
    .replace(/=+$/, '')
}

function generateCodeChallenge(verifier: string): string {
  const encoder = new TextEncoder()
  const data = encoder.encode(verifier)
  return crypto.subtle.digest('SHA-256', data)
    .then((hash) => btoa(String.fromCharCode(...new Uint8Array(hash))))
    .then((base64) => base64.replace(/\+/,-).replace(/=+$/, ''))
}

export interface TokenPayload {
  sub: string
  email?: string
  name?: string
  iat: number
  exp: number
}

export interface AuthState {
  isAuthenticated: boolean
  user?: TokenPayload
  loading: boolean
  login: (redirectUri: string) => Promise<void>
  logout: () => void
  refreshToken: () => Promise<TokenPayload | null>
}

export function useAuth(): AuthState {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<TokenPayload | undefined>(undefined)
  const [loading, setLoading] = useState(true)

  // Load initial state from sessionStorage
  useEffect(() => {
    const stored = sessionStorage.getItem('signal-forge-auth')
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        setIsAuthenticated(true)
        setUser(parsed.user)
      } catch {
        sessionStorage.removeItem('signal-forge-auth')
      }
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (redirectUri: string) => {
    const verifier = generateCodeVerifier()
    const challenge = await generateCodeChallenge(verifier)

    // Store verifier in sessionStorage for token exchange
    sessionStorage.setItem('signal-forge-pkce-verifier', verifier)

    // Build authorization URL
    const keycloakUrl = import.meta.env.VITE_KEYCLOAK_URL || 'https://keycloak.example.com'
    const realm = import.meta.env.VITE_KEYCLOAK_REALM || 'signal-forge-realm'
    const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'signal-forge'

    const authUrl = new URL(`${keycloakUrl}/realms/${realm}/protocol/openid-connect/auth`)
    authUrl.searchParams.set('client_id', clientId)
    authUrl.searchParams.set('redirect_uri', redirectUri)
    authUrl.searchParams.set('response_type', 'code')
    authUrl.searchParams.set('code_challenge', challenge)
    authUrl.searchParams.set('code_challenge_method', 'S256')
    authUrl.searchParams.set('scope', 'openid profile email')
    authUrl.searchParams.set('state', btoa(JSON.stringify({ url: redirectUri })))

    // Redirect to Keycloak
    window.location.href = authUrl.toString()
  }, [])

  const logout = useCallback(() => {
    // Clear sessionStorage
    sessionStorage.removeItem('signal-forge-auth')
    sessionStorage.removeItem('signal-forge-pkce-verifier')

    setIsAuthenticated(false)
    setUser(undefined)
    window.location.href = '/api/oidc/logout'
  }, [])

  const refreshToken = useCallback(async (): Promise<TokenPayload | null> => {
    const stored = sessionStorage.getItem('signal-forge-auth')
    if (!stored) return null

    try {
      const { user, expiresAt } = JSON.parse(stored)
      const now = Date.now()

      if (expiresAt && now >= expiresAt) {
        // Token expired, need to re-authenticate
        await logout()
        return null
      }

      setIsAuthenticated(true)
      setUser(user)
      return user
    } catch {
      await logout()
      return null
    }
  }, [logout])

  // Listen for redirect callback (after Keycloak auth)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const code = urlParams.get('code')
    const state = urlParams.get('state')

    if (code) {
      // Exchange code for token
      const verifier = sessionStorage.getItem('signal-forge-pkce-verifier')
      if (!verifier) {
        console.error('PKCE verifier not found')
        setLoading(false)
        return
      }

      const keycloakUrl = import.meta.env.VITE_KEYCLOAK_URL || 'https://keycloak.example.com'
      const realm = import.meta.env.VITE_KEYCLOAK_REALM || 'signal-forge-realm'
      const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'signal-forge'

      const tokenUrl = new URL(`${keycloakUrl}/realms/${realm}/protocol/openid-connect/token`)

      const formData = new URLSearchParams()
      formData.append('grant_type', 'authorization_code')
      formData.append('client_id', clientId)
      formData.append('code', code)
      formData.append('code_verifier', verifier)

      try {
        const tokenResponse = await fetch(tokenUrl.toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formData,
        })

        if (!tokenResponse.ok) {
          const error = await tokenResponse.text()
          console.error('Token exchange failed:', error)
          setLoading(false)
          return
        }

        const tokenData = await tokenResponse.json()

        // Decode ID token payload
        const idToken = tokenData.id_token
        const payload = atob(idToken.split('.')[1])
        const decodedPayload = JSON.parse(payload)

        // Set auth state
        const expiresAt = Date.now() + tokenData.expires_in * 1000
        const authState = {
          user: decodedPayload as TokenPayload,
          expiresAt,
        }

        sessionStorage.setItem('signal-forge-auth', JSON.stringify(authState))
        setIsAuthenticated(true)
        setUser(decodedPayload as TokenPayload)
      } catch (err) {
        console.error('Auth error:', err)
      }
    }

    // Remove code from URL
    const newUrl = window.location.pathname + window.location.hash
    window.history.pushState({}, document.title, newUrl)

    setLoading(false)
  }, [login, logout])

  return { isAuthenticated, user, loading, login, logout, refreshToken }
}
