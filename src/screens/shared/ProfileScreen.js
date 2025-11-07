import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, Alert } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { COLORS, LANGUAGES, BENGALURU_AREAS } from '../../config/constants';

export default function ProfileScreen() {
  const { profile, updateProfile, signOut } = useAuth();
  const { t, currentLanguage, changeLanguage } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: profile?.name || '',
    phone: profile?.phone || '',
    area: profile?.area || '',
  });

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      await updateProfile(formData);
      setEditing(false);
      Alert.alert(t('common.success'), t('profile.profileUpdated'));
    } catch (error) {
      Alert.alert(t('common.error'), error.message);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      t('auth.logout'),
      'Are you sure you want to logout?',
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.ok'), onPress: signOut },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('profile.title')}</Text>
          <TouchableOpacity onPress={() => setEditing(!editing)}>
            <Text style={styles.editButton}>{editing ? t('common.cancel') : t('profile.editProfile')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t('auth.name')}</Text>
          {editing ? (
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(value) => updateField('name', value)}
            />
          ) : (
            <Text style={styles.value}>{profile?.name}</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t('auth.email')}</Text>
          <Text style={styles.value}>{profile?.email}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t('auth.phone')}</Text>
          {editing ? (
            <TextInput
              style={styles.input}
              value={formData.phone}
              onChangeText={(value) => updateField('phone', value)}
              keyboardType="phone-pad"
            />
          ) : (
            <Text style={styles.value}>{profile?.phone || 'Not provided'}</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t('auth.area')}</Text>
          {editing ? (
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={formData.area}
                onValueChange={(value) => updateField('area', value)}
                style={styles.picker}
              >
                {BENGALURU_AREAS.map((area) => (
                  <Picker.Item key={area} label={area} value={area} />
                ))}
              </Picker>
            </View>
          ) : (
            <Text style={styles.value}>{profile?.area}</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t('auth.selectRole')}</Text>
          <Text style={styles.value}>{t(`auth.${profile?.role}`)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t('profile.changeLanguage')}</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={currentLanguage}
              onValueChange={changeLanguage}
              style={styles.picker}
            >
              {Object.entries(LANGUAGES).map(([code, lang]) => (
                <Picker.Item key={code} label={lang.nativeName} value={code} />
              ))}
            </Picker>
          </View>
        </View>

        {editing && (
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>{t('common.save')}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>{t('auth.logout')}</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('profile.version')} 1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 'bold', color: COLORS.text },
  editButton: { fontSize: 16, color: COLORS.primary, fontWeight: '600' },
  section: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8 },
  value: { fontSize: 16, color: COLORS.text },
  input: { backgroundColor: COLORS.surface, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, fontSize: 16 },
  pickerContainer: { backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  picker: { height: 50 },
  saveButton: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 16 },
  saveButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '600' },
  logoutButton: { backgroundColor: COLORS.error, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 16 },
  logoutButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '600' },
  footer: { marginTop: 32, alignItems: 'center' },
  footerText: { fontSize: 12, color: COLORS.textSecondary },
});
