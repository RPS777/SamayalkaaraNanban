-- Nanban, the talking character. Run after 0006.

alter table public.profiles
  -- What he speaks. Tanglish is Tamil mixed with English, shown in English letters
  add column nanban_language text not null default 'en-IN' check (nanban_language in ('en-IN', 'ta-IN', 'hi-IN', 'tanglish')),
  -- Show him on every screen. Meeting him and Cook with me always have him
  add column nanban_on boolean not null default true;

-- People who already use Tamil screens hear Tamil
update public.profiles set nanban_language = 'ta-IN' where language = 'ta-IN';
