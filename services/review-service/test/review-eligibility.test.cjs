require('reflect-metadata');

const assert = require('node:assert/strict');
const test = require('node:test');
const { ReviewService } = require('../dist/review/review.service.js');

const input = {
  bookingId: 'booking-completed',
  homestayId: 'homestay-1',
  criteria: {
    cleanliness: 5,
    location: 4,
    communication: 5,
    value: 4,
  },
  comment: 'Một kỳ nghỉ rất thoải mái và đáng nhớ.',
};
const author = { userId: 'guest-1', userName: 'Test Guest' };

function createRepository(existingReview = null) {
  return {
    created: null,
    findByBookingId: async () => existingReview,
    create: async function (review) {
      this.created = review;
      return review;
    },
  };
}

function mockEligibilityResponse(data) {
  const originalFetch = global.fetch;
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    if (String(url).includes('/review-eligibility?')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, data }),
      };
    }
    return { ok: true, status: 204 };
  };
  return {
    requests,
    restore() {
      global.fetch = originalFetch;
    },
  };
}

test('rejects reviews when the booking service says the booking is not eligible', async (t) => {
  const fetchMock = mockEligibilityResponse({ eligible: false });
  t.after(fetchMock.restore);
  const repository = createRepository();
  const service = new ReviewService(repository);

  await assert.rejects(service.createReview(input, author), (error) => {
    assert.equal(error.getStatus(), 403);
    return true;
  });
  assert.equal(repository.created, null);
});

test('uses verified booking details and allows only one review per booking', async (t) => {
  const fetchMock = mockEligibilityResponse({
    eligible: true,
    homestayTitle: 'Verified homestay',
    hostId: 'verified-host',
  });
  t.after(fetchMock.restore);
  const repository = createRepository();
  const service = new ReviewService(repository);

  const saved = await service.createReview(input, author);

  assert.equal(saved.bookingId, input.bookingId);
  assert.equal(saved.homestayTitle, 'Verified homestay');
  assert.equal(repository.created.guestId, author.userId);
  assert.equal(fetchMock.requests.length, 2);
  assert.equal(
    JSON.parse(fetchMock.requests[1].options.body).userId,
    'verified-host'
  );

  const duplicateRepository = createRepository({
    id: 'existing-review',
    bookingId: input.bookingId,
  });
  const duplicateService = new ReviewService(duplicateRepository);
  await assert.rejects(
    duplicateService.createReview(input, author),
    (error) => {
      assert.equal(error.getStatus(), 409);
      return true;
    }
  );
  assert.equal(duplicateRepository.created, null);
});
