import ValidationResult from '../ValidationResult.js';
import MaxTicketsRule from './MaxTicketsRule.js';
import AdultSupervisionRule from './AdultSupervisionRule.js';
import MinimumTicketsRule from './MinimumTicketsRule.js';

export default class BusinessRuleEngine {
  constructor(customRules = []) {
    this.rules = [
      new MinimumTicketsRule(),
      new MaxTicketsRule(),
      new AdultSupervisionRule(),
      ...customRules
    ];
  }

  validate(context) {
    for (const rule of this.rules) {
      const violation = rule.check(context);
      if (violation) {
        return ValidationResult.failure(violation);
      }
    }
    return ValidationResult.success();
  }
}