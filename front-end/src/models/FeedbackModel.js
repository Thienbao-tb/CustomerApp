// models/Feedback.js
export class FeedbackModel {
  constructor(data = {}) {
    this.id = data.id || null;
    this.customer_id = data.customer_id || null;
    this.subject = data.subject || '';
    this.content = data.content || '';
    this.is_anonymous = data.is_anonymous || false;
    this.app_version = data.app_version || '';
    this.device_info = data.device_info || '';
    this.status = data.status || 'new';
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
  }

  // Chuyển đổi sang payload để gửi API
  toPayload() {
    return {
      subject: this.subject,
      content: this.content,
      is_anonymous: this.is_anonymous,
      app_version: this.app_version,
      device_info: this.device_info,
    };
  }
}

// Mapping từ topic sang subject
export const TopicToSubjectMap = {
  1: 'Chất lượng sản phẩm',
  2: 'Dịch vụ khách hàng',
  3: 'Giao hàng',
  4: 'Giá cả',
  5: 'Website/Ứng dụng',
  6: 'Khác',
};