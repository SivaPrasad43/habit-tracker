-- An upsert through the data API writes every column it is given, the key included. The policy
-- still keeps people from handing a reminder to somebody else.
grant update (user_id, remind_at) on public.reminders to authenticated;
