/**
 * Reply templates shown in the guides. Every one must pass checkReply()
 * with dental rules; see templates.test.ts.
 */
export interface ReplyTemplate {
  situation: string;
  reply: string;
}

export const negativeReviewTemplates: ReplyTemplate[] = [
  {
    situation: "Long wait times",
    reply:
      "Thank you for taking the time to write this. We work hard to keep the schedule on time, and we’re sorry to read that this fell short. We’d really like to hear more. Please call the office and ask for our practice manager.",
  },
  {
    situation: "A billing complaint",
    reply:
      "We’re sorry to read this. Questions like this deserve a clear answer in private, and we’re happy to go through everything with you. Please call the office and ask for our office manager.",
  },
  {
    situation: "A rude or unhelpful team member",
    reply:
      "Thank you for telling us. Everyone who calls or walks in should feel welcome, and this isn’t the experience we want for anyone. Our practice manager would like to hear more. Please call the office when it suits you.",
  },
  {
    situation: "Unhappy with a result",
    reply:
      "We’re sorry to read this, and we take it seriously. We can’t discuss anyone’s care in a public reply, but we would welcome the chance to talk. Please call the office and ask to speak with the doctor.",
  },
  {
    situation: "A review you don’t recognize",
    reply:
      "Thank you for your feedback. We take every comment seriously and would like to understand what happened. Please call the office and ask for our practice manager so we can talk it through.",
  },
];

/** The happy and unhappy examples in "Can a dentist respond to Google reviews?". */
export const positiveExample = {
  review: "Dr. Patel was so gentle with my crown replacement. Highly recommend!",
  unsafe: "Thanks Sarah! So glad your crown replacement went well. See you at your six-month cleaning!",
  safe: "Thank you for the kind words! Our team works hard to make everyone feel calm and comfortable, and reading this made our day.",
};

export const negativeExample = {
  review: "Waited 40 minutes past my appointment and then got charged more than I was quoted.",
  unsafe:
    "Sorry, Mark. Your appointment ran late because the patient before you needed an emergency extraction, and your insurance didn’t cover the full cost of the filling.",
  safe: "We’re sorry to read this. We work hard to keep the schedule on time and to explain everything up front, and we’d like to hear more. Please call the office and ask for our practice manager.",
};
