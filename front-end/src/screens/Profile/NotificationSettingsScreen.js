import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';
import { API_CONFIG } from '../../constant/ApiConfig';
import { AuthService } from '../../services/authService';

const NotificationSettingsScreen = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // State cho các cài đặt thông báo
  const [settings, setSettings] = useState({
    pushEnabled: false,
    orderUpdates: false,
    deliveryUpdates: false,
    promotionUpdates: false,
    systemUpdates: false,
  });

  // Helper: Tạo headers với auth token
  const getHeaders = async () => {
    const token = await AuthService.getAuthToken();
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
    };
  };

  // Helper: Xử lý response API
  const handleResponse = async (response) => {
    const contentType = response.headers.get('content-type');
    
    // Kiểm tra content-type có phải JSON không
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('API trả về không phải JSON:', text.substring(0, 200));
      throw new Error('Server trả về không đúng định dạng. Vui lòng thử lại.');
    }

    const data = await response.json();

    // Kiểm tra HTTP status
    if (!response.ok) {
      throw new Error(data.message || `Lỗi HTTP ${response.status}`);
    }

    return data;
  };

  // Fetch cài đặt từ API
  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const headers = await getHeaders();
      
      console.log('📡 Fetching notification settings...');
      console.log('   URL:', API_CONFIG.NOTIFICATION_SETTINGS.GET);
      
      const response = await fetch(API_CONFIG.NOTIFICATION_SETTINGS.GET, {
        method: 'GET',
        headers,
      });

      const data = await handleResponse(response);
      
      if (data.success && data.data) {
        setSettings({
          pushEnabled: Boolean(data.data.push_enabled),
          orderUpdates: Boolean(data.data.order_updates),
          deliveryUpdates: Boolean(data.data.delivery_updates),
          promotionUpdates: Boolean(data.data.promotion_updates),
          systemUpdates: Boolean(data.data.system_updates),
        });
        console.log('✅ Notification settings loaded:', data.data);
      }
    } catch (error) {
      console.error('Lỗi khi tải cài đặt thông báo:', error);
      Alert.alert('Lỗi', error.message || 'Không thể tải cài đặt thông báo. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Lưu cài đặt lên API
  const saveSettings = async (newSettings) => {
    try {
      setSaving(true);
      const headers = await getHeaders();
      
      const payload = {
        push_enabled: newSettings.pushEnabled ? 1 : 0,
        order_updates: newSettings.orderUpdates ? 1 : 0,
        delivery_updates: newSettings.deliveryUpdates ? 1 : 0,
        promotion_updates: newSettings.promotionUpdates ? 1 : 0,
        system_updates: newSettings.systemUpdates ? 1 : 0,
      };

      console.log('📡 Saving notification settings...');
      console.log('   URL:', API_CONFIG.NOTIFICATION_SETTINGS.UPDATE);
      console.log('   Payload:', payload);

      const response = await fetch(API_CONFIG.NOTIFICATION_SETTINGS.UPDATE, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      const data = await handleResponse(response);
      
      if (!data.success) {
        throw new Error(data.message || 'Cập nhật thất bại');
      }
      
      console.log('✅ Notification settings saved');
    } catch (error) {
      console.error('Lỗi khi lưu cài đặt thông báo:', error);
      Alert.alert('Lỗi', error.message || 'Không thể lưu cài đặt. Vui lòng thử lại.');
      // Rollback về settings cũ
      fetchSettings();
    } finally {
      setSaving(false);
    }
  };

  // Load settings khi màn hình mount
  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Toggle một setting cụ thể
  const toggleSetting = (key) => {
    const newSettings = {
      ...settings,
      [key]: !settings[key],
    };
    
    // Nếu tắt push chính, tắt luôn tất cả
    if (key === 'pushEnabled' && settings.pushEnabled) {
      newSettings.orderUpdates = false;
      newSettings.deliveryUpdates = false;
      newSettings.promotionUpdates = false;
      newSettings.systemUpdates = false;
    }
    
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  // Component cho một item cài đặt
  const SettingItem = ({ icon, title, description, settingKey, disabled = false }) => (
    <View style={[styles.settingItem, disabled && styles.settingItemDisabled]}>
      <View style={styles.settingIconContainer}>
        <Icon name={icon} size={22} color={disabled ? '#999' : Colors.primary} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, disabled && styles.settingTitleDisabled]}>
          {title}
        </Text>
        {description && (
          <Text style={styles.settingDescription}>{description}</Text>
        )}
      </View>
      {saving && settingKey !== 'pushEnabled' ? (
        <ActivityIndicator size="small" color={Colors.primary} />
      ) : (
        <Switch
          value={settings[settingKey]}
          onValueChange={() => toggleSetting(settingKey)}
          trackColor={{ false: '#E0E0E0', true: Colors.primary + '50' }}
          thumbColor={settings[settingKey] ? Colors.primary : '#F4F4F4'}
          disabled={disabled || saving || (!settings.pushEnabled && settingKey !== 'pushEnabled')}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      <AppHeader
        title="Cài đặt thông báo"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Section: Cài đặt chung */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Cài đặt chung</Text>
          </View>

          <View style={styles.settingSection}>
            <SettingItem
              icon="notifications-outline"
              title="Bật thông báo đẩy"
              description="Cho phép nhận thông báo từ ứng dụng"
              settingKey="pushEnabled"
            />
          </View>

          {/* Section: Đơn hàng & Giao hàng */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Đơn hàng</Text>
          </View>

          <View style={styles.settingSection}>
            <SettingItem
              icon="cube-outline"
              title="Cập nhật đơn hàng"
              description="Thông báo khi đơn hàng được xác nhận, đang xử lý"
              settingKey="orderUpdates"
              disabled={!settings.pushEnabled}
            />
            <View style={styles.separator} />
            {/* <SettingItem
              icon="car-outline"
              title="Cập nhật giao hàng"
              description="Thông báo khi đơn hàng đang giao, đã giao thành công"
              settingKey="deliveryUpdates"
              disabled={!settings.pushEnabled}
            /> */}
          </View>

          {/* Section: Khuyến mãi & Hệ thống */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Khuyến mãi & Hệ thống</Text>
          </View>

          <View style={styles.settingSection}>
            <SettingItem
              icon="pricetag-outline"
              title="Khuyến mãi"
              description="Thông báo về chương trình khuyến mãi, giảm giá"
              settingKey="promotionUpdates"
              disabled={!settings.pushEnabled}
            />
            <View style={styles.separator} />
            <SettingItem
              icon="settings-outline"
              title="Thông báo hệ thống"
              description="Cập nhật ứng dụng, bảo trì hệ thống"
              settingKey="systemUpdates"
              disabled={!settings.pushEnabled}
            />
          </View>

          <View style={styles.bottomSpace} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingSection: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  settingItemDisabled: {
    opacity: 0.5,
  },
  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
    marginRight: 12,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
  },
  settingTitleDisabled: {
    color: '#999',
  },
  settingDescription: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
    lineHeight: 16,
  },
  separator: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginLeft: 64,
  },
  noteContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: 16,
    marginTop: 20,
    padding: 12,
    backgroundColor: '#FFF',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
    marginLeft: 8,
  },
  bottomSpace: {
    height: 40,
  },
});

export default NotificationSettingsScreen;