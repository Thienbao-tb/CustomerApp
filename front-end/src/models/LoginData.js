import { User } from './User';
import { Customer } from './Customer';

export class LoginData {
  constructor(data = {}) {
    this.token = data.token || '';
    this.user = data.user ? User.fromJson(data.user) : new User();
    this.customer = data.customer ? Customer.fromJson(data.customer) : new Customer();
  }

  static fromJson(json) {
    return new LoginData(json);
  }

  toJson() {
    return {
      token: this.token,
      user: this.user.toJson(),
      customer: this.customer.toJson(),
    };
  }
}