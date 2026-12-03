-- Multi-select reasons for chat feedback (api/feedback.js, index.html).
--
-- After a 👍/👎 the chat now shows a checklist ("wrong information",
-- "too long", ...). The chosen keys are stored here; display text lives in
-- the UI so it can be reworded without touching data. api/feedback.js
-- validates the keys against its REASONS list; this column stays a plain
-- text[] so adding a reason later needs no migration.
alter table public.amasas_chat_feedback
  add column if not exists reasons text[];
