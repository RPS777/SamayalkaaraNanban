# Supabase setup guide

Do this once per project, not once per person. One of you does it, then invites the other (step 9). Supabase changes its screens now and then, so a button may have a slightly different name.

**You will set up:** the account, project, database, Google login, a sample account for judges, and the settings our code needs.

## Keep these safe

| What | Where it goes | Can others see it? |
|---|---|---|
| Database password | Your password manager | **No** |
| Google client secret | Only in Supabase's Google settings | **No** |
| Secret key (`sb_secret_...`) | Nowhere. We don't use it | **No** |
| Project URL | `.env` files | Yes, it is safe |
| Publishable key (`sb_publishable_...`) | `.env` files | Yes, it is safe |

Never paste the first three into GitHub, chat or an AI assistant.

---

## Step 1. Create the account

1. Open https://supabase.com/dashboard and sign up with GitHub or email.
2. If it asks for an organization, name it `Samayalkaara Nanban`, choose **Personal** and the **Free** plan.

## Step 2. Create the project

Click **New project** and fill in:

| Setting | Choose |
|---|---|
| Name | `samayalkaara-nanban` |
| Database password | Click **Generate**, then save it in your password manager |
| Region | Ours is **Northeast Asia (Seoul)**. For a new project, **South Asia (Mumbai)** is closer. This can't be changed later. If you only see general regions, pick Asia-Pacific |
| Data API | **On**. Our backend needs it |
| Automatically expose new tables | **Off**. Our files give access table by table |
| Automatic RLS | **On**, if you see it. It is an extra safety net |

Click **Create new project** and wait until it is ready, usually a few minutes.

## Step 3. Create the database

Run three files **in this order**. For each one:

1. In the left menu, open **SQL Editor** and start a new query.
2. Open the file in VS Code, select all with Ctrl+A, copy it, and paste it into the editor.
3. Click **Run**. You should see "Success. No rows returned".

| Order | File | What it does |
|---|---|---|
| 1 | `supabase/migrations/0001_initial_schema.sql` | Tables, row rules, "I cooked this", budget totals |
| 2 | `supabase/migrations/0002_outside_food_estimate.sql` | Marks calories that the AI estimated |
| 3 | `supabase/migrations/0003_delete_account.sql` | Lets users delete their own account |
| 4 | `supabase/migrations/0004_columns_for_all_features.sql` | Adds columns for the remaining features |
| 5 | `supabase/migrations/0005_ingredient_rows.sql` | Fills the ingredient list. Check `docs/ingredient-check.md` first |
| 6 | `supabase/migrations/0006_cooking_and_basics.sql` | Finished kitchen basics, "I cooked this" with bought things, undo |

- **If Supabase warns** about row level security or a risky query, check that you pasted the right file, then continue. The files switch on row level security themselves.
- **"already exists"** means that file has already been run. Go to the next one.
- **Any other error:** stop, and copy the message.

## Step 4. Check the database

Paste `supabase/check_setup.sql` into a new query and run it. You should see **11 rows, all PASS**. It changes nothing, so you can run it any time.

| If this fails | Do this |
|---|---|
| Steps 1 to 6 | File 0001 didn't finish. Run it again and copy any error |
| Step 7 | Run file 0002 |
| Step 8 | Run file 0003 |
| Step 9 | Run file 0004 |
| Step 10 | Run file 0005 |
| Step 11 | Run file 0006 |

You can also open **Table Editor**. You should see eight tables. `ingredients` has 83 rows, and the others are empty until people use the app.

## Step 5. Tell Supabase where the app lives

Open **Authentication → URL Configuration**.

1. **Site URL:** `http://localhost:5173`
2. **Redirect URLs:** add `http://localhost:5173/**`
3. Save.

When the app is online, come back, change the Site URL to the live address and add `https://<live address>/**` to the list. Keep the localhost one so you can still work on your computer.

## Step 6. Google login

**Why Google?** Supabase's built-in email only sends to members of your own Supabase team, and only about 2 messages an hour. Real users would never get a confirmation email. Google login avoids that, and nobody needs a new password.

**In Supabase**
1. Open **Authentication → Sign In / Providers → Google**.
2. Copy the **Callback URL**. It looks like `https://<your project>.supabase.co/auth/v1/callback`. Leave this tab open.

**In Google**

