import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import IssueMap from '../../components/Map/IssueMap';
import { issueService } from '../../services/api';
import { useTranslation } from '../../hooks/useTranslation';
import { COLORS, ISSUE_STATUS, ISSUE_CATEGORIES } from '../../config/constants';
import { useFocusEffect } from '@react-navigation/native';

export default function MapViewScreen({ navigation }) {
  const [issues, setIssues] = useState([]);
  const [filteredIssues, setFilteredIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mapRegion, setMapRegion] = useState(null);
  const { t } = useTranslation();

  useEffect(() => {
    loadIssues();
  }, []);

  // Refresh when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadIssues();
    }, [])
  );

  useEffect(() => {
    applyFilters();
  }, [filters, issues]);

  const loadIssues = async () => {
    try {
      setLoading(true);
      const data = await issueService.getIssues();
      setIssues(data);
    } catch (error) {
      console.error('Error loading issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...issues];

    if (filters.status) {
      filtered = filtered.filter(issue => issue.status === filters.status);
    }

    if (filters.category) {
      filtered = filtered.filter(issue => issue.category === filters.category);
    }

    setFilteredIssues(filtered);
  };

  const getStatusColor = (status) => {
    const colors = {
      open: '#EF4444',
      in_progress: '#F59E0B',
      resolved: '#10B981',
      closed: '#6B7280',
    };
    return colors[status] || colors.open;
  };

  const handleMarkerPress = (issue) => {
    Alert.alert(
      issue.title || 'Issue Details',
      `Category: ${t(`issues.categories.${issue.category}`)}\nStatus: ${t(`issues.status.${issue.status}`)}\nLocation: ${issue.address || 'Location not available'}\n\nDescription: ${issue.description}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'View Details', onPress: () => navigation.navigate('IssueDetail', { issueId: issue.id }) },
      ]
    );
  };

  const handleLocationSearch = async () => {
    if (!searchQuery.trim()) {
      Alert.alert('Error', 'Please enter a location to search');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery + ', Bengaluru, Karnataka, India')}&format=json&limit=1`,
        {
          headers: {
            'User-Agent': 'JanMitra/1.0 (Civic Issue Reporting App)',
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        setMapRegion({
          latitude: parseFloat(lat),
          longitude: parseFloat(lon),
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
        Alert.alert('Location Found', 'Map moved to searched location. Issues in this area are shown.');
      } else {
        Alert.alert('Not Found', 'Location not found. Try a different search term.');
      }
    } catch (error) {
      console.error('Location search error:', error);
      Alert.alert('Search Error', 'Could not search location. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters({ status: '', category: '' });
  };

  const activeFilterCount = [filters.status, filters.category].filter(Boolean).length;

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>🗺️ {t('map.title')}</Text>
          <Text style={styles.headerSubtitle}>
            {filteredIssues.length} {t('map.issuesShown')}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.filterButton, activeFilterCount > 0 && styles.filterButtonActive]}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Text style={styles.filterButtonText}>
            🔍 {activeFilterCount > 0 ? `(${activeFilterCount})` : t('map.filters')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search location (e.g., Koramangala, MG Road)..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleLocationSearch}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleLocationSearch}
        >
          <Text style={styles.searchButtonText}>🔍</Text>
        </TouchableOpacity>
      </View>

      {/* Filters Panel */}
      {showFilters && (
        <View style={styles.filtersPanel}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContent}>
            {/* Status Filter */}
            <View style={styles.filterItem}>
              <Text style={styles.filterLabel}>{t('issues.status')}</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={filters.status}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}
                  style={styles.picker}
                >
                  <Picker.Item label={t('common.all')} value="" />
                  <Picker.Item label={t('issues.open')} value={ISSUE_STATUS.OPEN} />
                  <Picker.Item label={t('issues.inProgress')} value={ISSUE_STATUS.IN_PROGRESS} />
                  <Picker.Item label={t('issues.resolved')} value={ISSUE_STATUS.RESOLVED} />
                  <Picker.Item label={t('issues.closed')} value={ISSUE_STATUS.CLOSED} />
                </Picker>
              </View>
            </View>

            {/* Category Filter */}
            <View style={styles.filterItem}>
              <Text style={styles.filterLabel}>{t('issues.category')}</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={filters.category}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, category: value }))}
                  style={styles.picker}
                >
                  <Picker.Item label={t('common.all')} value="" />
                  {Object.values(ISSUE_CATEGORIES).map((category) => (
                    <Picker.Item key={category} label={t(`categories.${category}`)} value={category} />
                  ))}
                </Picker>
              </View>
            </View>

            {/* Clear Filters Button */}
            {activeFilterCount > 0 && (
              <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
                <Text style={styles.clearButtonText}>{t('map.clearFilters')}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      )}

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>{t('map.legend')}</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: getStatusColor('open') }]} />
            <Text style={styles.legendText}>{t('issues.open')}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: getStatusColor('in_progress') }]} />
            <Text style={styles.legendText}>{t('issues.inProgress')}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: getStatusColor('resolved') }]} />
            <Text style={styles.legendText}>{t('issues.resolved')}</Text>
          </View>
        </View>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <IssueMap
          issues={filteredIssues}
          onMarkerPress={handleMarkerPress}
          showUserLocation={true}
          initialRegion={mapRegion}
        />
      </View>

      {/* Stats Footer */}
      <View style={styles.statsFooter}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{issues.filter(i => i.status === 'open').length}</Text>
          <Text style={styles.statLabel}>{t('issues.open')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{issues.filter(i => i.status === 'in_progress').length}</Text>
          <Text style={styles.statLabel}>{t('issues.inProgress')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{issues.filter(i => i.status === 'resolved').length}</Text>
          <Text style={styles.statLabel}>{t('issues.resolved')}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  filterButton: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  filterButtonActive: {
    backgroundColor: `${COLORS.primary}15`,
    borderColor: COLORS.primary,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 14,
  },
  searchButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 50,
  },
  searchButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
  },
  filtersPanel: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 16,
  },
  filtersContent: {
    paddingHorizontal: 20,
    gap: 16,
  },
  filterItem: {
    minWidth: 180,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  pickerContainer: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  picker: {
    height: 44,
  },
  clearButton: {
    backgroundColor: COLORS.error,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    justifyContent: 'center',
    alignSelf: 'center',
  },
  clearButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  legend: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  legendTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  legendItems: {
    flexDirection: 'row',
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  mapContainer: {
    flex: 1,
  },
  statsFooter: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 16,
  },
});
