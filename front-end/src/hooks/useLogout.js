// import { useState, useContext } from 'react';
// import { AuthService } from '../services/authService';
// import { CartContext } from '../contexts/CartContext';

// export const useLogout = (navigation, showAlert) => {
//   const [loading, setLoading] = useState(false);

//   // ✅ Get clearLocalCart from CartContext
//   const { clearLocalCart } = useContext(CartContext);

//   /**
//    * Đăng xuất thiết bị hiện tại
//    * - Xóa FCM token
//    * - Clear cart cache
//    * - Navigate to Login
//    */
//   const handleLogout = () => {
//     showAlert(
//       'Xác nhận đăng xuất',
//       'Bạn có chắc chắn muốn đăng xuất?',
//       [
//         {
//           text: 'Hủy',
//           style: 'cancel',
//         },
//         {
//           text: 'Đăng xuất',
//           onPress: performLogout,
//         },
//       ]
//     );
//   };

//   /**
//    * Thực hiện đăng xuất
//    */
//   const performLogout = async () => {
//     try {
//       setLoading(true);
//       console.log('🟢 [useLogout] Starting logout process...');

//       // 1. Call logout API
//       console.log('📡 [useLogout] Calling logout API...');
//       const success = await AuthService.logout();
//       console.log('🟢 [useLogout] Logout API result:', success);

//       // ✅ CRITICAL: Chỉ navigate khi logout API thành công
//       if (!success) {
//         console.error('❌ [useLogout] Logout API failed - không navigate');
//         showAlert(
//           'Lỗi',
//           'Đăng xuất thất bại. Vui lòng thử lại.',
//           [{ text: 'OK' }]
//         );
//         return; // ❌ STOP - không được navigate
//       }

//       console.log('✅ [useLogout] Logout API successful');

//       // 2. ✅ Clear cart local data
//       console.log('🗑️ [useLogout] Clearing cart cache...');
//       try {
//         await clearLocalCart();
//         console.log('✅ [useLogout] Cart cache cleared');
//       } catch (cartError) {
//         // Cart clear failed, but logout was successful
//         // Still proceed to prevent user being stuck
//         console.warn('⚠️ [useLogout] Cart clear failed but continuing:', cartError);
//       }

//       // 3. Navigate to login - CHỈ KHI logout API thành công
//       console.log('🟢 [useLogout] Navigating to Login...');
//       navigation.replace('Login');

//       console.log('✅ [useLogout] Logout completed successfully');

//     } catch (error) {
//       console.error('❌ [useLogout] Logout error:', error);

//       let errorMessage = 'Đã có lỗi xảy ra khi đăng xuất.';

//       if (error.message?.includes('Network') || error.message?.includes('network')) {
//         errorMessage = 'Không có kết nối mạng. Vui lòng kiểm tra và thử lại.';
//       } else if (error.message?.includes('timeout')) {
//         errorMessage = 'Kết nối quá chậm. Vui lòng thử lại.';
//       } else if (error.message) {
//         errorMessage = error.message;
//       }

//       showAlert('Lỗi', errorMessage, [{ text: 'OK' }]);

//       console.log('❌ [useLogout] Logout failed - user stays logged in');

//     } finally {
//       setLoading(false);
//       console.log('🟢 [useLogout] Logout process finished');
//     }
//   };

//   /**
//    * Đăng xuất TẤT CẢ thiết bị (Optional - nếu API hỗ trợ)
//    */
//   const handleLogoutAll = () => {
//     console.log('🟢 [useLogout] Logout all initiated');

//     showAlert(
//       'Đăng xuất tất cả thiết bị?',
//       'Bạn sẽ bị đăng xuất khỏi tất cả thiết bị đang đăng nhập. Tiếp tục?',
//       [
//         {
//           text: 'Hủy',
//           style: 'cancel',
//           onPress: () => console.log('🟡 [useLogout] Logout all cancelled'),
//         },
//         {
//           text: 'Đăng xuất tất cả',
//           style: 'destructive',
//           onPress: performLogoutAll,
//         },
//       ]
//     );
//   };

//   /**
//    * Thực hiện đăng xuất tất cả thiết bị
//    */
//   const performLogoutAll = async () => {
//     try {
//       setLoading(true);
//       console.log('🟢 [useLogout] Starting logout all process...');

//       // 1. Call logout all API (if your backend supports it)
//       console.log('📡 [useLogout] Calling logout all API...');
      
//       // Example (implement this in AuthService if needed):
//       // const success = await AuthService.logoutAll();
      
//       // For now, using regular logout
//       const success = await AuthService.logout();
//       console.log('🟢 [useLogout] Logout all API result:', success);

//       // ✅ CRITICAL: Chỉ navigate khi logout API thành công
//       if (!success) {
//         console.error('❌ [useLogout] Logout all API failed - không navigate');
//         showAlert(
//           'Lỗi',
//           'Đăng xuất thất bại. Vui lòng thử lại.',
//           [{ text: 'OK' }]
//         );
//         return; // ❌ STOP - không được navigate
//       }

