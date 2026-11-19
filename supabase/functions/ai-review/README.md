# ai-review

Edge Function that builds a user's last 30 days of training (plus PRs, body weight, measurements and, with consent, up to 4 progress photos the user picks) on the server and asks Claude (`claude-opus-5-5`, constant `MODEL` in `index.ts`) for a review. Stores it in `ai_reviews`; limit 1 per user per 24 h.

## Deploy

1. Apply the migrations `20261118130000_body_photos.sql` and `20261118140000_ai_reviews.sql` (SQL editor or `supabase db push`).
2. Log in and link the project once:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   ```
3. Set the Anthropic key (get one at https://platform.claude.com):
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   ```
4. Deploy:
   ```bash
   npx supabase functions deploy ai-review
   ```
   If every call fails with `401 Invalid JWT` (projects on the new JWT signing keys), deploy with `--no-verify-jwt`. The function checks the caller's token itself with `auth.getUser`.

`SUPABASE_URL` and the service key (`SUPABASE_SECRET_KEYS` or the legacy `SUPABASE_SERVICE_ROLE_KEY`) are provided by Supabase automatically.

Logs: Dashboard > Edge Functions > ai-review > Logs.
