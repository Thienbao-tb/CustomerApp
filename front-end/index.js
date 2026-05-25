// import './logbox.config';
// import { AppRegistry } from 'react-native'; 
// import messaging from '@react-native-firebase/messaging';
// import App from './App';
// import { name as appName } from './app.json';


// // ============================================
// // ✅ BACKGROUND MESSAGE HANDLER - MODULAR API
// // ============================================
// messaging().setBackgroundMessageHandler(async remoteMessage => {
//   console.log('📨 Message handled in BACKGROUND:', remoteMessage);
  
//   const { notification, data } = remoteMessage;
  
//   // ✅ QUAN TRỌNG: 
//   // - Nếu backend gửi có `notification` payload
//   // - FCM đã TỰ ĐỘNG hiển thị rồi
//   // - KHÔNG cần hiển thị thêm lần nữa
  
//   if (notification) {
//     console.log('✅ FCM đã tự động hiển thị:', {
//       title: notification.title,
//       body: notification.body
//     });
//   }
  
//   if (data) {
//     console.log('📦 Data payload:', data);
//     // ✅ Xử lý logic khác ở đây nếu cần:
//     // - Update local storage
//     // - Update badge count
//     // - Sync data
//   }
  
//   return Promise.resolve();
// });
 
// AppRegistry.registerComponent(appName, () => App);


import './logbox.config';
import { AppRegistry } from 'react-native'; 
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

// ============================================
// ✅ BACKGROUND MESSAGE HANDLER - MODULAR API v2
// ============================================
setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  console.log('📨 Message handled in BACKGROUND:', remoteMessage);
  
  const { notification, data } = remoteMessage;
  
  if (notification) {
    console.log('✅ FCM đã tự động hiển thị:', {
      title: notification.title,
      body: notification.body
    });
  }
  
  if (data) {
    console.log('📦 Data payload:', data);
  }
  
  return Promise.resolve();
});
 
AppRegistry.registerComponent(appName, () => App);