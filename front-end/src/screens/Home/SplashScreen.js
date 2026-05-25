import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Animated,
  Easing,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../style/Colors';
import Logo from '../../assets/images/logo/kimdo.png';
import { AuthService } from '../../services/authService';
import { DeviceService } from '../../services/deviceService';

const SplashScreen = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  
  // State để lưu version
  const [appVersion, setAppVersion] = useState('...');

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      const deviceInfo = await DeviceService.getDeviceInfo();
      
      if (deviceInfo?.app_version) {
        setAppVersion(deviceInfo.app_version);
      }
      // Animation sequence
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 800,
          delay: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
      ]).start();

      checkLoginAndNavigate();
    } catch (error) {
      checkLoginAndNavigate();
    }
  };

  const checkLoginAndNavigate = async () => {
    try {
      // Đợi ít nhất 1s để animation chạy mượt
      await new Promise(resolve => setTimeout(resolve, 1500));

      const isLoggedIn = await AuthService.isLoggedIn();

      if (isLoggedIn) {
        // ✅ Refresh user info để cập nhật dữ liệu mới nhất
        const refreshResult = await AuthService.refreshUserInfo();
        
        // Nếu cần đăng nhập lại (token hết hạn, account bị khóa...)
        if (refreshResult.needReLogin) {
          navigation.replace('Login');
          return;
        }
        
        // Thành công hoặc lỗi mạng (dùng cache) -> vào app
        navigation.replace('MainTabs');
      } else {
        navigation.replace('Login');
      }
    } catch (error) {
      navigation.replace('Login');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={styles.logoWrapper}>
            <Image source={Logo} style={styles.logoImage} />
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.taglineContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.tagline}>Chăm sóc sức khỏe</Text>
          <Text style={styles.tagline}>Tận tâm - Uy tín - Chất lượng</Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.loadingContainer,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <View style={styles.loadingBar}>
            <Animated.View
              style={[
                styles.loadingProgress,
                {
                  transform: [
                    {
                      scaleX: fadeAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 1],
                      }),
                    },
                  ],
                },
              ]}
            />
          </View>
        </Animated.View>
      </View>

      <Animated.View
        style={[
          styles.footer,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        {/* Hiển thị version động từ DeviceService */}
        <Text style={styles.footerText}>Phiên bản {appVersion}</Text>
        <Text style={styles.footerText}>© 2024 Công Ty TNHH Dược Kim Đô</Text>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoContainer: {
    marginBottom: 48,
  },
  logoWrapper: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  logoImage: {
    width: 220,
    height: 60,
    resizeMode: 'contain',
  },
  taglineContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  tagline: {
    fontSize: 16,
    color: Colors.white,
    fontWeight: '500',
    marginBottom: 4,
    textAlign: 'center',
    opacity: 0.95,
  },
  loadingContainer: {
    width: '80%',
    alignItems: 'center',
  },
  loadingBar: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  loadingProgress: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.white,
    borderRadius: 2,
  },
  footer: {
    paddingBottom: 32,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: Colors.white,
    opacity: 0.8,
    marginBottom: 4,
  },
});

export default SplashScreen;