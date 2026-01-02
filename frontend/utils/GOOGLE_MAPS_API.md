# Google Maps API Utility

This utility provides a centralized way to use Google Maps throughout the application.

## Features

- ✅ Automatic Google Maps API loading
- ✅ Reverse geocoding (coordinates → location name)
- ✅ Forward geocoding (location name → coordinates)
- ✅ Current location detection
- ✅ Interactive map with draggable markers
- ✅ Reusable components

## Usage

### 1. Using the Google Maps Component

The easiest way to add a map to your page:

```tsx
import GoogleMap from '@/components/GoogleMap'

function MyPage() {
  const handleLocationChange = (location: LocationData) => {
    console.log('Location:', location.name)
    console.log('Coordinates:', location.latitude, location.longitude)
  }

  return (
    <GoogleMap
      center={{ lat: -0.0236, lng: 37.9062 }}
      zoom={15}
      onLocationChange={handleLocationChange}
      height="500px"
    />
  )
}
```

### 2. Using the Utility Functions

#### Load Google Maps API

```tsx
import { loadGoogleMapsAPI } from '@/utils/googleMaps'

await loadGoogleMapsAPI()
// Google Maps API is now loaded and ready to use
```

#### Get Location Name from Coordinates

```tsx
import { getLocationName } from '@/utils/googleMaps'

const locationName = await getLocationName(-0.0236, 37.9062)
console.log(locationName) // "Meru, Kenya"
```

#### Get Coordinates from Location Name

```tsx
import { getCoordinatesFromName } from '@/utils/googleMaps'

const coords = await getCoordinatesFromName('Meru, Kenya')
if (coords) {
  console.log(coords.lat, coords.lng)
}
```

#### Get Current User Location

```tsx
import { getCurrentLocation } from '@/utils/googleMaps'

try {
  const location = await getCurrentLocation()
  console.log(location.latitude, location.longitude)
} catch (error) {
  console.error('Could not get location:', error)
}
```

#### Initialize Map Programmatically

```tsx
import { initializeMap } from '@/utils/googleMaps'

const mapElement = document.getElementById('map')
const { map, marker } = await initializeMap(mapElement, {
  center: { lat: -0.0236, lng: 37.9062 },
  zoom: 15,
  onLocationChange: (location) => {
    console.log('Location changed:', location)
  }
})
```

## API Key

The Google Maps API key is configured in `frontend/utils/googleMaps.ts`:

```typescript
const GOOGLE_MAPS_API_KEY = 'AIzaSyCOYVcba3oi7_rCjMCAwWn1FyWV4RvovlQ'
```

To use a different key, update this constant or move it to an environment variable.

## LocationData Interface

```typescript
interface LocationData {
  name: string           // Full address/location name
  longitude: number      // Longitude coordinate
  latitude: number       // Latitude coordinate
  address?: string       // Optional formatted address
  placeId?: string       // Optional Google Places ID
}
```

## Examples

### Example 1: Shop Registration Form

```tsx
'use client'

import { useState } from 'react'
import GoogleMap from '@/components/GoogleMap'
import type { LocationData } from '@/utils/googleMaps'

export default function ShopForm() {
  const [location, setLocation] = useState<LocationData | null>(null)

  return (
    <div>
      <GoogleMap
        onLocationChange={(loc) => setLocation(loc)}
        height="400px"
      />
      {location && (
        <div>
          <p>Location: {location.name}</p>
          <p>Lat: {location.latitude}, Lng: {location.longitude}</p>
        </div>
      )}
    </div>
  )
}
```

### Example 2: Order Tracking Map

```tsx
'use client'

import GoogleMap from '@/components/GoogleMap'

export default function OrderTracking({ orderLocation }) {
  return (
    <GoogleMap
      center={{ lat: orderLocation.lat, lng: orderLocation.lng }}
      zoom={18}
      showControls={true}
      height="600px"
    />
  )
}
```

### Example 3: Multiple Locations on Map

For displaying multiple locations, you'll need to use the utility functions directly:

```tsx
import { loadGoogleMapsAPI, initializeMap } from '@/utils/googleMaps'

// After loading the API, create multiple markers manually
const { map } = await initializeMap(mapElement, { ... })

// Add additional markers
const marker2 = new window.google.maps.Marker({
  position: { lat: -0.0236, lng: 37.9062 },
  map: map,
  title: 'Shop Location'
})
```

## Notes

- The Google Maps API is loaded only once, even if multiple components use it
- The API key is included in the client-side code (consider moving to environment variable for production)
- All functions return Promises, so use `async/await` or `.then()`
- The map automatically requests user's current location (with permission)
- Markers are draggable by default
- Clicking the map or dragging the marker triggers the `onLocationChange` callback

