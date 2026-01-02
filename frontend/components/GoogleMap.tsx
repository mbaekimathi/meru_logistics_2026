'use client'

import { useEffect, useRef, useState } from 'react'
import { initializeMap, loadGoogleMapsAPI, type LocationData } from '@/utils/googleMaps'

interface GoogleMapProps {
  center?: { lat: number; lng: number }
  zoom?: number
  onLocationChange?: (location: LocationData) => void
  height?: string
  className?: string
  showControls?: boolean
}

export default function GoogleMap({
  center = { lat: -0.0236, lng: 37.9062 }, // Meru, Kenya default
  zoom = 15,
  onLocationChange,
  height = '400px',
  className = '',
  showControls = true,
}: GoogleMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [map, setMap] = useState<any>(null)
  const [marker, setMarker] = useState<any>(null)

  useEffect(() => {
    let isMounted = true

    const setupMap = async () => {
      try {
        if (!mapRef.current) return

        // Load Google Maps API
        await loadGoogleMapsAPI()
        
        if (!isMounted || !mapRef.current) return

        setMapLoaded(true)

        // Initialize map with location change callback
        const { map: newMap, marker: newMarker } = await initializeMap(mapRef.current, {
          center,
          zoom,
          onLocationChange: (location: LocationData) => {
            if (isMounted && onLocationChange) {
              onLocationChange(location)
            }
          }
        })

        if (isMounted) {
          setMap(newMap)
          setMarker(newMarker)
        }
      } catch (error) {
        console.error('Error initializing map:', error)
      }
    }

    setupMap()

    return () => {
      isMounted = false
    }
  }, [center.lat, center.lng, zoom, onLocationChange])

  return (
    <div className={`relative ${className}`}>
      {!mapLoaded && (
        <div 
          className="w-full rounded-lg border border-primary-200/50 dark:border-slate-700/50 flex items-center justify-center bg-gray-100 dark:bg-slate-800"
          style={{ height }}
        >
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
            <p className="text-sm text-gray-600 dark:text-slate-400">Loading map...</p>
          </div>
        </div>
      )}
      <div 
        ref={mapRef} 
        className={`w-full rounded-lg border border-primary-200/50 dark:border-slate-700/50 ${!mapLoaded ? 'hidden' : ''}`}
        style={{ height }}
      />
    </div>
  )
}

