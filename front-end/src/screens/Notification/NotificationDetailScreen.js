import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useNotification } from '../../hooks/useNotification';

export default function NotificationDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { notificationId } = route.params || {};

  const { getNotificationDetail, markAsRead, deleteNotification } = useNotification();

  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch notification detail
  useEffect(() => {
    loadNotificationDetail();
  }, [notificationId]);

  const loadNotificationDetail = async () => {
    if (!notificationId) {
      Alert.alert('Lỗi', 'Không tìm thấy thông báo');
      navigation.goBack();
      return;
    }

    try {
      setLoading(true);
      const detail = await getNotificationDetail(notificationId);

      console.log('Fetched notification detail:', detail);

      
      
      if (detail) {
        setNotification(detail);
        
        // Đánh dấu đã đọc nếu chưa đọc
        if (detail.isRead === 0) {
          await markAsRead(notificationId);
        }
      } else {
        Alert.alert('Lỗi', 'Không thể tải thông báo');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error loading notification:', error);
      Alert.alert('Lỗi', 'Có lỗi xảy ra khi tải thông báo');
    } finally {
      setLoading(false);
    }
  };

  // Xử lý xóa thông báo
  const handleDelete = () => {
    Alert.alert(
      'Xác nhận xóa',
      'Bạn có chắc muốn xóa thông báo này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteNotification(notificationId);
              Alert.alert('Thành công', 'Đã xóa thông báo', [
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
            } catch (error) {
              console.error('Error deleting:', error);
            }
          },
        },
      ]
    );
  };

  // Xử lý action button
  const handleActionButton = () => {
    if (!notification || !notification.actionType) return;

    // Xử lý action theo type
    switch (notification.actionType) {
      case 'open_order_detail':
        // Lấy dữ liệu đơn hàng từ actionData hoặc data
        const orderData = notification.data || {};
        // Kiểm tra có đủ thông tin để navigate
        if (orderData.order_id && orderData.order_type) {
          navigation.navigate('OrdersDetail', {
            order_type: orderData.order_type,
            id: orderData.order_id,
          });
        } else {
          Alert.alert(
            'Lỗi',
            'Không tìm thấy thông tin đơn hàng. Vui lòng thử lại sau.',
            [{ text: 'OK' }]
          );
        }
        break;
      
      case 'open_promotion':
        navigation.navigate('Promotions');
        break;

      default:
        console.log('Unknown action type:', notification.actionType);
    }
  };

  // Get icon config based on type
  const getIconConfig = () => {
    const configs = {
      order_confirmed: {
        icon: 'checkmark-circle-outline',
        color: '#16A34A', // green-600
        bg: '#DCFCE7', // green-100
      },

      order_processing: {
        icon: 'sync-outline', // thể hiện đang xử lý
        color: '#2563EB', // blue-600
        bg: '#DBEAFE', // blue-100
      },

      order_shipping: {
        icon: 'cube-outline', // chuẩn hơn car (logistics)
        color: '#1D4ED8', // blue-700
        bg: '#E0E7FF', // indigo-100
      },

      order_completed: {
        icon: 'checkmark-done-outline',
        color: '#15803D', // green-700
        bg: '#ECFDF5', // green-50
      },

      order_failed: {
        icon: 'close-circle-outline',
        color: '#DC2626', // red-600
        bg: '#FEE2E2', // red-100
      },

      payment_partial: {
        icon: 'wallet-outline',
        color: '#EA580C', // orange-600
        bg: '#FFEDD5', // orange-100
      },

      payment_paid: {
        icon: 'cash-outline',
        color: '#059669', // emerald-600
        bg: '#D1FAE5', // emerald-100
      },

      system: {
        icon: 'alert-circle-outline',
        color: '#6B7280', // gray-500
        bg: '#F3F4F6', // gray-100
      },

      promotion: {
        icon: 'gift-outline',
        color: '#D97706', // amber-600
        bg: '#FEF3C7', // amber-100
      },
    };

    return configs[notification?.type] || configs.system;
  };

  // Get action button text
  const getActionButtonText = () => {
    if (!notification?.actionType) return null;

    const buttonTexts = {
      open_order_detail: 'Xem đơn hàng',
      open_promotion: 'Xem khuyến mãi',
    };

    return buttonTexts[notification.actionType];
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <AppHeader
          title="Chi tiết thông báo"
          onBack={() => navigation.goBack()}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!notification) {
    return null;
  }

  const iconConfig = getIconConfig();
  const actionButtonText = getActionButtonText();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Header */}
      <AppHeader
        title="Chi tiết thông báo"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        rightComponent={
          <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
            <Icon name="trash-outline" size={22} color="#FFF" />
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Icon & Title Section */}
        <View style={styles.headerSection}>
          <View style={[styles.iconContainer, { backgroundColor: iconConfig.bg }]}>
            <Icon name={iconConfig.icon} size={48} color={iconConfig.color} />
          </View>
          
          <Text style={styles.title}>{notification.title}</Text>
          
          <View style={styles.timeContainer}>
            <Icon name="time-outline" size={14} color="#9CA3AF" />
            <Text style={styles.time}>{notification.getRelativeTime()}</Text>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Body Content */}
        <View style={styles.bodySection}>
          <Text style={styles.bodyLabel}>Nội dung:</Text>
          <Text style={styles.bodyText}>{notification.body}</Text>
        </View>

        {/* Additional Data (if exists) */}
        {/* {notification.data && Object.keys(notification.data).length > 0 && (
          <>
            <View style={styles.divider} />
            <View style={styles.dataSection}>
              <Text style={styles.dataLabel}>Thông tin chi tiết:</Text>
              {Object.entries(notification.data).map(([key, value]) => (
                <View key={key} style={styles.dataRow}>
                  <Text style={styles.dataKey}>{key}:</Text>
                  <Text style={styles.dataValue}>{String(value)}</Text>
                </View>
              ))}
            </View>
          </>
        )} */}

        <View style={styles.divider} />

        {/* Status Info */}
        <View style={styles.statusSection}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Trạng thái:</Text>
            <View style={[
              styles.statusBadge,
              notification.isRead === 1 ? styles.statusRead : styles.statusUnread
            ]}>
              <Text style={[
                styles.statusText,
                notification.isRead === 1 ? styles.statusTextRead : styles.statusTextUnread
              ]}>
                {notification.isRead === 1 ? 'Đã đọc' : 'Chưa đọc'}
              </Text>
            </View>
          </View>

          {notification.sentAt && (
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Thời gian gửi:</Text>
              <Text style={styles.statusValue}>
                {new Date(notification.sentAt).toLocaleString('vi-VN')}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Action Button - Sticky Bottom */}
      {actionButtonText && (
        <View style={styles.bottomButtonContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleActionButton}
            activeOpacity={0.8}
          >
            <Text style={styles.actionButtonText}>{actionButtonText}</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  deleteButton: {
    padding: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24, // Extra padding for better spacing
  },

  // Header Section
  headerSection: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  time: {
    fontSize: 13,
    color: '#9CA3AF',
    marginLeft: 4,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },

  // Body Section
  bodySection: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
  },
  bodyLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 15,
    color: '#4B5563',
    lineHeight: 22,
  },

  // Data Section
  dataSection: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
  },
  dataLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  dataRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dataKey: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    flex: 1,
  },
  dataValue: {
    fontSize: 13,
    color: '#111827',
    flex: 2,
  },

  // Image Section
  imageSection: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  notificationImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },

  // Bottom Button Container
  bottomButtonContainer: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },

  // Action Button
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginRight: 8,
  },

  // Status Section
  statusSection: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  statusLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  statusValue: {
    fontSize: 13,
    color: '#111827',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusRead: {
    backgroundColor: '#D1FAE5',
  },
  statusUnread: {
    backgroundColor: '#DBEAFE',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusTextRead: {
    color: '#10B981',
  },
  statusTextUnread: {
    color: '#3B82F6',
  },
});