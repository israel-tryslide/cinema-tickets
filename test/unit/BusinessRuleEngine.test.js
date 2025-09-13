import { expect } from 'chai';
import BusinessRuleEngine from '../../src/pairtest/lib/business-rules/BusinessRuleEngine.js';

describe('BusinessRuleEngine - Unit Tests', () => {
  let ruleEngine;

  beforeEach(() => {
    ruleEngine = new BusinessRuleEngine();
  });

  it('should pass validation for valid ticket combination', () => {
    const context = {
      ticketSummary: { ADULT: 2, CHILD: 1, INFANT: 1 },
      totalTickets: 4
    };

    const result = ruleEngine.validate(context);

    expect(result.isValid).to.be.true;
  });

  it('should fail validation when exceeding ticket limit', () => {
    const context = {
      ticketSummary: { ADULT: 26, CHILD: 0, INFANT: 0 },
      totalTickets: 26
    };

    const result = ruleEngine.validate(context);

    expect(result.isValid).to.be.false;
    expect(result.getFirstViolation().code).to.equal('TICKET_LIMIT_EXCEEDED');
  });

  it('should fail validation when children without adults', () => {
    const context = {
      ticketSummary: { ADULT: 0, CHILD: 2, INFANT: 0 },
      totalTickets: 2
    };

    const result = ruleEngine.validate(context);

    expect(result.isValid).to.be.false;
    expect(result.getFirstViolation().code).to.equal('ADULT_SUPERVISION_REQUIRED');
  });

  it('should allow custom rules', () => {
    class CustomRule {
      constructor() {
        this.code = 'CUSTOM_RULE';
        this.message = 'Custom validation failed';
      }
      
      check(context) {
        if (context.totalTickets === 5) {
          return { code: this.code, message: this.message, details: {} };
        }
        return null;
      }
    }

    const engineWithCustomRule = new BusinessRuleEngine([new CustomRule()]);
    const context = {
      ticketSummary: { ADULT: 5, CHILD: 0, INFANT: 0 },
      totalTickets: 5
    };

    const result = engineWithCustomRule.validate(context);

    expect(result.isValid).to.be.false;
    expect(result.getFirstViolation().code).to.equal('CUSTOM_RULE');
  });
});