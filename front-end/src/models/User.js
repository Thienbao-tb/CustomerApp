export class User {
  constructor(data = {}) {
    this.id = data.id || 0;
    this.username = data.username || '';
    this.type = data.type || 0;
    this.status = data.status || 0;
    this.id_customer = data.id_customer || null;
  }

  static fromJson(json) {
    return new User(json);
  }

  toJson() {
    return {
      id: this.id,
      username: this.username,
      type: this.type,
      status: this.status,
      id_customer: this.id_customer,
    };
  }
}