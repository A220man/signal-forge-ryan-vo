import { useRef, useState, useCallback, useEffect } from 'react'
import { GlobeComponent, type GlobeRef } from '@/components/Globe'
import { SearchPanel } from '@/components/SearchPanel'
import { Sidebar } from '@/components/Sidebar'
import { HUD } from '@/components/HUD'
import { CameraPanel } from '@/components/CameraPanel'
import { VoicePanel } from '@/components/VoicePanel'
import { ToastContainer, useToasts } from '@/components/Toast'
import { useAuth, type TokenPayload } from '@/hooks/useAuth'
import { api } from '@/services/api'
import type {
  GeocodeResult,
  CameraState,
  SavedLocation,
  CameraFeed,
  CameraFeedResponse,
  VoiceCommandRequest,
} from '@/types'
import '@/styles/globals.css'

const STORAGE_KEY = 'signal-forge-saved-locations'

function generateId(): string {
  return Math.random().toString(36).slice(2, 11)
}

function loadSavedLocations(): SavedLocation[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch {
    // Ignore parse errors
  }
  return []
}

function saveLocations(locations: SavedLocation[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(locations))
  } catch {
    // Ignore write errors
  }
}

function formatUser(user: TokenPayload | undefined): string {
  if (!user) return 'Guest'
  return user.name || user.email || 'User'
}

export function App() {
  const globeRef = useRef<GlobeRef>(null)
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>(() => loadSavedLocations())
  const [activeLocationId, setActiveLocationId] = useState<string | null>(null)
  const [currentCamera, setCurrentCamera] = useState<CameraState | null>(null)
  const [cameras, setCameras] = useState<CameraFeed[]>([])
  const [selectedCamera, setSelectedCamera] = useState<CameraFeed | null>(null)
  const [camerasLoading, setCamerasLoading] = useState(false)
  const [camerasError, setCamerasError] = useState<string | null>(null)
  const { toasts, dismissToast, success, error: showError, info } = useToasts()
  const { isAuthenticated, user, loading, login, logout, refreshToken } = useAuth()

  useEffect(() => {
    saveLocations(savedLocations)
  }, [savedLocations])

  const updateCamera = useCallback(() => {
    // ... existing code
  }, [])

  useEffect(() => {
    // ... existing code
  }, [updateCamera])

  const fetchCameras = useCallback(async () => {
    // ... existing code
  }, [currentCamera, showError])

  // Initial camera fetch
  useEffect(() => {
    fetchCameras()
  }, [fetchCameras])

  // Refetch cameras when camera position changes significantly
  useEffect(() => {
    // ... existing code
  }, [currentCamera?.lat, currentCamera?.lng, currentCamera?.altitude, fetchCameras])

  const handleSelectLocation = useCallback((result: GeocodeResult) => {
    // ... existing code
  }, [])

  const handleGoToSavedLocation = useCallback((location: SavedLocation) => {
    // ... existing code
  }, [])

  const handleSaveLocation = useCallback((name: string, camera: CameraState) => {
    // ... existing code
  }, [success])

  const handleRenameLocation = useCallback((id: string, name: string) => {
    // ... existing code
  }, [success])

  const handleDeleteLocation = useCallback((id: string) => {
    // ... existing code
  }, [savedLocations, activeLocationId, showError])

  const handleSelectCamera = useCallback((camera: CameraFeed | null) => {
    // ... existing code
  }, [])

  const handleFlyToCamera = useCallback((camera: CameraFeed) => {
    // ... existing code
  }, [info])

  const handleVoiceAction = useCallback((action: string, params: Record<string, unknown>) => {
    // ... existing code
  }, [currentCamera, fetchCameras, handleSaveLocation, savedLocations, handleDeleteLocation, info, showError])

  // Handle auth state changes
  useEffect(() => {
    if (isAuthenticated && user) {
      // Set auth token in API client
      setAuthToken(user.sub || '')
    } else {
      setAuthToken(null)
    }
  }, [isAuthenticated, user])

  // Login / Logout buttons
  const authButton = isAuthenticated
    ? (
      <button
        onClick={logout}
        className="btn btn-secondary me-2"
        title="Sign out"
      >
        Sign out ({formatUser(user)})
      </button>
    )
    : (
      <button
        onClick={() => login(window.location.origin)}
        className="btn btn-primary"
        title="Sign in with Keycloak"
      >
        Sign in
      </button>
    )

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      {/* Auth status bar */}
      <div
        style={{
          position: 'fixed',
          top: 10,
          left: 10,
          zIndex: 1000,
          background: 'rgba(0, 0, 0, 0.7)',
          color: 'white',
          padding: '8px 12px',
          borderRadius: '4px',
          fontSize: '12px',
        }}
      >
        {loading ? (
          'Loading auth...'
        : !isAuthenticated ? (
          authButton
        : (
          <span>
            Welcome, {formatUser(user)}!{' '}
            <button
              onClick={logout}
              style={{ marginLeft: '8px', background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
              title="Sign out"
            >
              Sign out
            </button>
          </span>
        ))}
      </div>

      {/* Rest of the app */}
      <div style={{ padding: '20px' }}>
        <h1>Signal Forge</h1>

        {/* Auth button already shown in fixed bar, but keep for completeness */}
        {/* {isAuthenticated ? null : (<button onClick={() => login(window.location.origin)}>Sign in</button>)} */}

        <Globe ref={globeRef} />

        <SearchPanel onSelect={handleSelectLocation} />
        <Sidebar
          savedLocations={savedLocations}
          activeLocationId={activeLocationId}
          onGoTo={handleGoToSavedLocation}
          onSave={handleSaveLocation}
          onRename={handleRenameLocation}
          onDelete={handleDeleteLocation}
        />
        <HUD currentCamera={currentCamera} />
        <CameraPanel cameras={cameras} onSelect={handleSelectCamera} onFlyTo={handleFlyToCamera} />
        <VoicePanel onAction={handleVoiceAction} />
        <VoicePanel.CameraPanel.CameraPanel.module.css>

        <ToastContainer />
      </div>
    </div>
  )
}
