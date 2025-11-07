import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, RefreshControl, FlatList } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { issueService } from '../../services/api';
import { COLORS, ISSUE_STATUS, ISSUE_CATEGORIES, BENGALURU_AREAS } from '../../config/constants';
import IssueMap from '../../components/Map/IssueMap';
import { useFocusEffect } from '@react-navigation/native';

export default function DashboardScreen({ navigation }) {
  const [issues, setIssues] = useState([]);
  const [filteredIssues, setFilteredIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    area: '',
  });
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
  });
  const { profile } = useAuth();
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
    setLoading(true);
    try {
      const data = await issueService.getIssues();
      setIssues(data);
      calculateStats(data);
    } catch (error) {
      console.error('Error loading issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (issuesData) => {
    setStats({
      total: issuesData.length,
      open: issuesData.filter(i => i.status === ISSUE_STATUS.OPEN).length,
      inProgress: issuesData.filter(i => i.status === ISSUE_STATUS.IN_PROGRESS).length,
      resolved: issuesData.filter(i => i.status === ISSUE_STATUS.RESOLVED).length,
    });
  };

  const applyFilters = () => {
    let filtered = [...issues];

    if (filters.status) {
      filtered = filtered.filter(issue => issue.status === filters.status);
    }

    if (filters.category) {
      filtered = filtered.filter(issue => issue.category === filters.category);
    }

    if (filters.area) {
      filtered = filtered.filter(issue => issue.reporter?.area === filters.area);
    }

    setFilteredIssues(filtered);
  };

  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleMarkerPress = (issue) => {
    navigation.navigate('IssueDetail', { issueId: issue.id });
  };

  const renderIssueItem = ({ item }) => (
    <TouchableOpacity
      style={styles.issueCard}
      onPress={() => navigation.navigate('IssueDetail', { issueId: item.id })}
    >
      <View style={styles.issueHeader}>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{t(`issues.status.${item.status}`)}</Text>
        </View>
        <Text style={styles.issueDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
      </View>
      <Text style={styles.issueCategory}>{t(`issues.categories.${item.category}`)}</Text>
      <Text style={styles.issueDescription} numberOfLines={2}>{item.description}</Text>
      <Text style={styles.issueLocation}>{item.address || `${item.latitude}, ${item.longitude}`}</Text>
      {item.reporter && !item.anonymous && (
        <Text style={styles.issueReporter}>{t('issues.reportedBy')}: {item.reporter.name}</Text>
      )}
    </TouchableOpacity>
  );

  const getStatusColor = (status) => {
    const colors = {
      [ISSUE_STATUS.OPEN]: COLORS.error,
      [ISSUE_STATUS.IN_PROGRESS]: COLORS.warning,
      [ISSUE_STATUS.RESOLVED]: COLORS.success,
      [ISSUE_STATUS.CLOSED]: COLORS.textSecondary,
    };
    return colors[status] || COLORS.textSecondary;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('government.dashboard')}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.profileIcon}>👤</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadIssues} />}
      >
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: `${COLORS.primary}20` }]}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>{t('government.allIssues')}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: `${COLORS.error}20` }]}>
            <Text style={styles.statNumber}>{stats.open}</Text>
            <Text style={styles.statLabel}>{t('government.openIssues')}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: `${COLORS.warning}20` }]}>
            <Text style={styles.statNumber}>{stats.inProgress}</Text>
            <Text style={styles.statLabel}>{t('government.inProgressIssues')}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: `${COLORS.success}20` }]}>
            <Text style={styles.statNumber}>{stats.resolved}</Text>
            <Text style={styles.statLabel}>{t('government.resolvedIssues')}</Text>
          </View>
        </View>

        <View style={styles.mapContainer}>
          <View style={styles.mapWrapper}>
            <IssueMap issues={filteredIssues} onMarkerPress={handleMarkerPress} showUserLocation={false} />
          </View>
        </View>

        <View style={styles.filtersContainer}>
          <Text style={styles.sectionTitle}>{t('common.filter')}</Text>
          
          <View style={styles.filterRow}>
            <View style={styles.filterItem}>
              <Text style={styles.filterLabel}>{t('government.filterByStatus')}</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={filters.status}
                  onValueChange={(value) => updateFilter('status', value)}
                  style={styles.picker}
                >
                  <Picker.Item label="All" value="" />
                  {Object.values(ISSUE_STATUS).map((status) => (
                    <Picker.Item key={status} label={t(`issues.status.${status}`)} value={status} />
                  ))}
                </Picker>
              </View>
            </View>

            <View style={styles.filterItem}>
              <Text style={styles.filterLabel}>{t('government.filterByCategory')}</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={filters.category}
                  onValueChange={(value) => updateFilter('category', value)}
                  style={styles.picker}
                >
                  <Picker.Item label="All" value="" />
                  {Object.values(ISSUE_CATEGORIES).map((category) => (
                    <Picker.Item key={category} label={t(`issues.categories.${category}`)} value={category} />
                  ))}
                </Picker>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.issuesContainer}>
          <Text style={styles.sectionTitle}>
            {t('government.allIssues')} ({filteredIssues.length})
          </Text>
          <FlatList
            data={filteredIssues}
            renderItem={renderIssueItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            ListEmptyComponent={
              <Text style={styles.emptyText}>{t('issues.noIssues')}</Text>
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.text },
  profileIcon: { fontSize: 28 },
  content: { flex: 1 },
  statsContainer: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 12 },
  statCard: { flex: 1, minWidth: '45%', padding: 16, borderRadius: 12, alignItems: 'center' },
  statNumber: { fontSize: 32, fontWeight: 'bold', color: COLORS.text },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },
  mapContainer: { padding: 16 },
  mapWrapper: { height: 300, borderRadius: 12, overflow: 'hidden' },
  filtersContainer: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginBottom: 12 },
  filterRow: { gap: 12 },
  filterItem: { marginBottom: 12 },
  filterLabel: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  pickerContainer: { backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  picker: { height: 50 },
  issuesContainer: { padding: 16 },
  issueCard: { backgroundColor: COLORS.surface, padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  issueHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  issueDate: { fontSize: 12, color: COLORS.textSecondary },
  issueCategory: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  issueDescription: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 4 },
  issueLocation: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  issueReporter: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic' },
  emptyText: { textAlign: 'center', color: COLORS.textSecondary, fontSize: 16, marginTop: 32 },
});
