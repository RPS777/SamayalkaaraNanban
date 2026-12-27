# Go online

One person does this once, in about 30 to 45 minutes. Vercel, Supabase and Google change their screens now and then, so a button may have a slightly different name.

**What you will have:** two Vercel projects made from this one repo. The **backend** (FastAPI) runs in Seoul, next to our database. The **frontend** is the address people open.

**Type every key yourself,** only in Vercel. Never paste the Sarvam key into chat, GitHub or a screenshot.

After this, **every push to `main` changes the live app**. Other branches are never put online.

## Step 1. Before you start

- [ ] Everything is pushed to `main` on GitHub
- [x] The backend runs next to the database. Our Supabase project is in Seoul (`ap-northeast-2`), so `backend/vercel.json` says `icn1`. Change it if the database ever moves
- [ ] You have a Vercel account on the free **Hobby** plan, made with the GitHub account that owns the repo: https://vercel.com/signup
- [ ] `backend/.env` is open on your computer, to copy the values from

## Step 2. Backend

1. Open https://vercel.com/new. If the repo isn't listed, allow Vercel to see it on GitHub.
2. Next to **SamayalkaaraNanban**, click **Import**.
3. **Project Name:** `nanban-api`.
4. **Root Directory:** click **Edit** and choose `backend`. Vercel should now show **FastAPI**.
5. Open `backend/.env` in Notepad, select everything (Ctrl+A) and copy it (Ctrl+C). In Vercel, open **Environment Variables**, click the first **Key** box and paste (Ctrl+V). Vercel makes one line for each setting. Leave the lock switched on, and **Production and Preview** as it is. Check that these four are there:

| Name | Value |
|---|---|
| `FRONTEND_ORIGINS` | `http://localhost:5173` for now. You change it in step 4 |
| `SUPABASE_URL` | Same as on your computer |
| `SUPABASE_PUBLISHABLE_KEY` | Same as on your computer |
| `SARVAM_API_KEY` | Same as on your computer. **Secret** |

6. Click **Deploy** and wait.
7. Open the project and copy its address under **Domains**, such as `https://nanban-api.vercel.app`. Use this short one, not the long one with random letters.
8. Open that address with `/health` at the end. You should see `{"status":"ok"}`.

If it asks you to log in to Vercel, open **Settings → Deployment Protection** and choose **Standard Protection**, which leaves the main address open.

## Step 3. Frontend

1. Open https://vercel.com/new again and import the **same** repo.
2. **Project Name:** `nanban`, or another name you like. It becomes part of the address people see.
3. **Root Directory:** `frontend`. Vercel should show **Vite**.
4. Do the same with `frontend/.env.local`: copy everything and paste it into the first **Key** box. Then **change `VITE_API_URL`**, which still says localhost. These three are not secret:

| Name | Value |
|---|---|
| `VITE_API_URL` | The backend address from step 2, **without** a `/` at the end |
| `VITE_SUPABASE_URL` | Same as in `frontend/.env.local` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Same as in `frontend/.env.local` |

5. Click **Deploy**, then copy the short address under **Domains**. This is your **live address**.

Signing in doesn't work yet. Step 4 fixes that.

## Step 4. Let the parts trust each other

**In Vercel, backend project**
1. **Settings → Environment Variables:** change `FRONTEND_ORIGINS` to your live address, such as `https://nanban.vercel.app`. No `/` at the end. Your computer keeps using its own `.env`, so localhost still works there.
2. **Deployments:** open the menu on the newest one and choose **Redeploy**. A changed setting only counts after this.

**In Supabase**

3. **Authentication → URL Configuration → Site URL:** your live address.
4. **Redirect URLs:** add your live address with `/**` at the end, such as `https://nanban.vercel.app/**`. Keep the localhost one.

**In Google**

5. Open https://console.cloud.google.com/auth/clients, choose the web client, and add your live address under **Authorized JavaScript origins**. Leave the redirect address as it is.

## Step 5. Check on a computer

- [ ] The live address opens, and signing in with a Google **test user** works
- [ ] Refreshing on `/kitchen` shows the kitchen, not a "404" page
- [ ] `/privacy` opens without signing in
- [ ] Typing a grocery and saving it works

## Step 6. Check on phones

Try each one on an Android phone (Chrome) and an iPhone (Safari). Write down what goes wrong, with a screenshot.

- [ ] Sign in with Google
- [ ] Say groceries with the mic, from **Add** and straight from the big button on **Home**
- [ ] Get a dish, open the recipe, and start **Cook with me**
- [ ] Nanban's voice is heard. On an iPhone, also with the silent switch on
- [ ] The timer beeps, and the screen stays on
- [ ] Refuse the mic once: a clear message shows, and typing still works
- [ ] Slow internet: nothing looks stuck
- [ ] Tamil: every screen fits

Don't try "Delete my account" in an account you want to keep.

## Step 7. Let everyone in

Do this only when you are happy with the app. Until then, only Google test users should expect to sign in.

1. Put a public email address on the privacy page (`CONTACT_EMAIL` in `frontend/src/screens/Privacy.tsx`), and push.
2. In Google, **Branding:** home page is your live address, privacy policy is your live address with `/privacy`. Leave the logo empty, because a logo can start a review.
3. **Audience:** click **Publish app**.
4. Sign in with a Google account that was never on the test list.
5. Ask someone who has never seen the app to add groceries, get a dish and cook it.

## If something goes wrong

| What you see | What to do |
|---|---|
| "Can't reach the kitchen right now" on every screen | `FRONTEND_ORIGINS` must match the live address exactly: `https://`, no `/` at the end. Then redeploy the backend. Also check `VITE_API_URL`, and redeploy the frontend after changing it |
| After Google, you land on localhost | The Site URL or Redirect URLs in Supabase (step 4) |
| "The app is missing its Supabase settings" | A `VITE_` name is missing or misspelled. Fix it and redeploy the frontend |
| "You were signed out" right after signing in | `SUPABASE_URL` in the backend project is wrong |
| "My ears are busy right now" every time | The Sarvam key is missing or wrong, or credits have run out |
| The app got worse after a push | In that project, use **Instant Rollback** to go back to the last good version. Database files can't be rolled back |

For anything else, open the backend project's **Logs** in Vercel and copy the red line.

## After going online

- **Daily:** check the Sarvam balance. There is no limit per person, so anyone who signs in can use credits.
- **Every few days until judging ends:** open the app, because free Supabase projects pause after about 7 quiet days.

Checked against Vercel's documentation on Dec 27, 2026: [FastAPI](https://vercel.com/docs/frameworks/backend/fastapi), [Vite](https://vercel.com/docs/frameworks/frontend/vite), [regions](https://vercel.com/docs/functions/configuring-functions/region), [Git settings](https://vercel.com/docs/project-configuration/git-configuration), [protection](https://vercel.com/docs/deployment-protection).