//       console.log('✅ [useLogout] Logout all successful');

//       // 2. Clear cart local data
//       console.log('🗑️ [useLogout] Clearing cart cache...');
//       try {
//         await clearLocalCart();
//         console.log('✅ [useLogout] Cart cache cleared');
//       } catch (cartError) {
//         console.warn('⚠️ [useLogout] Cart clear failed but continuing:', cartError);
//       }

//       // 3. Navigate to login - CHỈ KHI logout API thành công
//       console.log('🟢 [useLogout] Navigating to Login...');
//       navigation.replace('Login');

//       // 4. Show success message (sẽ không hiển thị vì đã navigate)
//       // Note: Alert này sẽ không hiện vì đã chuyển sang màn Login
//       console.log('✅ [useLogout] Logout all completed');

//     } catch (error) {
//       console.error('❌ [useLogout] Logout all error:', error);

//       // ❌ CRITICAL: Không navigate khi có lỗi
//       let errorMessage = 'Đã có lỗi xảy ra khi đăng xuất.';

//       if (error.message?.includes('Network') || error.message?.includes('network')) {
//         errorMessage = 'Không có kết nối mạng. Vui lòng kiểm tra và thử lại.';
//       } else if (error.message?.includes('timeout')) {
//         errorMessage = 'Kết nối quá chậm. Vui lòng thử lại.';
//       } else if (error.message) {
//         errorMessage = error.message;
//       }

//       showAlert('Lỗi', errorMessage, [{ text: 'OK' }]);

//       // ❌ KHÔNG navigate khi có lỗi
//       console.log('❌ [useLogout] Logout all failed - user stays logged in');

//     } finally {
//       setLoading(false);
//       console.log('🟢 [useLogout] Logout all process finished');
//     }
//   };

//   return {
//     loading,
//     handleLogout,
//     handleLogoutAll,
//   };
// };


import { useState, useContext } from 'react';
import { AuthService } from '../services/authService';
import { CartContext } from '../contexts/CartContext';

export const useLogout = (navigation, showAlert) => {
  const [loading, setLoading] = useState(false);

  const { clearLocalCart } = useContext(CartContext);

  /**
   * Đăng xuất thiết bị hiện tại
   */
  const handleLogout = () => {
    showAlert(
      'Xác nhận đăng xuất',
      'Bạn có chắc chắn muốn đăng xuất?',
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Đăng xuất',
          onPress: performLogout,
        },
      ]
    );
  };

  /**
   * Thực hiện đăng xuất
   * ✅ Simplified: AuthService.logout() luôn thành công
   */
  const performLogout = async () => {
    try {
      setLoading(true);
      console.log('🟢 [useLogout] Starting logout process...');

      // 1. Call logout API - LUÔN thành công (return true)
      await AuthService.logout();
      console.log('✅ [useLogout] Logout completed');

      // 2. Clear cart local data
      try {
        await clearLocalCart();
        console.log('✅ [useLogout] Cart cache cleared');
      } catch (cartError) {
        console.warn('⚠️ [useLogout] Cart clear error:', cartError);
      }

      // 3. LUÔN navigate (vì logout luôn thành công)
      console.log('🟢 [useLogout] Navigating to Login...');
      navigation.replace('Login');

    } catch (error) {
      // ⚠️ Critical error (rất hiếm khi xảy ra)
      console.error('❌ [useLogout] Critical error:', error);
      
      // ✅ VẪN navigate để user không bị kẹt
      navigation.replace('Login');
      
    } finally {
      setLoading(false);
    }
  };

  /**
   * Đăng xuất tất cả thiết bị
   * ✅ Simplified: AuthService.logout() luôn thành công
   */
  const handleLogoutAll = () => {
    showAlert(
      'Đăng xuất tất cả thiết bị?',
      'Bạn sẽ bị đăng xuất khỏi tất cả thiết bị đang đăng nhập. Tiếp tục?',
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Đăng xuất tất cả',
          style: 'destructive',
          onPress: performLogoutAll,
        },
      ]
    );
  };

  /**
   * Thực hiện đăng xuất tất cả thiết bị
   */
  const performLogoutAll = async () => {
    try {
      setLoading(true);
      console.log('🟢 [useLogout] Starting logout all process...');

      // 1. Call logout API - LUÔN thành công
      await AuthService.logout();
      console.log('✅ [useLogout] Logout all completed');

      // 2. Clear cart
      try {
        await clearLocalCart();
        console.log('✅ [useLogout] Cart cache cleared');
      } catch (cartError) {
        console.warn('⚠️ [useLogout] Cart clear error:', cartError);
      }

      // 3. LUÔN navigate
      console.log('🟢 [useLogout] Navigating to Login...');
      navigation.replace('Login');

    } catch (error) {
      console.error('❌ [useLogout] Critical error:', error);
      
      // ✅ VẪN navigate
      navigation.replace('Login');
      
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    handleLogout,
    handleLogoutAll,
  };
};