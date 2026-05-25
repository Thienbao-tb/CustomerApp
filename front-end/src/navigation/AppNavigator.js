import React, { useEffect, useState, useRef } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';

import { View, Text, StyleSheet, Platform, Animated } from 'react-native';


import HomeScreen from '../screens/Home/HomeScreen';
import OrdersScreen from '../screens/Orders/OrdersScreen';
import BuyScreen from '../screens/Buy/CartScreen';
import AccountScreen from '../screens/Profile/ProfileScreen';
import NotificationScreen from '../screens/Notification/NotificationScreen';
import NotificationDetailScreen from '../screens/Notification/NotificationDetailScreen';
import NotificationSettingsScreen from '../screens/Profile/NotificationSettingsScreen';
import SupportScreen from '../screens/Profile/SupportScreen';
import ProductListScreen from '../screens/Product/ProductListScreen';
import PurchaseHistoryScreen from '../screens/PurchaseHistory/PurchaseHistoryScreen';
import PurchaseHistoryDetailScreen from '../screens/PurchaseHistory/PurchaseHistoryDetailScreen';
import SearchScreen from '../screens/Home/SearchScreen';
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/Auth/ForgotPasswordScreen';
import ChangePasswordScreen from '../screens/Profile/ChangePasswordScreen';
import PersonalInfoScreen from '../screens/Profile/PersonalInfoScreen';
import OrderConfirmationScreen from '../screens/Buy/OrderConfirmationScreen';
import PaymentMethodScreen from '../screens/Buy/PaymentMethodScreen';
import PromotionScreen from '../screens/Promotion/PromotionScreen';
import PromotionDetailScreen from '../screens/Promotion/PromotionDetailScreen';
import PromotionTextScreen from '../screens/PromotionText/PromotionTextScreen';
import PromotionTextDetailScreen from '../screens/PromotionText/PromotionTextDetailScreen';
import UpdateAddressScreen from '../screens/Buy/UpdateAddressScreen';
import OrdersDetailScreen from '../screens/Orders/OrdersDetailScreen';
import OrdersEditScreen from '../screens/Orders/OrdersEditScreen';
import FeedbackScreen from '../screens/Home/FeedbackScreen';
import InvoiceDashboardScreen from '../screens/InvoiceDashboard/InvoiceDashboardScreen';
import DailyTabScreen from '../screens/InvoiceDashboard/Tabs/Daily/DailyDetailScreen';
import SplashScreen from '../screens/Home/SplashScreen';
import FrequentlyPurchased from '../screens/Home/FrequentlyPurchasedScreen';
import Colors from '../style/Colors';
import useCart from '../hooks/useCart';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const CustomTabBarIcon = ({ focused, iconName, label, badge = 0 }) => {
  const scaleValue = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: focused ? 1.08 : 1,
        useNativeDriver: true,
        friction: 8,
      }),
      Animated.timing(opacity, {
        toValue: focused ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused]);

  // ✅ Tính toán badge text ở đây để đảm bảo luôn là string
  const badgeText = badge > 99 ? '99+' : String(badge);

  return (
    <View style={styles.tabItemContainer}>
      <Animated.View
        style={[styles.iconWrapper, { transform: [{ scale: scaleValue }] }]}
      >
        <Animated.View style={[styles.iconBackground, { opacity }]} />
        <Icon
          name={focused ? iconName.replace('-outline', '') : iconName}
          size={24}
          color={focused ? Colors.primary : Colors.placeholder}
        />

        {/* ✅ BADGE - Hiển thị số lượng (đã fix lỗi) */}
        {badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badgeText}</Text>
          </View>
        )}
      </Animated.View>
      <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>
        {label}
      </Text>
    </View>
  );
};

const CartTabPlaceholder = ({ navigation }) => {
  useEffect(() => {
    navigation.navigate('BuyScreen');
  }, []);
  return null;
};

