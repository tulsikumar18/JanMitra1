import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, RefreshControl, Image, Alert, ScrollView } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { issueService, mediaService } from '../../services/api';
import { COLORS, ISSUE_STATUS } from '../../config/constants';

export default function MyIssuesScreen({ navigation }) {
  const [issues, setIssues] = useState([]);
  const [issuesWithMedia, setIssuesWithMedia] = useState({});
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    loadMyIssues();
  }, []);

  const loadMyIssues = async () => {
    setLoading(true);
    try {
      const data = await issueService.getIssues({ reporterId: user.id });
      setIssues(data);
      
      // Load media for each issue
      const mediaPromises = data.map(async (issue) => {
        try {
          const media = await mediaService.getIssueMedia(issue.id);
          return { issueId: issue.id, media };
        } catch (error) {
          return { issueId: issue.id, media: [] };
        }
      });
      
      const mediaResults = await Promise.all(mediaPromises);
      const mediaMap = {};
      mediaResults.forEach(({ issueId, media }) => {
        mediaMap[issueId] = media;
      });
      setIssuesWithMedia(mediaMap);
    } catch (error) {
      console.error('Error loading issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteIssue = (issue) => {
    Alert.alert(
      t('issues.deleteIssue'),
      t('issues.confirmDelete'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await issueService.deleteIssue(issue.id);
              setIssues(issues.filter(i => i.id !== issue.id));
              Alert.alert(t('common.success'), 'Issue deleted successfully');
            } catch (error) {
              console.error('Error deleting issue:', error);
              Alert.alert(t('common.error'), 'Failed to delete issue');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status) => {
    const colors = {
      [ISSUE_STATUS.OPEN]: COLORS.error,
      [ISSUE_STATUS.IN_PROGRESS]: COLORS.warning,
      [ISSUE_STATUS.RESOLVED]: COLORS.success,
      [ISSUE_STATUS.CLOSED]: COLORS.textSecondary,
    };
    return colors[status] || COLORS.textSecondary;
  };

  const renderIssueItem = ({ item }) => {
    const media = issuesWithMedia[item.id] || [];
    const firstImage = media.find(m => m.file_type === 'image');

    return (
      <View style={styles.issueCard}>
        <TouchableOpacity
          onPress={() => navigation.navigate('IssueDetail', { issueId: item.id })}
        >
          <View style={styles.issueHeader}>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <Text style={styles.statusText}>{t(`issues.status.${item.status}`)}</Text>
            </View>
            <Text style={styles.issueDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
          </View>
          
          <Text style={styles.issueTitle}>{item.title || 'Untitled'}</Text>
          <Text style={styles.issueCategory}>{t(`issues.categories.${item.category}`)}</Text>
          <Text style={styles.issueDescription} numberOfLines={2}>{item.description}</Text>
          
          {/* Location */}
          <View style={styles.locationContainer}>
            <Text style={styles.locationIcon}>📍</Text>
            <Text style={styles.issueLocation} numberOfLines={1}>
              {item.address || `${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`}
            </Text>
          </View>

          {/* Image Preview */}
          {firstImage && (
            <Image
              source={{ uri: firstImage.file_url }}
              style={styles.issueImage}
              resizeMode="cover"
            />
          )}
        </TouchableOpacity>

        {/* Delete Button */}
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteIssue(item)}
        >
          <Text style={styles.deleteButtonText}>🗑️ {t('common.delete')}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('home.myIssues')}</Text>
      </View>
      <FlatList
        data={issues}
        renderItem={renderIssueItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadMyIssues} />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('issues.noIssues')}</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: 20, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.text },
  list: { padding: 16 },
  issueCard: { backgroundColor: COLORS.surface, padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  issueHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  issueDate: { fontSize: 12, color: COLORS.textSecondary },
  issueTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  issueCategory: { fontSize: 14, fontWeight: '600', color: COLORS.primary, marginBottom: 4 },
  issueDescription: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 8 },
  locationContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  locationIcon: { fontSize: 14, marginRight: 4 },
  issueLocation: { fontSize: 12, color: COLORS.textSecondary, flex: 1 },
  issueImage: { width: '100%', height: 150, borderRadius: 8, marginBottom: 12 },
  deleteButton: { backgroundColor: COLORS.error, padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  deleteButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  emptyText: { textAlign: 'center', color: COLORS.textSecondary, fontSize: 16, marginTop: 32 },
});
