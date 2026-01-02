/**
 * Utility function to construct the correct backend URL for uploaded images
 * @param imagePath - The relative path from the database (e.g., "uploads/employees/profile_pictures/file.jpg")
 * @returns Full URL to the backend image endpoint
 */
export function getImageUrl(imagePath: string | null | undefined): string | undefined {
  if (!imagePath) {
    return undefined
  }

  // If it's already a full URL (http/https), return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath
  }

  // Get the backend API URL
  let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
  
  // Remove trailing slashes and /api/v1 if present
  apiUrl = apiUrl.replace(/\/+$/, '')
  if (apiUrl.endsWith('/api/v1')) {
    apiUrl = apiUrl.replace('/api/v1', '')
  }

  // Remove leading slash from imagePath if present
  let cleanPath = imagePath.startsWith('/') ? imagePath.slice(1) : imagePath

  // The path from database already includes "uploads/", so we use it directly
  // If it doesn't start with "uploads/", add it
  if (!cleanPath.startsWith('uploads/')) {
    cleanPath = `uploads/${cleanPath}`
  }

  // Construct full URL
  return `${apiUrl}/${cleanPath}`
}