3. Open https://console.cloud.google.com and create a project called `Samayalkaara Nanban`.
4. Open https://console.cloud.google.com/auth/overview and click **Get started**. App name: `Samayalkaara Nanban`. Support and contact email: yours. Audience: **External**.
5. Open **Data Access** and check these three are listed: `openid`, `userinfo.email`, `userinfo.profile`. Add any that are missing, and nothing else. Extra ones can need a long Google review.
6. Open **Clients → Create client** and choose **Web application**.
   - **Authorized JavaScript origins:** `http://localhost:5173`
   - **Authorized redirect URIs:** the Callback URL from step 2
7. Click **Create**. Copy the **Client ID** and **Client secret** straight away, because the secret may not be shown again.
8. Open **Audience**. Leave the status as **Testing**. Under **Test users**, click **Add users** and add the Google addresses of both teammates and anyone else who will try the app.

**Back in Supabase**

9. Switch **Google** on, paste the Client ID and Client secret, and save.

**Later, when the app is online**

Until you publish, only people on the test list should expect to sign in. Google needs a homepage and a privacy policy link first, so do this after the app is live and before Dec 29:

1. **Clients:** add the live address to **Authorized JavaScript origins**.
2. **Branding:** fill in the homepage (the live address) and the privacy policy link (a page we will add to the app). Leave the logo empty, because a logo can start a Google review.
3. **Audience:** click **Publish app**.

For the full click-by-click steps, see [go-online.md](go-online.md).

## Step 7. Email login, for the judges' account only

This account needs no data of its own. Judges can use the sample kitchen that every new customer gets.

1. Open **Authentication → Sign In / Providers → Email**.
2. Keep **Email** on, and keep **Confirm email** on. Turning confirmation off would let anyone sign up with someone else's email address.
3. Open **Authentication → Users → Add user → Create new user**.
4. Use an email such as `judge@example.com` and a new password you use nowhere else. Tick **Auto Confirm User**.
5. Save the password in your password manager. You will give it to the judges when you submit, not in the public README.

## Step 8. Copy the settings into the project

1. In Supabase, click **Connect** at the top of the project, or open **Settings → API Keys**.
2. Copy the **Project URL** and the **Publishable key**. If a key starts with `eyJ`, it is the old kind. Look for the one starting with `sb_publishable_`.
3. In the project's main folder, make your private settings files:

```powershell
Copy-Item backend\.env.example backend\.env
```

```powershell
Copy-Item frontend\.env.example frontend\.env.local
```

4. Fill them in, with no spaces or quotes:

`backend/.env`
```
SUPABASE_URL=https://<your project>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

`frontend/.env.local`
```
VITE_SUPABASE_URL=https://<your project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Git ignores both files, so they stay on your computer.

**Check the login keys:** open `https://<your project>.supabase.co/auth/v1/.well-known/jwks.json` in your browser. You should see text containing `"alg":"ES256"`. FastAPI uses this to check that a login is genuine. If the list is empty, open **Settings → JWT Keys** and tell whoever is building the login.

## Step 9. Invite your teammate

1. Open your organization's **Team** page and click **Invite**.
2. After they accept, they do step 8 on their own computer.

---

## Final checklist

- [ ] Project created, and the database password is saved
- [ ] Files 0001 to 0006 run
- [ ] `check_setup.sql` shows 10 PASS
- [ ] Site URL and redirect URL added
- [ ] Google login on, and both teammates added as test users
- [ ] Judges' account created
- [ ] `backend/.env` and `frontend/.env.local` filled in
- [ ] The login keys page shows `ES256`
- [ ] Teammate invited
- [ ] Later, once the app is online: publish the Google app (end of step 6)

The **Sign in with Google** button itself can only be tested once the login screen is built.

## Not needed for this project

- **Storage:** we never keep photos or recordings.
- **Realtime and Edge Functions:** FastAPI does this work.
- **The secret key:** FastAPI uses each user's own login, so the row rules always apply.

## Good to know

- **Free projects pause** after about 7 days with little activity. After you submit, open the app or the dashboard every day or two until judging ends. A paused project can be resumed from the dashboard.
- **Changing the database later:** never edit a file that has already been run. Add `0004_...sql` instead, run it, and commit it.
- **Supabase may show a security warning** about `use_ai_request` and `delete_my_account` being callable by signed-in users. That is on purpose: each one affects only the person calling it.

Checked against Supabase's documentation on Dec 26, 2026: [API keys](https://supabase.com/docs/guides/api/api-keys), [Google login](https://supabase.com/docs/guides/auth/social-login/auth-google), [email limits](https://supabase.com/docs/guides/auth/auth-smtp), [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [project pausing](https://supabase.com/docs/guides/platform/free-project-pausing).
