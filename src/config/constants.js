// App Constants
export const APP_NAME = 'JanMitra';

// Supported Languages
export const LANGUAGES = {
  en: { name: 'English', nativeName: 'English', flag: '🇬🇧' },
  kn: { name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳' },
  hi: { name: 'Hindi', nativeName: 'हिंदी', flag: '🇮🇳' },
};

// User Roles
export const USER_ROLES = {
  CITIZEN: 'citizen',
  GOVERNMENT: 'government',
};

// Issue Categories
export const ISSUE_CATEGORIES = {
  POTHOLE: 'pothole',
  STREET_LIGHT: 'street_light',
  GARBAGE: 'garbage',
  WATER_SUPPLY: 'water_supply',
  DRAINAGE: 'drainage',
  PARK_MAINTENANCE: 'park_maintenance',
  TRAFFIC_SIGNAL: 'traffic_signal',
  NOISE_POLLUTION: 'noise_pollution',
  OTHER: 'other',
};

// Issue Status
export const ISSUE_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

// Issue Priority
export const ISSUE_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

// Bengaluru Areas
export const BENGALURU_AREAS = [
  'Koramangala',
  'Indiranagar',
  'Whitefield',
  'Electronic City',
  'HSR Layout',
  'BTM Layout',
  'Jayanagar',
  'Malleshwaram',
  'Rajajinagar',
  'Yelahanka',
  'Hebbal',
  'Marathahalli',
  'Banashankari',
  'JP Nagar',
  'Basavanagudi',
  'Vijayanagar',
  'RT Nagar',
  'Sadashivanagar',
  'Frazer Town',
  'Cunningham Road',
];

// Map Configuration
export const MAP_CONFIG = {
  DEFAULT_LATITUDE: 12.9716,
  DEFAULT_LONGITUDE: 77.5946,
  DEFAULT_DELTA: 0.0922,
  MARKER_COLORS: {
    [ISSUE_STATUS.OPEN]: '#EF4444',
    [ISSUE_STATUS.IN_PROGRESS]: '#F59E0B',
    [ISSUE_STATUS.RESOLVED]: '#10B981',
    [ISSUE_STATUS.CLOSED]: '#6B7280',
  },
};

// File Upload Configuration
export const FILE_CONFIG = {
  MAX_IMAGE_SIZE: 2 * 1024 * 1024, // 2MB
  MAX_IMAGES: 5,
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png'],
  MAX_AUDIO_DURATION: 60, // seconds
};

// Notification Types
export const NOTIFICATION_TYPES = {
  ISSUE_UPDATE: 'issue_update',
  NEW_MESSAGE: 'new_message',
  STATUS_CHANGE: 'status_change',
  ASSIGNMENT: 'assignment',
};

// Message Types
export const MESSAGE_TYPES = {
  STATUS_UPDATE: 'status_update',
  GOVERNMENT_RESPONSE: 'government_response',
  USER_QUERY: 'user_query',
};

// Theme Colors
export const COLORS = {
  primary: '#3B82F6',
  secondary: '#8B5CF6',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  background: '#F9FAFB',
  surface: '#FFFFFF',
  text: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
};
