/** Shared by the form (browser) and its parser (server). */

/** The hidden field bots fill in and people never see. */
export const HONEYPOT_FIELD = "website";

/** Where the form can be, so we know which page brought someone in. */
export const WAITLIST_SOURCES = ["home", "early-access", "popup", "check-up"] as const;
export type WaitlistSource = (typeof WAITLIST_SOURCES)[number];
