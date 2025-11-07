import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useLocation } from '../../hooks/useLocation';
import { issueService, mediaService } from '../../services/api';
import { COLORS, ISSUE_CATEGORIES, ISSUE_PRIORITY } from '../../config/constants';
import IssueMap from '../../components/Map/IssueMap';
import ImagePicker from '../../components/Media/ImagePicker';
import VoiceRecorder from '../../components/VoiceInput/VoiceRecorder';

export default function ReportIssueScreen({ navigation }) {
  const { user, profile } = useAuth();
  const { t } = useTranslation();
  const { location, getAddressFromCoordinates } = useLocation();
  
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    description: '',
    priority: ISSUE_PRIORITY.MEDIUM,
    anonymous: false,
  });
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMapPress = async (coordinate) => {
    setSelectedLocation(coordinate);
  };

  const handleVoiceTranscription = (text) => {
    updateField('description', formData.description + ' ' + text);
  };

  const handleLocationSearch = async () => {
    if (!searchQuery.trim()) {
      Alert.alert('Error', 'Please enter a location to search');
      return;
    }

    setLoading(true);
    try {
      // Add small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Using OpenStreetMap Nominatim API for geocoding with proper headers
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery + ', Bengaluru, Karnataka, India')}&format=json&limit=1`,
        {
          headers: {
            'User-Agent': 'JanMitra/1.0 (Civic Issue Reporting App)',
            'Accept': 'application/json',
          },
        }
      );

      if (response.status === 503) {
        Alert.alert('Service Busy', 'Location service is busy. Please try again in a moment or tap on the map to select location.');
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0];
        setSelectedLocation({
          latitude: parseFloat(lat),
          longitude: parseFloat(lon),
        });
        Alert.alert('Location Found', display_name.split(',').slice(0, 3).join(','));
      } else {
        Alert.alert('Not Found', 'Location not found. Try: "Vega City Mall", "Koramangala 5th Block", etc.');
      }
    } catch (error) {
      console.error('Location search error:', error);
      Alert.alert('Search Error', 'Could not search location. Please tap on the map to select location manually.');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      Alert.alert(t('common.error'), 'Please provide a title');
      return false;
    }

    if (!formData.category) {
      Alert.alert(t('common.error'), 'Please select a category');
      return false;
    }

    if (!formData.description.trim()) {
      Alert.alert(t('common.error'), 'Please provide a description');
      return false;
    }

    if (!selectedLocation) {
      Alert.alert(t('common.error'), 'Please select a location on the map');
      return false;
    }

    if (!images || images.length === 0) {
      Alert.alert(t('common.error'), 'Please add at least one photo of the issue');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const address = await getAddressFromCoordinates(
        selectedLocation.latitude,
        selectedLocation.longitude
      );

      const issueData = {
        reporter_id: user.id,
        title: formData.title.trim(),
        category: formData.category,
        description: formData.description.trim(),
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        address: address || '',
        priority: formData.priority,
        is_anonymous: formData.anonymous,
        status: 'open',
      };

      const createdIssue = await issueService.createIssue(issueData);

      // Upload images (required) - with individual error handling
      let uploadedCount = 0;
      for (const image of images) {
        try {
          await mediaService.uploadMedia(image, createdIssue.id, 'image');
          uploadedCount++;
        } catch (uploadError) {
          console.error('Error uploading image:', uploadError);
          // Continue with other images even if one fails
        }
      }
      
      if (uploadedCount === 0) {
        throw new Error('Failed to upload any images. Please try again.');
      }

      // Reset form
      setFormData({
        title: '',
        category: '',
        description: '',
        priority: ISSUE_PRIORITY.MEDIUM,
        anonymous: false,
      });
      setSelectedLocation(null);
      setSearchQuery('');
      setImages([]);

      Alert.alert(
        t('common.success'),
        t('issues.issueSubmitted'),
        [
          {
            text: t('common.ok'),
            onPress: () => {
              // Navigate to Home tab instead of going back
              navigation.navigate('Home');
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error submitting issue:', error);
      Alert.alert(t('common.error'), error.message || t('issues.issueSubmitError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>{t('issues.reportIssue')}</Text>

          <View style={styles.section}>
            <Text style={styles.label}>Issue Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter a brief title for the issue"
              value={formData.title}
              onChangeText={(value) => updateField('title', value)}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('issues.location')}</Text>
            <Text style={styles.helperText}>Search or tap on map to select location</Text>
            
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search: Vega City Mall, Koramangala, MG Road..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleLocationSearch}
                returnKeyType="search"
              />
              <TouchableOpacity
                style={styles.searchButton}
                onPress={handleLocationSearch}
                disabled={loading}
              >
                <Text style={styles.searchButtonText}>🔍</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.mapContainer}>
              <IssueMap
                selectedLocation={selectedLocation || location}
                onMapPress={handleMapPress}
                editable={true}
                showUserLocation={true}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>{t('issues.category')}</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={formData.category}
                onValueChange={(value) => updateField('category', value)}
                style={styles.picker}
              >
                <Picker.Item label={t('issues.selectCategory')} value="" />
                {Object.entries(ISSUE_CATEGORIES).map(([key, value]) => (
                  <Picker.Item
                    key={key}
                    label={t(`issues.categories.${value}`)}
                    value={value}
                  />
                ))}
              </Picker>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>{t('issues.description')}</Text>
            <TextInput
              style={styles.textArea}
              placeholder={t('issues.descriptionPlaceholder')}
              value={formData.description}
              onChangeText={(value) => updateField('description', value)}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              blurOnSubmit={false}
              returnKeyType="default"
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>{t('issues.voice')}</Text>
            <VoiceRecorder
              onTranscriptionComplete={handleVoiceTranscription}
              language={profile?.preferred_language}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>{t('issues.photo')}</Text>
            <ImagePicker images={images} onImagesChange={setImages} />
          </View>

          <View style={styles.section}>
            <TouchableOpacity
              style={styles.anonymousToggle}
              onPress={() => updateField('anonymous', !formData.anonymous)}
            >
              <View style={[styles.checkbox, formData.anonymous && styles.checkboxChecked]}>
                {formData.anonymous && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.anonymousText}>{t('issues.anonymous')}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? t('common.loading') : t('issues.submitIssue')}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  input: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 15,
  },
  searchButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 60,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
  mapContainer: {
    height: 250,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pickerContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  textArea: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 16,
    minHeight: 120,
  },
  anonymousToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  anonymousText: {
    fontSize: 16,
    color: COLORS.text,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    backgroundColor: COLORS.border,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});
