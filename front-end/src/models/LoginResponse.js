import { LoginData } from './LoginData';

export class LoginResponse {
  constructor(data = {}) {
    this.success = data.success || false;
    this.message = data.message || '';
    this.data = data.data ? LoginData.fromJson(data.data) : null;
  }

  static fromJson(json) {
    return new LoginResponse(json);
  }

  toJson() {
    return {
      success: this.success,
      message: this.message,
      data: this.data ? this.data.toJson() : null,
    };
  }
}