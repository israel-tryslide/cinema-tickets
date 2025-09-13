export default class ValidationResult {
  constructor(isValid, violations = []) {
    this.isValid = isValid;
    this.violations = violations;
  }

  static success() {
    return new ValidationResult(true);
  }

  static failure(violation) {
    return new ValidationResult(false, [violation]);
  }

  addViolation(violation) {
    return new ValidationResult(false, [...this.violations, violation]);
  }

  getFirstViolation() {
    return this.violations[0];
  }
}