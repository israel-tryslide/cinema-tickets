import BusinessRule from './BusinessRule.js';

export default class MaxTicketsRule extends BusinessRule {
  constructor(maxTickets = 25) {
    super(
      'TICKET_LIMIT_EXCEEDED',
      `Cannot purchase more than ${maxTickets} tickets at a time`
    );
    this.maxTickets = maxTickets;
  }

  check(context) {
    const totalTickets = context.totalTickets;
    if (totalTickets > this.maxTickets) {
      return this.createViolation({
        requested: totalTickets,
        maximum: this.maxTickets
      });
    }
    return null;
  }
}