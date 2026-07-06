const test = require('node:test');
const assert = require('node:assert/strict');
const services = require('./logic');

test('detects bookable slot state', () => {
  const slot = {
    id: 'slot-1',
    status: 'active',
    availableSeats: 2,
    startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString()
  };

  assert.equal(services.getSlotAvailabilityState(slot), 'bookable');
  assert.equal(services.isSlotBookable(slot), true);
  assert.equal(services.slotAvailabilityMessage(slot), '');
});

test('marks full and cancelled slots as unavailable', () => {
  const fullSlot = { status: 'full', availableSeats: 0, startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString() };
  const cancelledSlot = { status: 'cancelled', availableSeats: 4, startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString() };

  assert.equal(services.getSlotAvailabilityState(fullSlot), 'full');
  assert.equal(services.getSlotAvailabilityState(cancelledSlot), 'cancelled');
  assert.match(services.slotAvailabilityMessage(fullSlot), /закончились/i);
  assert.match(services.slotAvailabilityMessage(cancelledSlot), /отменён/i);
});

test('builds booking payload and validates input', () => {
  const payload = services.buildBookingRequest('11111111-1111-1111-1111-111111111111', 'rental', '   орехи   ');
  assert.deepEqual(payload, {
    slotId: '11111111-1111-1111-1111-111111111111',
    equipmentChoice: 'rental',
    allergies: 'орехи'
  });

  const validation = services.validateBookingForm({ equipmentChoice: '', allergies: 'x'.repeat(600) }, '11111111-1111-1111-1111-111111111111');
  assert.equal(validation.isValid, false);
  assert.match(validation.message, /до 500/i);
});

test('maps API errors for booking flow', () => {
  const conflict = services.mapBookingError({ status: 409 });
  const gone = services.mapBookingError({ status: 410 });

  assert.equal(conflict.type, 'availability');
  assert.equal(gone.retryAction, 'backToList');
});

test('formats booking status for the history screen', () => {
  assert.equal(services.getBookingStatusLabel('paid'), 'Оплачено');
  assert.equal(services.getBookingStatusClass('awaiting_payment'), 'awaiting-payment');
});