function MainTabs() {
  const { cartItemCount } = useCart();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
        tabBarHideOnKeyboard: true,
      }}
      screenListeners={({ navigation }) => ({
        tabPress: e => {
          const routeName = e.target.split('-')[0];
          if (routeName === 'Cart') {
            e.preventDefault();
            navigation.navigate('BuyScreen');
          }
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <CustomTabBarIcon
              focused={focused}
              iconName="home-outline"
              label="Trang chủ"
            />
          ),
        }}
      />

      <Tab.Screen
        name="Cart"
        component={CartTabPlaceholder}
        options={{
          tabBarIcon: ({ focused }) => (
            <CustomTabBarIcon
              focused={focused}
              iconName="cart-outline"
              label="Giỏ hàng"
              badge={cartItemCount}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <CustomTabBarIcon
              focused={focused}
              iconName="cube-outline"
              label="Đơn hàng"
            />
          ),
        }}
      />

      <Tab.Screen
        name="Account"
        component={AccountScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <CustomTabBarIcon
              focused={focused}
              iconName="person-circle-outline"
              label="Tài khoản"
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'none',
        }}
      >
        <Stack.Screen
          name="Splash"
          component={SplashScreen}
          options={{
            animation: 'fade',
          }}
        />

        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />

        <Stack.Screen name="MainTabs" component={MainTabs} />

        <Stack.Screen
          name="BuyScreen"
          component={BuyScreen}
          options={{
            animation: 'none',
            presentation: 'card',
          }}
        />
        <Stack.Screen name="Notification" component={NotificationScreen} />
        <Stack.Screen name="ProductList" component={ProductListScreen} />
        <Stack.Screen
          name="PurchaseHistory"
          component={PurchaseHistoryScreen}
        />
        <Stack.Screen
          name="PurchaseHistoryDetail"
          component={PurchaseHistoryDetailScreen}
        />
        <Stack.Screen name="SearchScreen" component={SearchScreen} />
        <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} />
        <Stack.Screen
          name="OrderConfirmation"
          component={OrderConfirmationScreen}
        />
        <Stack.Screen name="PaymentMethod" component={PaymentMethodScreen} />
        <Stack.Screen name="Promotion" component={PromotionScreen} />
        <Stack.Screen name="PromotionText" component={PromotionTextScreen} />
        <Stack.Screen
          name="PromotionDetail"
          component={PromotionDetailScreen}
        />
        <Stack.Screen
          name="PromotionTextDetail"
          component={PromotionTextDetailScreen}
        />
        <Stack.Screen name="UpdateAddress" component={UpdateAddressScreen} />
        <Stack.Screen name="OrdersDetail" component={OrdersDetailScreen} />
        <Stack.Screen name="Feedback" component={FeedbackScreen} />
        <Stack.Screen
          name="InvoiceDashboard"
          component={InvoiceDashboardScreen}
        />
        <Stack.Screen name="DailyTab" component={DailyTabScreen} />
        <Stack.Screen name="SplashScreen" component={SplashScreen} />
        <Stack.Screen name="OrdersEdit" component={OrdersEditScreen} />
        <Stack.Screen
          name="NotificationDetail"
          component={NotificationDetailScreen}
        />
        <Stack.Screen
          name="FrequentlyPurchased"
          component={FrequentlyPurchased}
        />
                <Stack.Screen
          name="NotificationSettings"
          component={NotificationSettingsScreen}
        />
        <Stack.Screen
          name="Support"
          component={SupportScreen}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 88 : 88,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 0,
    paddingBottom: Platform.OS === 'ios' ? 28 : 10,
    paddingTop: 12,
    paddingHorizontal: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  tabItemContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 4,
    minWidth: 65,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    position: 'relative',
  },
  iconBackground: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight2,
  },
  tabLabel: {
    fontSize: 12,
    color: Colors.placeholder,
    fontWeight: '500',
    marginTop: 1,
    textAlign: 'center',
    maxWidth: 65,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 2,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
