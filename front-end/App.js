import './logbox.config'; 
import React, { useEffect, useRef } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Linking, PermissionsAndroid, Platform } from 'react-native';
import { 
  getMessaging, 
  onMessage, 
  onNotificationOpenedApp, 
  getInitialNotification,
  onTokenRefresh 
} from '@react-native-firebase/messaging';
import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getUpdateAvailability } from 'react-native-in-app-updates';
import AppNavigator from './src/navigation/AppNavigator';
import { DeviceService } from './src/services/deviceService';
import { AuthService } from './src/services/authService';
import { CartProvider } from './src/contexts/CartContext';
import CustomAlert from './src/components/CustomAlert';
import { useCustomAlert } from './src/hooks/useCustomAlert';

const ANDROID_APP_PACKAGE = 'com.kimdocustomerapp';
const PLAY_STORE_APP_URI = `market://details?id=${ANDROID_APP_PACKAGE}`;
const PLAY_STORE_WEB_URI = `https://play.google.com/store/apps/details?id=${ANDROID_APP_PACKAGE}`;

// ============================================
// ✅ OPTIMIZED REACT QUERY CLIENT
// ============================================
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 60 * 1000,
      gcTime: 60 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      retry: 2,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      networkMode: 'online',
      structuralSharing: true,
    },
    mutations: {
      retry: 1,
      networkMode: 'online',
    },
  },
});

