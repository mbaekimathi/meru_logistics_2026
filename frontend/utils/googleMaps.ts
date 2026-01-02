/**
 * Google Maps utility functions for location services
 */

declare global {
  interface Window {
    google: any
    initGoogleMaps: () => void
  }
}

const GOOGLE_MAPS_API_KEY = 'AIzaSyCOYVcba3oi7_rCjMCAwWn1FyWV4RvovlQ'

export interface LocationData {
  name: string
  longitude: number
  latitude: number
  address?: string
  placeId?: string
}

let mapsApiLoaded = false
let mapsApiLoading = false

/**
 * Load Google Maps API script
 */
export function loadGoogleMapsAPI(): Promise<void> {
  return new Promise((resolve, reject) => {
    // Check if already loaded
    if (window.google && window.google.maps) {
      mapsApiLoaded = true
      resolve()
      return
    }

    // Check if already loading
    if (mapsApiLoading) {
      // Wait for existing load
      const checkInterval = setInterval(() => {
        if (window.google && window.google.maps) {
          clearInterval(checkInterval)
          mapsApiLoaded = true
          resolve()
        }
      }, 100)
      return
    }

    mapsApiLoading = true

    // Check if script already exists
    const existingScript = document.querySelector(`script[src*="maps.googleapis.com"]`)
    if (existingScript) {
      // Wait for it to load
      const checkInterval = setInterval(() => {
        if (window.google && window.google.maps) {
          clearInterval(checkInterval)
          mapsApiLoaded = true
          mapsApiLoading = false
          resolve()
        }
      }, 100)
      return
    }

    // Create callback
    window.initGoogleMaps = () => {
      setTimeout(() => {
        if (window.google && window.google.maps) {
          mapsApiLoaded = true
          mapsApiLoading = false
          resolve()
        } else {
          mapsApiLoading = false
          reject(new Error('Google Maps API failed to load'))
        }
      }, 100)
    }

    // Create and load script
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&callback=initGoogleMaps`
    script.async = true
    script.defer = true
    script.onerror = () => {
      mapsApiLoading = false
      reject(new Error('Failed to load Google Maps API'))
    }
    document.head.appendChild(script)
  })
}

/**
 * Get location name from coordinates (reverse geocoding)
 */
export async function getLocationName(latitude: number, longitude: number): Promise<string> {
  await loadGoogleMapsAPI()

  return new Promise((resolve, reject) => {
    if (!window.google || !window.google.maps || !window.google.maps.Geocoder) {
      reject(new Error('Google Maps API not loaded'))
      return
    }

    const geocoder = new window.google.maps.Geocoder()
    const latlng = { lat: latitude, lng: longitude }

    geocoder.geocode({ location: latlng }, (results: any[], status: string) => {
      if (status === 'OK' && results && results.length > 0) {
        // Get the most relevant result
        const result = results[0]
        resolve(result.formatted_address || result.address_components[0]?.long_name || 'Unknown Location')
      } else {
        reject(new Error('Geocoding failed: ' + status))
      }
    })
  })
}

/**
 * Get coordinates from location name (geocoding)
 */
export async function getCoordinatesFromName(locationName: string): Promise<{ lat: number; lng: number } | null> {
  await loadGoogleMapsAPI()

  return new Promise((resolve, reject) => {
    if (!window.google || !window.google.maps || !window.google.maps.Geocoder) {
      reject(new Error('Google Maps API not loaded'))
      return
    }

    const geocoder = new window.google.maps.Geocoder()

    geocoder.geocode({ address: locationName }, (results: any[], status: string) => {
      if (status === 'OK' && results && results.length > 0) {
        const location = results[0].geometry.location
        resolve({
          lat: location.lat(),
          lng: location.lng()
        })
      } else {
        resolve(null)
      }
    })
  })
}

/**
 * Get current user location
 */
export function getCurrentLocation(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        })
      },
      (error) => {
        reject(new Error('Geolocation error: ' + error.message))
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  })
}

/**
 * Initialize a Google Map with marker
 */
export async function initializeMap(
  mapElement: HTMLDivElement,
  options: {
    center?: { lat: number; lng: number }
    zoom?: number
    onLocationChange?: (location: LocationData) => void
  } = {}
): Promise<{ map: any; marker: any }> {
  await loadGoogleMapsAPI()

  if (!window.google || !window.google.maps || !window.google.maps.Map) {
    throw new Error('Google Maps API not loaded')
  }

  const defaultLocation = options.center || { lat: -0.0236, lng: 37.9062 } // Meru, Kenya
  const zoom = options.zoom || 15

  // Create map
  const map = new window.google.maps.Map(mapElement, {
    center: defaultLocation,
    zoom: zoom,
    mapTypeControl: true,
    streetViewControl: true,
    fullscreenControl: true,
  })

  // Create marker
  const marker = new window.google.maps.Marker({
    position: defaultLocation,
    map: map,
    draggable: true,
    animation: window.google.maps.Animation.DROP,
  })

  // Info window for location details
  const infoWindow = new window.google.maps.InfoWindow()

  // Update location when marker is dragged
  const updateLocation = async (position: { lat: () => number; lng: () => number }) => {
    const lat = position.lat()
    const lng = position.lng()

    try {
      // Get location name from coordinates
      const locationName = await getLocationName(lat, lng)
      
      const locationData: LocationData = {
        name: locationName,
        longitude: lng,
        latitude: lat,
      }

      // Update info window
      infoWindow.setContent(`
        <div class="p-2">
          <strong>${locationName}</strong><br>
          <small>Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}</small>
        </div>
      `)
      infoWindow.open(map, marker)

      // Call callback
      if (options.onLocationChange) {
        options.onLocationChange(locationData)
      }
    } catch (error) {
      console.error('Error getting location name:', error)
      // Still update coordinates even if name lookup fails
      if (options.onLocationChange) {
        options.onLocationChange({
          name: '',
          longitude: lng,
          latitude: lat,
        })
      }
    }
  }

  // Listen to marker drag
  marker.addListener('dragend', () => {
    const position = marker.getPosition()
    if (position) {
      updateLocation(position)
    }
  })

  // Listen to map clicks
  map.addListener('click', (e: any) => {
    const lat = e.latLng.lat()
    const lng = e.latLng.lng()
    const newPosition = { lat, lng }
    marker.setPosition(newPosition)
    
    // Create a position object with lat/lng methods
    const position = {
      lat: () => lat,
      lng: () => lng
    }
    updateLocation(position)
  })

  // Initial location update
  const initialPosition = {
    lat: () => defaultLocation.lat,
    lng: () => defaultLocation.lng
  }
  updateLocation(initialPosition)

  // Try to get current location
  getCurrentLocation()
    .then((location) => {
      const userLocation = { lat: location.latitude, lng: location.longitude }
      map.setCenter(userLocation)
      marker.setPosition(userLocation)
      const position = {
        lat: () => location.latitude,
        lng: () => location.longitude
      }
      updateLocation(position)
    })
    .catch((error) => {
      console.log('Could not get current location:', error)
    })

  return { map, marker }
}

