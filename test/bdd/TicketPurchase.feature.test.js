import { expect, use } from 'chai';
import sinonChai from 'sinon-chai';
import sinon from 'sinon';
import TicketService from '../../src/pairtest/TicketService.js';
import TicketTypeRequest from '../../src/pairtest/lib/TicketTypeRequest.js';
import InvalidPurchaseException from '../../src/pairtest/lib/InvalidPurchaseException.js';
import TicketPaymentService from '../../src/thirdparty/paymentgateway/TicketPaymentService.js';
import SeatReservationService from '../../src/thirdparty/seatbooking/SeatReservationService.js';

use(sinonChai);

describe('Senior Ticket Purchase Feature (BDD)', () => {
  let ticketService;
  let paymentService;
  let seatReservationService;

  beforeEach(() => {
    paymentService = sinon.createStubInstance(TicketPaymentService);
    seatReservationService = sinon.createStubInstance(SeatReservationService);
    ticketService = new TicketService(paymentService, seatReservationService);
  });

  describe('Feature: Enhanced error handling with error codes', () => {
    describe('Scenario: Invalid account provides detailed error information', () => {
      it('Given an invalid account ID, When purchase is attempted, Then detailed error with code is returned', () => {
        // Given
        const adultTicket = new TicketTypeRequest('ADULT', 1);
        const invalidAccountId = -1;

        // When & Then
        try {
          ticketService.purchaseTickets(invalidAccountId, adultTicket);
          expect.fail('Should have thrown exception');
        } catch (error) {
          expect(error).to.be.instanceOf(InvalidPurchaseException);
          expect(error.code).to.equal('ACCOUNT_ID_INVALID');
          expect(error.message).to.include('positive integer');
          expect(error.details.provided).to.equal(-1);
        }

        expect(paymentService.makePayment).to.not.have.been.called;
      });
    });

    describe('Scenario: Ticket limit exceeded provides specific details', () => {
      it('Given more than 25 tickets requested, When purchase is attempted, Then error includes requested and maximum counts', () => {
        // Given
        const tooManyTickets = new TicketTypeRequest('ADULT', 26);
        const accountId = 123;

        // When & Then
        try {
          ticketService.purchaseTickets(accountId, tooManyTickets);
          expect.fail('Should have thrown exception');
        } catch (error) {
          expect(error.code).to.equal('TICKET_LIMIT_EXCEEDED');
          expect(error.details.requested).to.equal(26);
          expect(error.details.maximum).to.equal(25);
        }
      });
    });
  });

  describe('Feature: Business rule flexibility', () => {
    describe('Scenario: Complex family booking with proper validation', () => {
      it('Given a large family wants to book tickets, When they request valid combination, Then booking succeeds with correct calculations', () => {
        // Given
        const adults = new TicketTypeRequest('ADULT', 4);
        const children = new TicketTypeRequest('CHILD', 3);
        const infants = new TicketTypeRequest('INFANT', 2);
        const accountId = 456;

        // When
        expect(() => ticketService.purchaseTickets(accountId, adults, children, infants))
          .to.not.throw();

        // Then
        expect(paymentService.makePayment).to.have.been.calledWith(456, 145); // (4*25) + (3*15) + (2*0)
        expect(seatReservationService.reserveSeat).to.have.been.calledWith(456, 7); // 4 adults + 3 children
      });
    });
  });

    describe('Feature: Ticket Limit Enforcement', () => {
    describe('Scenario: Customer attempts to purchase more than 25 tickets', () => {
      it('Given a customer wants to buy 26 or more tickets, When they make the purchase, Then the system should reject it with ticket limit details', () => {
        // Given
        const tooManyAdults = new TicketTypeRequest('ADULT', 26);
        const accountId = 200;

        // When & Then
        try {
          ticketService.purchaseTickets(accountId, tooManyAdults);
          expect.fail('Should have thrown exception');
        } catch (error) {
          expect(error.code).to.equal('TICKET_LIMIT_EXCEEDED');
          expect(error.details.requested).to.equal(26);
          expect(error.details.maximum).to.equal(25);
        }

        expect(paymentService.makePayment).to.not.have.been.called;
        expect(seatReservationService.reserveSeat).to.not.have.been.called;
      });
    });

    describe('Scenario: Customer purchases exactly the maximum allowed tickets', () => {
      it('Given a customer wants to buy exactly 25 tickets, When they make the purchase, Then the system should process it successfully', () => {
        // Given
        const maxAdults = new TicketTypeRequest('ADULT', 20);
        const someChildren = new TicketTypeRequest('CHILD', 5); // Total: 25
        const accountId = 300;

        // When
        expect(() => ticketService.purchaseTickets(accountId, maxAdults, someChildren))
          .to.not.throw();

        // Then
        expect(paymentService.makePayment).to.have.been.calledWith(accountId, 575); // (20*25) + (5*15)
        expect(seatReservationService.reserveSeat).to.have.been.calledWith(accountId, 25);
      });
    });
  });

  describe('Feature: Pricing and Payment Processing', () => {
    describe('Scenario: Adult-only purchase', () => {
      it('Given a business traveler wants adult tickets only, When they make the purchase, Then correct payment should be processed', () => {
        // Given
        const adultTickets = new TicketTypeRequest('ADULT', 3);
        const accountId = 500;

        // When
        ticketService.purchaseTickets(accountId, adultTickets);

        // Then
        expect(paymentService.makePayment).to.have.been.calledOnce;
        expect(paymentService.makePayment).to.have.been.calledWith(accountId, 75); // 3 * 25
        expect(seatReservationService.reserveSeat).to.have.been.calledWith(accountId, 3);
      });
    });

    describe('Scenario: Family with free infant tickets', () => {
      it('Given a family wants adults and infants, When they make the purchase, Then infants should be free but adults charged', () => {
        // Given
        const adultTickets = new TicketTypeRequest('ADULT', 2);
        const infantTickets = new TicketTypeRequest('INFANT', 3);
        const accountId = 600;

        // When
        ticketService.purchaseTickets(accountId, adultTickets, infantTickets);

        // Then
        expect(paymentService.makePayment).to.have.been.calledWith(accountId, 50); // 2 * 25, infants free
        expect(seatReservationService.reserveSeat).to.have.been.calledWith(accountId, 2); // Only adults get seats
      });
    });
  });

  describe('Feature: Real-world Scenarios', () => {
    describe('Scenario: Typical family vacation', () => {
      it('Given a family of 2 adults, 2 children, and 1 infant books tickets, When they purchase, Then everything should work correctly', () => {
        // Given
        const adults = new TicketTypeRequest('ADULT', 2);
        const children = new TicketTypeRequest('CHILD', 2);
        const infant = new TicketTypeRequest('INFANT', 1);
        const accountId = 1001;

        // When
        expect(() => ticketService.purchaseTickets(accountId, adults, children, infant))
          .to.not.throw();

        // Then
        expect(paymentService.makePayment).to.have.been.calledWith(accountId, 80); // (2*25) + (2*15) + 0
        expect(seatReservationService.reserveSeat).to.have.been.calledWith(accountId, 4); // 2 adults + 2 children
      });
    });
  });

   describe('Feature: Adult Supervision Requirement', () => {
    describe('Scenario: Attempting to purchase child tickets without adult supervision', () => {
      it('Given a customer wants to buy child tickets only, When they make the purchase, Then the system should reject it requiring adult supervision', () => {
        // Given
        const childTickets = new TicketTypeRequest('CHILD', 2);
        const accountId = 123;

        // When & Then
        expect(() => ticketService.purchaseTickets(accountId, childTickets))
          .to.throw(InvalidPurchaseException)
          .with.property('code', 'ADULT_SUPERVISION_REQUIRED');

        // And payment and seat services should not be called
        expect(paymentService.makePayment).to.not.have.been.called;
        expect(seatReservationService.reserveSeat).to.not.have.been.called;
      });
    });

    describe('Scenario: Attempting to purchase infant tickets without adult supervision', () => {
      it('Given a customer wants to buy infant tickets only, When they make the purchase, Then the system should reject it requiring adult supervision', () => {
        // Given
        const infantTickets = new TicketTypeRequest('INFANT', 1);
        const accountId = 456;

        // When & Then
        expect(() => ticketService.purchaseTickets(accountId, infantTickets))
          .to.throw(InvalidPurchaseException)
          .with.property('code', 'ADULT_SUPERVISION_REQUIRED');

        expect(paymentService.makePayment).to.not.have.been.called;
        expect(seatReservationService.reserveSeat).to.not.have.been.called;
      });
    });

    describe('Scenario: Attempting to purchase mixed children and infant tickets without adult', () => {
      it('Given a customer wants to buy children and infant tickets without any adults, When they make the purchase, Then the system should reject it with detailed error information', () => {
        // Given
        const childTickets = new TicketTypeRequest('CHILD', 3);
        const infantTickets = new TicketTypeRequest('INFANT', 2);
        const accountId = 789;

        // When & Then
        try {
          ticketService.purchaseTickets(accountId, childTickets, infantTickets);
          expect.fail('Should have thrown exception');
        } catch (error) {
          expect(error.code).to.equal('ADULT_SUPERVISION_REQUIRED');
          expect(error.message).to.include('Adult ticket');
          expect(error.details.adults).to.equal(0);
          expect(error.details.children).to.equal(3);
          expect(error.details.infants).to.equal(2);
        }

        expect(paymentService.makePayment).to.not.have.been.called;
        expect(seatReservationService.reserveSeat).to.not.have.been.called;
      });
    });

    describe('Scenario: Successful purchase with proper adult supervision', () => {
      it('Given a family wants to book with adults, children, and infants, When they make the purchase, Then the system should process it successfully', () => {
        // Given
        const adultTickets = new TicketTypeRequest('ADULT', 2);
        const childTickets = new TicketTypeRequest('CHILD', 3);
        const infantTickets = new TicketTypeRequest('INFANT', 2);
        const accountId = 100;

        // When
        expect(() => ticketService.purchaseTickets(accountId, adultTickets, childTickets, infantTickets))
          .to.not.throw();

        // Then
        expect(paymentService.makePayment).to.have.been.calledWith(accountId, 95); // (2*25) + (3*15) + (2*0)
        expect(seatReservationService.reserveSeat).to.have.been.calledWith(accountId, 5); // 2 adults + 3 children
      });
    });
  });
});