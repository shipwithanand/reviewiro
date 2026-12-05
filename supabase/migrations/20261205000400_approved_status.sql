-- A reply an owner approved that is waiting to go to Google.
--
-- Until Google access is switched on (and whenever a post has to be retried),
-- an approved reply waits here. The Google package posts it later and moves
-- the review on to 'posted'.
--
-- On its own file because Postgres can't use a new enum value in the same
-- transaction that adds it.

alter type public.review_status add value if not exists 'approved' after 'awaiting_approval';
