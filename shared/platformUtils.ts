// Platform utility functions for robust platform identification across the application

export interface PlatformInfo {
  id: number;
  name: string;
  displayName?: string;
  normalizedName: string; // For consistent matching
}

// Standard platform definitions - these should match the database values
export const STANDARD_PLATFORMS: PlatformInfo[] = [
  { id: 1, name: 'WhatsApp', displayName: 'WhatsApp', normalizedName: 'whatsapp' },
  { id: 2, name: 'Instagram', displayName: 'Instagram', normalizedName: 'instagram' },
  { id: 3, name: 'Facebook', displayName: 'Facebook', normalizedName: 'facebook' },
  { id: 4, name: 'TikTok', displayName: 'TikTok', normalizedName: 'tiktok' }
];

/**
 * Find a platform by name (case-insensitive)
 * @param platforms - Array of platform objects with name property
 * @param platformName - Name to search for (e.g., 'whatsapp', 'WhatsApp', 'WHATSAPP')
 * @returns Found platform or null
 */
export function findPlatformByName<T extends { name: string; id: number }>(
  platforms: T[], 
  platformName: string
): T | null {
  if (!platforms || !platformName) return null;
  
  const normalized = platformName.toLowerCase().trim();
  return platforms.find(p => p.name.toLowerCase() === normalized) || null;
}

/**
 * Find a platform ID by name (case-insensitive)
 * @param platforms - Array of platform objects with name property
 * @param platformName - Name to search for
 * @returns Platform ID or null
 */
export function findPlatformIdByName<T extends { name: string; id: number }>(
  platforms: T[], 
  platformName: string
): number | null {
  const platform = findPlatformByName(platforms, platformName);
  return platform ? platform.id : null;
}

/**
 * Find a platform by ID
 * @param platforms - Array of platform objects with id property
 * @param platformId - ID to search for
 * @returns Found platform or null
 */
export function findPlatformById<T extends { name: string; id: number }>(
  platforms: T[], 
  platformId: number
): T | null {
  if (!platforms || typeof platformId !== 'number') return null;
  
  return platforms.find(p => p.id === platformId) || null;
}

/**
 * Get WhatsApp platform from a platforms array (most common use case)
 * @param platforms - Array of platform objects
 * @returns WhatsApp platform or null
 */
export function getWhatsAppPlatform<T extends { name: string; id: number }>(
  platforms: T[]
): T | null {
  return findPlatformByName(platforms, 'whatsapp');
}

/**
 * Get WhatsApp platform ID from a platforms array
 * @param platforms - Array of platform objects
 * @returns WhatsApp platform ID or null
 */
export function getWhatsAppPlatformId<T extends { name: string; id: number }>(
  platforms: T[]
): number | null {
  return findPlatformIdByName(platforms, 'whatsapp');
}

/**
 * Check if a platform is WhatsApp (case-insensitive)
 * @param platformName - Platform name to check
 * @returns true if platform is WhatsApp
 */
export function isWhatsAppPlatform(platformName: string): boolean {
  if (!platformName) return false;
  return platformName.toLowerCase().trim() === 'whatsapp';
}

/**
 * Normalize platform name for consistent comparison
 * @param platformName - Platform name to normalize
 * @returns Normalized platform name (lowercase, trimmed)
 */
export function normalizePlatformName(platformName: string): string {
  if (!platformName) return '';
  return platformName.toLowerCase().trim();
}

/**
 * Get standard platform info by name
 * @param platformName - Platform name to look up
 * @returns Standard platform info or null
 */
export function getStandardPlatformInfo(platformName: string): PlatformInfo | null {
  return findPlatformByName(STANDARD_PLATFORMS, platformName);
}

/**
 * Get all standard platform names
 * @returns Array of standard platform names
 */
export function getAllStandardPlatformNames(): string[] {
  return STANDARD_PLATFORMS.map(p => p.normalizedName);
}