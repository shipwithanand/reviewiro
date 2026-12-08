-- The free review reply generator on the website shares check_up_usage
-- with the free check-up, so both tools' Google calls count against one
-- monthly budget.
--
--   "reviews" pulls a business's public reviews from Google (the same charge
--             as a check-up's details call).
--   "reply"   is one Claude call that drafts the replies.
--
-- Nothing about the business or its reviews is kept; only the kind, a
-- one-way hash of the visitor's address and the time, as before.

alter table public.check_up_usage drop constraint check_up_usage_kind_check;
alter table public.check_up_usage
  add constraint check_up_usage_kind_check check (kind in ('lookup', 'check', 'reviews', 'reply'));

comment on table public.check_up_usage is 'Counts free check-up and reply generator calls for rate limits. Server only.';
