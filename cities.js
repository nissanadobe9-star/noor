// Small offline city list so location setup works without any network service.
// Coordinates are approximate city-centre values. Time zones are IANA identifiers.
export const CITIES = [
  { name: 'Dhaka', country: 'Bangladesh', latitude: 23.8103, longitude: 90.4125, timeZone: 'Asia/Dhaka' },
  { name: 'Chattogram', country: 'Bangladesh', latitude: 22.3569, longitude: 91.7832, timeZone: 'Asia/Dhaka' },
  { name: 'Sylhet', country: 'Bangladesh', latitude: 24.8949, longitude: 91.8687, timeZone: 'Asia/Dhaka' },
  { name: 'Rajshahi', country: 'Bangladesh', latitude: 24.3745, longitude: 88.6042, timeZone: 'Asia/Dhaka' },
  { name: 'Khulna', country: 'Bangladesh', latitude: 22.8456, longitude: 89.5403, timeZone: 'Asia/Dhaka' },
  { name: 'Barishal', country: 'Bangladesh', latitude: 22.701, longitude: 90.3535, timeZone: 'Asia/Dhaka' },
  { name: 'Rangpur', country: 'Bangladesh', latitude: 25.7439, longitude: 89.2752, timeZone: 'Asia/Dhaka' },
  { name: 'Mymensingh', country: 'Bangladesh', latitude: 24.7471, longitude: 90.4203, timeZone: 'Asia/Dhaka' },
  { name: 'Makkah', country: 'Saudi Arabia', latitude: 21.3891, longitude: 39.8579, timeZone: 'Asia/Riyadh' },
  { name: 'Madinah', country: 'Saudi Arabia', latitude: 24.5247, longitude: 39.5692, timeZone: 'Asia/Riyadh' },
  { name: 'Riyadh', country: 'Saudi Arabia', latitude: 24.7136, longitude: 46.6753, timeZone: 'Asia/Riyadh' },
  { name: 'Dubai', country: 'UAE', latitude: 25.2048, longitude: 55.2708, timeZone: 'Asia/Dubai' },
  { name: 'Doha', country: 'Qatar', latitude: 25.2854, longitude: 51.531, timeZone: 'Asia/Qatar' },
  { name: 'Cairo', country: 'Egypt', latitude: 30.0444, longitude: 31.2357, timeZone: 'Africa/Cairo' },
  { name: 'Istanbul', country: 'Türkiye', latitude: 41.0082, longitude: 28.9784, timeZone: 'Europe/Istanbul' },
  { name: 'Karachi', country: 'Pakistan', latitude: 24.8607, longitude: 67.0011, timeZone: 'Asia/Karachi' },
  { name: 'Lahore', country: 'Pakistan', latitude: 31.5204, longitude: 74.3587, timeZone: 'Asia/Karachi' },
  { name: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' },
  { name: 'Kolkata', country: 'India', latitude: 22.5726, longitude: 88.3639, timeZone: 'Asia/Kolkata' },
  { name: 'Jakarta', country: 'Indonesia', latitude: -6.2088, longitude: 106.8456, timeZone: 'Asia/Jakarta' },
  { name: 'Kuala Lumpur', country: 'Malaysia', latitude: 3.139, longitude: 101.6869, timeZone: 'Asia/Kuala_Lumpur' },
  { name: 'Singapore', country: 'Singapore', latitude: 1.3521, longitude: 103.8198, timeZone: 'Asia/Singapore' },
  { name: 'London', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278, timeZone: 'Europe/London' },
  { name: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522, timeZone: 'Europe/Paris' },
  { name: 'Berlin', country: 'Germany', latitude: 52.52, longitude: 13.405, timeZone: 'Europe/Berlin' },
  { name: 'New York', country: 'USA', latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York' },
  { name: 'Toronto', country: 'Canada', latitude: 43.6532, longitude: -79.3832, timeZone: 'America/Toronto' },
  { name: 'Los Angeles', country: 'USA', latitude: 34.0522, longitude: -118.2437, timeZone: 'America/Los_Angeles' },
  { name: 'Sydney', country: 'Australia', latitude: -33.8688, longitude: 151.2093, timeZone: 'Australia/Sydney' },
  { name: 'Lagos', country: 'Nigeria', latitude: 6.5244, longitude: 3.3792, timeZone: 'Africa/Lagos' },
];
export function searchCities(q) {
  const s = q.trim().toLowerCase();
  if (!s) return CITIES.slice(0, 8);
  return CITIES.filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(s));
}
