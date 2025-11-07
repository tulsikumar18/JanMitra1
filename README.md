# JanMitra - Civic Issue Reporting Platform

JanMitra is a crowdsourced, mobile-first platform for Bengaluru's citizens to report civic issues with multi-language support (English, Kannada, Hindi).

## Features

- **Multi-language Support**: English, Kannada, and Hindi
- **Role-based Access**: Separate interfaces for Citizens and Local Government Bodies
- **Map-based Reporting**: Report issues by selecting location on map
- **Photo & Voice Input**: Upload photos and use voice-to-text for descriptions
- **Real-time Updates**: Track issue status and receive notifications
- **Government Dashboard**: Manage and resolve reported issues

## Tech Stack

- **Frontend**: React Native with Expo
- **Backend**: Supabase (PostgreSQL, Authentication, Storage)
- **Maps**: react-native-maps with OpenStreetMap (Open Source)
- **Translation**: Google Translate API via RapidAPI
- **Notifications**: Expo Push Notifications

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (for Mac) or Android Studio (for Android development)

## Installation

1. **Clone the repository**
   ```bash
   cd JanMitra
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   
   The `.env` file is already configured with:
   - Supabase URL and API Key
   - RapidAPI credentials for translation
   
   Make sure these credentials are valid.

4. **Database Setup**
   
   The database schema has been applied to Supabase. Verify the following tables exist:
   - users
   - issues
   - issue_media
   - issue_messages
   - notifications

5. **Storage Bucket**
   
   Ensure the `issue-media` bucket is created in Supabase Storage with public access.

## Running the App

1. **Start the development server**
   ```bash
   npm start
   ```

2. **Run on iOS**
   ```bash
   npm run ios
   ```

3. **Run on Android**
   ```bash
   npm run android
   ```

4. **Run on Web**
   ```bash
   npm run web
   ```

## Project Structure

```
JanMitra/
├── src/
│   ├── components/          # Reusable components
│   │   ├── Map/            # Map components
│   │   ├── Media/          # Image picker, media components
│   │   └── VoiceInput/     # Voice recorder component
│   ├── config/             # Configuration files
│   │   ├── supabase.js     # Supabase client setup
│   │   └── constants.js    # App constants
│   ├── contexts/           # React contexts
│   │   └── AuthContext.js  # Authentication context
│   ├── hooks/              # Custom hooks
│   │   ├── useTranslation.js
│   │   └── useLocation.js
│   ├── locales/            # Translation files
│   │   ├── en.json
│   │   ├── kn.json
│   │   ├── hi.json
│   │   └── index.js
│   ├── navigation/         # Navigation setup
│   │   └── AppNavigator.js
│   ├── screens/            # Screen components
│   │   ├── auth/           # Authentication screens
│   │   ├── citizen/        # Citizen screens
│   │   ├── government/     # Government screens
│   │   └── shared/         # Shared screens
│   └── services/           # API services
│       ├── api.js          # Supabase API calls
│       ├── translation.js  # Translation service
│       └── notifications.js # Notification service
├── App.js                  # Main app component
├── package.json
└── app.json
```

## User Roles

### Citizen
- Report civic issues with photos and voice input
- Track status of reported issues
- Receive notifications on issue updates
- View nearby issues on map

### Local Government Body
- View all reported issues on dashboard
- Filter issues by status, category, and area
- Update issue status (Open → In Progress → Resolved)
- Send updates to reporters
- View reporter details (for non-anonymous reports)

## Key Features Implementation

### 1. Multi-language Support
- Language selection on first launch
- All UI elements translated
- Persistent language preference
- Dynamic translation for messages

### 2. Issue Reporting
- Map-based location selection
- Category selection (Pothole, Street Light, Garbage, etc.)
- Text or voice description
- Multiple photo uploads (up to 5)
- Anonymous reporting option

### 3. Government Dashboard
- Statistics overview (Total, Open, In Progress, Resolved)
- Interactive map with issue markers
- Filter by status, category, and area
- Issue list with details
- Status update functionality

### 4. Real-time Updates
- Push notifications for status changes
- Message system between citizens and government
- Automatic translation of messages

## API Integration

### Supabase
- Authentication with email/password
- PostgreSQL database for all data
- Storage for images and audio files
- Row Level Security (RLS) policies

### Google Translate API
- Automatic translation of messages
- Support for English, Kannada, and Hindi
- Translation caching for performance

## Security

- Row Level Security (RLS) enabled on all tables
- Role-based access control
- Secure file uploads to Supabase Storage
- Input validation and sanitization

## Recent Updates

### Latest Features (Nov 2024)
- ✅ **Title Field**: Added required title field for issue reporting
- ✅ **Location Search**: Search locations by typing (e.g., "Koramangala", "MG Road")
- ✅ **Voice Input Modal**: Android-compatible modal for text input
- ✅ **CartoDB Maps**: Switched to CartoDB tiles (no User-Agent restrictions)
- ✅ **Database Schema**: Fixed all RLS policies and column constraints

### How to Use New Features

**Location Search:**
```
1. Go to Report Issue
2. Type location in search field (e.g., "Koramangala")
3. Tap 🔍 Search button
4. Map moves to location
5. Tap map to adjust pin if needed
```

**Voice Input:**
```
1. Tap "Add Voice Input" button
2. Modal opens with text area
3. Type or paste your description
4. Tap "Add to Description"
5. Text is added to description field
```

## Known Limitations

1. **Voice Input**: Uses text modal instead of actual voice recording. Can integrate Google Speech-to-Text API for production.
2. **Push Notifications**: Requires physical device for testing.

## Future Enhancements

- [ ] Integrate Google Speech-to-Text API for voice input
- [ ] Add upvote/downvote feature for issues
- [ ] Implement community gamification
- [ ] Add SMS/Email notifications
- [ ] Create admin panel for analytics
- [ ] Add issue priority auto-detection
- [ ] Implement offline mode with sync

## Troubleshooting

### Common Issues

1. **Metro bundler errors**: Clear cache with `expo start -c`
2. **Module not found**: Run `npm install` again
3. **Supabase connection errors**: Verify `.env` credentials
4. **Map not showing**: Add Google Maps API key in `app.json`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please create an issue in the repository.

---

Built with ❤️ for Bengaluru citizens
