/**
 * Posting an approved reply to Google.
 *
 * The app approves replies through ReplyPublisher and doesn't care how they
 * reach Google. Until Google switches on Business Profile API access for
 * Reviewiro, notConnectedPublisher keeps every approved reply waiting
 * (review status 'approved'), and they post once a real publisher exists.
 */

export interface PublishInput {
  /** "accounts/123" */
  googleAccountName: string;
  /** "locations/456" */
  googleLocationName: string;
  googleReviewId: string;
  /** Exactly the checked draft. Never changed on the way. */
  body: string;
}

export type PublishResult =
  /** Google accepted it. Check it went live at about 1, 6 and 24 hours. */
  | { status: "posted"; postedAt: Date }
  /** Can't post yet (no Google access, or the connection needs a reconnect). Try again later. */
  | { status: "waiting"; reason: string }
  /** Google said no. */
  | { status: "failed"; reason: string };

export interface ReplyPublisher {
  publish(input: PublishInput): Promise<PublishResult>;
}

/** Used until Google access is switched on: everything waits. */
export const notConnectedPublisher: ReplyPublisher = {
  async publish() {
    return { status: "waiting", reason: "google_not_connected" };
  },
};
