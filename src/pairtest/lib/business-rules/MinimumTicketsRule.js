import BusinessRule from './BusinessRule.js';

export default class MinimumTicketsRule extends BusinessRule {
  constructor() {
    super(
      'NO_TICKETS_REQUESTED',
      'Must purchase at least one ticket'
    );
  }

  check(context) {
    if (context.totalTickets === 0) {
      return this.createViolation();
    }
    return null;
  }
}