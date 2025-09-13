import BusinessRule from './BusinessRule.js';

export default class AdultSupervisionRule extends BusinessRule {
  constructor() {
    super(
      'ADULT_SUPERVISION_REQUIRED',
      'Child and Infant tickets cannot be purchased without at least one Adult ticket'
    );
  }

  check(context) {
    const { ticketSummary } = context;
    const hasAdults = ticketSummary.ADULT > 0;
    const hasMinors = ticketSummary.CHILD > 0 || ticketSummary.INFANT > 0;

    if (hasMinors && !hasAdults) {
      return this.createViolation({
        adults: ticketSummary.ADULT,
        children: ticketSummary.CHILD,
        infants: ticketSummary.INFANT
      });
    }
    return null;
  }
}