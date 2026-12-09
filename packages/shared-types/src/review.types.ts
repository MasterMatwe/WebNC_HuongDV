export interface ReviewCriteriaScores {
  cleanliness: number; // 1-5
  location: number; // 1-5
  communication: number; // 1-5
  value: number; // 1-5
}

export interface ReviewHostReply {
  hostId: string;
  hostName: string;
  content: string;
  repliedAt: string;
}

export interface Review {
  id: string;
  bookingId?: string;
  homestayId: string;
  homestayTitle?: string;
  guestId: string;
  guestName: string;
  overallRating: number; // 1.0 - 5.0
  criteria: ReviewCriteriaScores;
  comment: string;
  hostReply?: ReviewHostReply;
  createdAt: string;
  updatedAt: string;
}

export interface HomestayRatingSummary {
  homestayId: string;
  totalReviews: number;
  averageRating: number;
  criteriaAverages: ReviewCriteriaScores;
}

export interface HomestayReviewsResponse {
  summary: HomestayRatingSummary;
  items: Review[];
}
