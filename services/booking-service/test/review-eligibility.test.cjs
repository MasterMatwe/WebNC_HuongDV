require('reflect-metadata');

const assert = require('node:assert/strict');
const test = require('node:test');
const { BookingService } = require('../dist/booking/booking.service.js');

const completedBooking = {
  id: 'booking-completed',
  guestId: 'guest-1',
  homestayId: 'homestay-1',
  homestayTitle: 'Nhà nghỉ',
  hostId: 'host-1',
  status: 'COMPLETED',
};

function createService(booking) {
  return new BookingService(
    { findById: async () => booking },
    {}
  );
}

test('review eligibility requires the booking guest, homestay, and COMPLETED status', async () => {
  const service = createService(completedBooking);

  assert.deepEqual(
    await service.getReviewEligibility(
      'booking-completed',
      'guest-1',
      'homestay-1'
    ),
    {
      eligible: true,
      homestayTitle: 'Nhà nghỉ',
      hostId: 'host-1',
    }
  );
  assert.deepEqual(
    await service.getReviewEligibility(
      'booking-completed',
      'another-guest',
      'homestay-1'
    ),
    { eligible: false }
  );
  assert.deepEqual(
    await service.getReviewEligibility(
      'booking-completed',
      'guest-1',
      'another-homestay'
    ),
    { eligible: false }
  );
  assert.deepEqual(
    await createService({ ...completedBooking, status: 'CONFIRMED' })
      .getReviewEligibility('booking-completed', 'guest-1', 'homestay-1'),
    { eligible: false }
  );
  assert.deepEqual(
    await createService(null).getReviewEligibility(
      'missing-booking',
      'guest-1',
      'homestay-1'
    ),
    { eligible: false }
  );
});
