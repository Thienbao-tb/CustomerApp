// services/FeedbackService.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FeedbackModel } from '../models/FeedbackModel';
import { API_CONFIG } from '../constant/ApiConfig';

export const FeedbackService = {
  /**
   * Gửi feedback
   * @param {Object} feedbackData - Dữ liệu feedback
   * @returns {Promise<Object>}
   */
  async submitFeedback(feedbackData) {
    try {
      // Lấy token
      const token = await AsyncStorage.getItem('auth_token');
      
      const response = await fetch(API_CONFIG.FEEDBACK.SUBMIT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(feedbackData),
      });

      const result = await response.json();
      const { success, message, data } = result;
      
      if (success) {
        return {
          success: true,
          message: message || 'Gửi góp ý thành công',
          data: new FeedbackModel(data),
        };
      }
      
      return {
        success: false,
        message: message || 'Gửi góp ý thất bại',
        data: null,
      };
    } catch (error) {
      console.error('Error submitting feedback:', error);
      
      return {
        success: false,
        message: 'Không thể kết nối đến máy chủ',
        data: null,
      };
    }
  },

  /**
   * Lấy danh sách feedback của user
   * @returns {Promise<Object>}
   */
  // async getFeedbackHistory() {
  //   try {
  //     // Lấy token
  //     const token = await AsyncStorage.getItem('auth_token');
      
  //     const response = await fetch(`${API_BASE_URL}/feedback/history`, {
  //       method: 'GET',
  //       headers: {
  //         'Content-Type': 'application/json',
  //         'Authorization': `Bearer ${token}`,
  //       },
  //     });

  //     const result = await response.json();
  //     const { success, data } = result;
      
  //     if (success) {
  //       return {
  //         success: true,
  //         data: Array.isArray(data) 
  //           ? data.map(item => new FeedbackModel(item)) 
  //           : [],
  //       };
  //     }
      
  //     return { 
  //       success: false, 
  //       data: [] 
  //     };
  //   } catch (error) {
  //     console.error('Error fetching feedback history:', error);
  //     return { 
  //       success: false, 
  //       data: [] 
  //     };
  //   }
  // },
};