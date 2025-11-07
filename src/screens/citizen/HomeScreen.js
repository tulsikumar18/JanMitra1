import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView, RefreshControl } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { issueService } from '../../services/api';
import { COLORS, ISSUE_STATUS } from '../../config/constants';
import IssueMap from '../../components/Map/IssueMap';
import { useFocusEffect } from '@react-navigation/native';

export default function HomeScreen({ navigation }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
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

  const handleMarkerPress = (issue) => {
    navigation.navigate('IssueDetail', { issueId: issue.id });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{t('home.title')}</Text>
          <Text style={styles.userName}>{profile?.name}</Text>
        </View>
        <TouchableOpacity 
          style={styles.profileButton}
          onPress={() => navigation.navigate('Profile')}
        >
          <Text style={styles.profileIcon}>👤</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadIssues} />
        }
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
          <Text style={styles.sectionTitle}>{t('home.nearbyIssues')}</Text>
          <View style={styles.mapWrapper}>
            <IssueMap
              issues={issues}
              onMarkerPress={handleMarkerPress}
              showUserLocation={true}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.reportButton}
          onPress={() => navigation.navigate('ReportIssue')}
        >
          <Text style={styles.reportButtonIcon}>📝</Text>
          <Text style={styles.reportButtonText}>{t('home.reportIssue')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  greeting: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileIcon: {
    fontSize: 24,
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  mapContainer: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 12,
  },
  mapWrapper: {
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  reportButtonIcon: {
    fontSize: 24,
  },
  reportButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});
