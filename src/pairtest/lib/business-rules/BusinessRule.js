export default class BusinessRule {
  constructor(code, message) {
    this.code = code;
    this.message = message;
  }

  check(context) {
    throw new Error('Subclasses must implement check method');
  }

  createViolation(details = {}) {
    return { code: this.code, message: this.message, details };
  }
}