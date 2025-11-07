import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Image, Alert, TextInput, Linking, Platform, KeyboardAvoidingView } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { issueService, mediaService, messageService } from '../../services/api';
import { COLORS, ISSUE_STATUS } from '../../config/constants';
import IssueMap from '../../components/Map/IssueMap';
import ImageViewer from '../../components/Media/ImageViewer';

export default function IssueDetailScreen({ route, navigation }) {
  const { issueId } = route.params;
  const [issue, setIssue] = useState(null);
  const [media, setMedia] = useState([]);
  const [statusHistory, setStatusHistory] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newStatus, setNewStatus] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [resolutionImage, setResolutionImage] = useState(null);
  const [resolutionMessage, setResolutionMessage] = useState('');
  const [viewerVisible, setViewerVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const { user, profile, isGovernment } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    loadIssueDetails();
  }, [issueId]);

  // Debug logging
  useEffect(() => {
    if (issue) {
      console.log('=== ISSUE DEBUG ===');
      console.log('Issue ID:', issue.id);
      console.log('Issue Status:', issue.status);
      console.log('Issue Status Type:', typeof issue.status);
      console.log('ISSUE_STATUS.RESOLVED:', ISSUE_STATUS.RESOLVED);
      console.log('Status Match:', issue.status === ISSUE_STATUS.RESOLVED);
      console.log('Should Hide Forms:', issue.status === ISSUE_STATUS.RESOLVED);
      console.log('Is Government:', isGovernment);
      console.log('==================');
    }
  }, [issue]);

  const loadIssueDetails = async () => {
    setLoading(true);
    try {
      const [issueData, mediaData, messagesData, historyData] = await Promise.all([
        issueService.getIssueById(issueId),
        mediaService.getIssueMedia(issueId),
        messageService.getIssueMessages(issueId),
        issueService.getStatusHistory(issueId),
      ]);

      // Check if issue exists (not deleted)
      if (!issueData) {
        Alert.alert('Issue Not Found', 'This issue has been deleted.', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
        return;
      }

      setIssue(issueData);
      setMedia(mediaData);
      setMessages(messagesData);
      setStatusHistory(historyData || []);
      setNewStatus(issueData.status);
    } catch (error) {
      console.error('Error loading issue details:', error);
      // Check if it's a "no rows" error (deleted issue)
      if (error.code === 'PGRST116' || error.message?.includes('0 rows')) {
        Alert.alert('Issue Not Found', 'This issue has been deleted.', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert(t('common.error'), 'Failed to load issue details');
      }
    } finally {
      setLoading(false);
    }
  };

  const openImageViewer = (imageUri) => {
    setSelectedImage(imageUri);
    setViewerVisible(true);
  };

  const pickResolutionImage = async () => {
    Alert.alert(
      'Add Resolution Photo',
      'Choose photo source',
      [
        {
          text: 'Camera',
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Camera permission is required');
              return;
            }

            const result = await ImagePicker.launchCameraAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: true,
              quality: 0.8,
            });

            if (!result.canceled) {
              setResolutionImage(result.assets[0]);
            }
          },
        },
        {
          text: 'Gallery',
          onPress: async () => {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Gallery permission is required');
              return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: true,
              quality: 0.8,
            });

            if (!result.canceled) {
              setResolutionImage(result.assets[0]);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleResolveIssue = async () => {
    if (newStatus !== ISSUE_STATUS.RESOLVED) {
      Alert.alert('Error', 'Please set status to "Resolved" first');
      return;
    }

    if (!resolutionMessage.trim()) {
      Alert.alert('Error', 'Please provide a resolution message');
      return;
    }

    try {
      setLoading(true);

      // Upload resolution image if provided
      let resolutionImageUrl = null;
      if (resolutionImage) {
        const uploadedMedia = await mediaService.uploadMedia(
          resolutionImage,
          issueId,
          'image'
        );
        resolutionImageUrl = uploadedMedia.file_url;
      }

      // Update issue with resolution
      console.log('=== RESOLVING ISSUE ===');
      console.log('Issue ID:', issueId);
      console.log('Setting status to:', ISSUE_STATUS.RESOLVED);
      console.log('Resolution message:', resolutionMessage);
      console.log('Resolution image URL length:', resolutionImageUrl?.length || 0);
      
      const updateData = {
        status: ISSUE_STATUS.RESOLVED,
        resolution_message: resolutionMessage,
        resolution_image_url: resolutionImageUrl,
        resolved_at: new Date().toISOString(),
        resolved_by: user.id,
      };
      
      console.log('Update data:', JSON.stringify(updateData, null, 2));
      
      await issueService.updateIssue(issueId, updateData);
      
      console.log('Issue updated successfully');
      console.log('=======================');

      // Reload the issue data to show updated status
      await loadIssueDetails();
      
      Alert.alert(t('common.success'), 'Issue resolved successfully!', [
        { 
          text: 'OK', 
          onPress: () => {
            setResolutionImage(null);
            setResolutionMessage('');
            navigation.goBack(); // Go back to refresh the map
          }
        }
      ]);
    } catch (error) {
      console.error('Error resolving issue:', error);
      Alert.alert(t('common.error'), error.message || 'Failed to resolve issue');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!isGovernment || newStatus === issue.status) return;

    // If setting to resolved, use the resolution workflow
    if (newStatus === ISSUE_STATUS.RESOLVED) {
      Alert.alert(
        'Use Resolution Workflow',
        'To mark as resolved, please scroll down and use the "Mark as Resolved" section to add resolution message and proof image.',
        [{ text: 'OK' }]
      );
      // Reset picker to current status
      setNewStatus(issue.status);
      return;
    }

    try {
      await issueService.updateIssue(issueId, { status: newStatus });
      Alert.alert(t('common.success'), t('government.statusUpdated'));
      loadIssueDetails();
    } catch (error) {
      console.error('Error updating status:', error);
      Alert.alert(t('common.error'), error.message);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      await messageService.sendMessage({
        issue_id: issueId,
        sender_id: user.id,
        message: newMessage,
        message_type: isGovernment ? 'government_response' : 'user_query',
        language: profile.preferred_language || 'en',
      });

      setNewMessage('');
      Alert.alert(t('common.success'), t('government.messageSent'));
      loadIssueDetails();
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert(t('common.error'), error.message);
    }
  };

  const openNavigation = () => {
    const lat = issue.latitude;
    const lng = issue.longitude;
    const label = encodeURIComponent(issue.title || 'Issue Location');
    
    const url = Platform.select({
      ios: `maps:0,0?q=${label}@${lat},${lng}`,
      android: `geo:0,0?q=${lat},${lng}(${label})`,
    });

    Linking.canOpenURL(url).then((supported) => {
      if (supported) {
        Linking.openURL(url);
      } else {
        // Fallback to Google Maps web
        Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`);
      }
    });
  };

  if (loading || !issue) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>{t('common.loading')}</Text>
      </SafeAreaView>
    );
  }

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
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView 
          style={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(issue.status) }]}>
            <Text style={styles.statusText}>{t(`issues.status.${issue.status}`)}</Text>
          </View>
          <Text style={styles.date}>{new Date(issue.created_at).toLocaleDateString()}</Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>{issue.title || 'Untitled Issue'}</Text>
        <Text style={styles.category}>{t(`issues.categories.${issue.category}`)}</Text>
        <Text style={styles.description}>{issue.description}</Text>

        {/* Location with Navigation */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('issues.location')}</Text>
            {isGovernment && (
              <TouchableOpacity style={styles.navButton} onPress={openNavigation}>
                <Text style={styles.navButtonText}>🧭 Get Directions</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.mapContainer}>
            <IssueMap
              issues={[issue]}
              selectedLocation={{
                latitude: parseFloat(issue.latitude),
                longitude: parseFloat(issue.longitude),
              }}
              showUserLocation={false}
            />
          </View>
          <Text style={styles.address}>{issue.address || `${issue.latitude}, ${issue.longitude}`}</Text>
        </View>

        {/* Issue Photos */}
        {media.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('issues.photos')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaScroll}>
              {media.filter(m => m.file_type === 'image').map((item) => (
                <TouchableOpacity key={item.id} onPress={() => openImageViewer(item.file_url)}>
                  <Image source={{ uri: item.file_url }} style={styles.mediaImage} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Resolution Section (if resolved) */}
        {issue.status === ISSUE_STATUS.RESOLVED && issue.resolution_message && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>✅ Resolution</Text>
            <View style={styles.resolutionCard}>
              <Text style={styles.resolutionMessage}>{issue.resolution_message}</Text>
              {issue.resolution_image_url && (
                <TouchableOpacity onPress={() => openImageViewer(issue.resolution_image_url)}>
                  <Image 
                    source={{ uri: issue.resolution_image_url }} 
                    style={styles.resolutionImage} 
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              )}
              {issue.resolved_at && (
                <Text style={styles.resolutionDate}>
                  Resolved on {new Date(issue.resolved_at).toLocaleString()}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Status History */}
        {statusHistory.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('issues.statusHistory')}</Text>
            {statusHistory.map((history, index) => (
              <View key={history.id || index} style={styles.historyCard}>
                <View style={styles.historyHeader}>
                  <Text style={styles.historyStatus}>
                    {history.old_status ? `${t(`issues.status.${history.old_status}`)} → ` : ''}
                    {t(`issues.status.${history.new_status}`)}
                  </Text>
                  <Text style={styles.historyDate}>
                    {new Date(history.changed_at).toLocaleString()}
                  </Text>
                </View>
                {history.notes && <Text style={styles.historyNotes}>{history.notes}</Text>}
              </View>
            ))}
          </View>
        )}

        {/* Reporter Details (Government only) - Always show */}
        {isGovernment && issue.reporter && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('government.reporterDetails')}</Text>
            <View style={styles.reporterCard}>
              <Text style={styles.reporterName}>
                {issue.is_anonymous ? '🔒 Anonymous User' : issue.reporter.name}
              </Text>
              {!issue.is_anonymous && (
                <>
                  <Text style={styles.reporterInfo}>📞 {issue.reporter.phone || 'N/A'}</Text>
                  <Text style={styles.reporterInfo}>📧 {issue.reporter.email || 'N/A'}</Text>
                  <Text style={styles.reporterInfo}>📍 {issue.reporter.area || 'N/A'}</Text>
                </>
              )}
              {issue.is_anonymous && (
                <Text style={styles.reporterInfo}>Contact details hidden for anonymous reports</Text>
              )}
            </View>
          </View>
        )}

        {/* Government: Status Update (hide if resolved) */}
        {isGovernment && issue.status !== ISSUE_STATUS.RESOLVED && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('issues.updateStatus')}</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={newStatus}
                onValueChange={setNewStatus}
                style={styles.picker}
              >
                {Object.values(ISSUE_STATUS).map((status) => (
                  <Picker.Item key={status} label={t(`issues.status.${status}`)} value={status} />
                ))}
              </Picker>
            </View>
            {newStatus !== issue.status && (
              <TouchableOpacity style={styles.updateButton} onPress={handleUpdateStatus}>
                <Text style={styles.updateButtonText}>{t('issues.updateStatus')}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Government: Resolution Workflow */}
        {isGovernment && issue.status !== ISSUE_STATUS.RESOLVED && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>✅ Mark as Resolved</Text>
            
            <Text style={styles.label}>Resolution Message *</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Describe how the issue was resolved..."
              value={resolutionMessage}
              onChangeText={setResolutionMessage}
              multiline
              numberOfLines={4}
            />

            <Text style={styles.label}>Resolution Proof (Photo)</Text>
            <TouchableOpacity style={styles.imagePickerButton} onPress={pickResolutionImage}>
              <Text style={styles.imagePickerText}>
                {resolutionImage ? '✅ Photo Selected' : '📷 Add Resolution Photo'}
              </Text>
            </TouchableOpacity>

            {resolutionImage && (
              <Image source={{ uri: resolutionImage.uri }} style={styles.previewImage} />
            )}

            <TouchableOpacity 
              style={[styles.resolveButton, !resolutionMessage.trim() && styles.resolveButtonDisabled]} 
              onPress={handleResolveIssue}
              disabled={!resolutionMessage.trim()}
            >
              <Text style={styles.resolveButtonText}>✅ Mark as Resolved</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Messages */}
        {messages.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>💬 Messages</Text>
            {messages.map((message) => (
              <View key={message.id} style={styles.messageCard}>
                <View style={styles.messageHeader}>
                  <Text style={styles.messageSender}>
                    {message.sender?.name || 'Unknown'}
                  </Text>
                  <Text style={styles.messageDate}>
                    {new Date(message.created_at).toLocaleString()}
                  </Text>
                </View>
                <Text style={styles.messageText}>{message.message}</Text>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
      </KeyboardAvoidingView>

      {/* Image Viewer Modal */}
      <ImageViewer 
        visible={viewerVisible}
        imageUri={selectedImage}
        onClose={() => setViewerVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1, padding: 20 },
  loadingText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: COLORS.textSecondary },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  statusBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 },
  statusText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  date: { fontSize: 14, color: COLORS.textSecondary },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  category: { fontSize: 16, fontWeight: '600', color: COLORS.primary, marginBottom: 8 },
  description: { fontSize: 16, color: COLORS.text, marginBottom: 24, lineHeight: 24 },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginBottom: 12 },
  navButton: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  navButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  mapContainer: { height: 200, borderRadius: 12, overflow: 'hidden', marginBottom: 8 },
  address: { fontSize: 14, color: COLORS.textSecondary },
  mediaScroll: { flexGrow: 0 },
  mediaImage: { width: 150, height: 150, borderRadius: 12, marginRight: 12 },
  resolutionCard: { backgroundColor: COLORS.success + '15', padding: 16, borderRadius: 12, borderWidth: 2, borderColor: COLORS.success },
  resolutionMessage: { fontSize: 16, color: COLORS.text, marginBottom: 12, lineHeight: 22 },
  resolutionImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 12 },
  resolutionDate: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic' },
  historyCard: { backgroundColor: COLORS.surface, padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  historyStatus: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  historyDate: { fontSize: 12, color: COLORS.textSecondary },
  historyNotes: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  reporterCard: { backgroundColor: COLORS.surface, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border },
  reporterName: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginBottom: 8 },
  reporterInfo: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 4 },
  pickerContainer: { backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden', marginBottom: 12 },
  picker: { height: 50 },
  updateButton: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
  updateButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8, marginTop: 8 },
  textArea: { backgroundColor: COLORS.surface, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, fontSize: 16, minHeight: 100, textAlignVertical: 'top', marginBottom: 12 },
  imagePickerButton: { backgroundColor: COLORS.surface, padding: 16, borderRadius: 12, borderWidth: 2, borderColor: COLORS.primary, alignItems: 'center', marginBottom: 12 },
  imagePickerText: { fontSize: 16, color: COLORS.primary, fontWeight: '600' },
  previewImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 12 },
  resolveButton: { backgroundColor: COLORS.success, padding: 16, borderRadius: 12, alignItems: 'center' },
  resolveButtonDisabled: { backgroundColor: COLORS.border },
  resolveButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  messageCard: { backgroundColor: COLORS.surface, padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  messageHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  messageSender: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  messageDate: { fontSize: 12, color: COLORS.textSecondary },
  messageText: { fontSize: 14, color: COLORS.text },
  messageInput: { backgroundColor: COLORS.surface, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, fontSize: 16, minHeight: 80, textAlignVertical: 'top', marginBottom: 12 },
  sendButton: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
  sendButtonDisabled: { backgroundColor: COLORS.border },
  sendButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