export default function App() {
  const hasShownUpdatePrompt = useRef(false);
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();
  
  useEffect(() => {
    setupNotifications();
    checkForAppUpdate();
    
    // Cleanup listeners khi unmount
    return () => {
      // Notifee listeners tự động cleanup
    };
  }, []);

  const openPlayStoreForUpdate = async () => {
    try {
      const canOpenPlayStore = await Linking.canOpenURL(PLAY_STORE_APP_URI);
      await Linking.openURL(
        canOpenPlayStore ? PLAY_STORE_APP_URI : PLAY_STORE_WEB_URI,
      );
    } catch (error) {
      console.error('❌ Error opening Play Store:', error);

      try {
        await Linking.openURL(PLAY_STORE_WEB_URI);
      } catch (fallbackError) {
        console.error('❌ Error opening Play Store fallback URL:', fallbackError);
      }
    }
  };

  const checkForAppUpdate = async () => {
    if (Platform.OS !== 'android' || hasShownUpdatePrompt.current) {
      return;
    }

    try {
      const updateInfo = await getUpdateAvailability();

      if (!updateInfo?.updateAvailable) {
        return;
      }

      hasShownUpdatePrompt.current = true;

      showAlert(
        'Có bản cập nhật mới',
        'Đã có phiên bản mới của ứng dụng trên CH Play. Vui lòng cập nhật để sử dụng bản mới nhất.',
        [
          {
            text: 'Để sau',
            style: 'cancel',
          },
          {
            text: 'Cập nhật ngay',
            onPress: openPlayStoreForUpdate,
          },
        ],
      );
    } catch (error) {
      console.error('❌ Error checking for app update:', error);
    }
  };
 
  const setupNotifications = async () => {
    try {
      await requestNotificationPermission();
      await createNotificationChannel();
      await initializeDeviceInfo();
      
      const messaging = getMessaging();

      // ============================================
      // ✅ FOREGROUND: Hiển thị notification khi app đang mở
      // ============================================
      const unsubscribeOnMessage = onMessage(messaging, async remoteMessage => {
        console.log('📨 Notification received (FOREGROUND):', remoteMessage);
        await displayNotification(remoteMessage);
      });

      // ============================================
      // ✅ BACKGROUND → FOREGROUND: User tap notification
      // ============================================
      const unsubscribeOnNotificationOpenedApp = onNotificationOpenedApp(messaging, remoteMessage => {
        console.log('👆 Notification tapped (BACKGROUND → FOREGROUND):', remoteMessage);
        handleNotificationTap(remoteMessage);
      });

      // ============================================
      // ✅ KILLED → OPENED: User tap notification khi app bị tắt
      // ============================================
      const initialNotification = await getInitialNotification(messaging);
      if (initialNotification) {
        console.log('🚀 App opened from notification (KILLED → OPENED):', initialNotification);
        handleNotificationTap(initialNotification);
      }

      // ============================================
      // ✅ Notifee Event Listener (FOREGROUND)
      // ============================================
      const unsubscribeNotifeeEvent = notifee.onForegroundEvent(({ type, detail }) => {
        if (type === EventType.PRESS) {
          console.log('👆 Notifee notification pressed:', detail.notification);
          handleNotificationTap({
            data: detail.notification?.data,
            notification: {
              title: detail.notification?.title,
              body: detail.notification?.body,
            }
          });
        }
      });

      // ============================================
      // ✅ Token refresh handler
      // ============================================
      const unsubscribeTokenRefresh = onTokenRefresh(messaging, async (token) => {
        console.log('🔄 FCM Token refreshed:', token);
        try {
          await DeviceService.updateFCMToken(token);
          const isLoggedIn = await AuthService.isLoggedIn();
          if (isLoggedIn) {
            await AuthService.updateDeviceToken(token);
          }
        } catch (error) {
          console.error('❌ Error updating token:', error);
        }
      });

      // Return cleanup functions
      return () => {
        unsubscribeOnMessage();
        unsubscribeOnNotificationOpenedApp();
        unsubscribeNotifeeEvent();
        unsubscribeTokenRefresh();
      };
    } catch (error) {
      console.error('❌ Error setting up notifications:', error);
    }
  };

  const initializeDeviceInfo = async () => {
    try {
      const deviceInfo = await DeviceService.getDeviceInfo();
      return deviceInfo;
    } catch (error) {
      console.error('❌ Error initializing device info:', error);
    }
  };

  const createNotificationChannel = async () => {
    try {
      await notifee.createChannel({
        id: 'default',
        name: 'Thông báo mặc định',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        vibration: true,
        vibrationPattern: [300, 500],
      });
      console.log('✅ Notification channel created');
    } catch (error) {
      console.error('❌ Error creating notification channel:', error);
    }
  };

  const displayNotification = async (remoteMessage) => {
    try {
      const { notification, data } = remoteMessage;
      
      // ✅ Lấy title và body
      const title = notification?.title || data?.title;
      const body = notification?.body || data?.body;
      
      if (!title && !body) {
        console.log('⚠️ Notification không có title/body, bỏ qua');
        return;
      }
      
      console.log('📨 Displaying notification:', { title, body });
      
      await notifee.displayNotification({
        title: title || 'Thông báo',
        body: body || '',
        android: {
          channelId: 'default',
          smallIcon: 'ic_launcher',
          color: '#FF6B6B',
          sound: 'default',
          vibrationPattern: [300, 500],
          importance: AndroidImportance.HIGH,
          pressAction: {
            id: 'default',
          },
        },
        data: data || {},
      });
      console.log('✅ Notification displayed');
    } catch (error) {
      console.error('❌ Error displaying notification:', error);
    }
  };

  const requestNotificationPermission = async () => {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: 'Cấp quyền thông báo',
            message: 'Ứng dụng cần quyền để gửi thông báo',
            buttonPositive: 'Đồng ý',
            buttonNegative: 'Từ chối',
          }
        );
        console.log('📱 Notification permission:', granted === PermissionsAndroid.RESULTS.GRANTED ? 'GRANTED' : 'DENIED');
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.error('❌ Error requesting permission:', err);
        return false;
      }
    }
    return true;
  };

  const handleNotificationTap = (remoteMessage) => {
    console.log('👆 Handling notification tap:', remoteMessage);
    const { data, notification } = remoteMessage;
    
    // TODO: Navigate đến screen tương ứng
    if (data?.screen) {
      console.log('📍 Navigate to:', data.screen);
      // Implement navigation logic here
      // Example: navigationRef.current?.navigate(data.screen, { orderId: data.orderId });
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>  
        <SafeAreaProvider>
          <>
            <AppNavigator />
            <CustomAlert
              visible={alertConfig.visible}
              title={alertConfig.title}
              message={alertConfig.message}
              buttons={alertConfig.buttons}
              onDismiss={hideAlert}
            />
          </>
        </SafeAreaProvider>
      </CartProvider>
    </QueryClientProvider>
  );
}
