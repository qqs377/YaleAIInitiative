# Yale Cores AI Initiative — Community Platform (demo)

This is a static website hosted on GitHub Pages, with Supabase as the backend. It uses the same Supabase project as the To-do List app. Every database object here starts with `aii_`, so it won't clash with the To-do tables.

## Files
| File | Purpose |
|---|---|
| `index.html` | Every page of the site (it is a single-page app with hash routes such as `#board` and `#tutorials`) |
| `styles.css` | Styles |
| `js/config.js` | Supabase URL and anon key, plus the category lists and form fields. **Edit the lists here.** |
| `js/utils.js` | Shared helpers: escaping, modal, forms, video embeds, calendar (.ics) files |
| `js/app.js` | Router, home dashboard, join form |
| `js/events.js`, `highlights.js`, `board.js`, `tutorials.js`, `resources.js` | One file per section (`resources.js` also holds the Core Directory) |
| `js/admin.js` | Organizer panel at `#admin` |
| `supabase_setup.sql` | Tables, security rules, functions and sample content |

## Setup
1. Open `supabase_setup.sql` and go to **Section 6** at the bottom. Replace `CHANGE-ME-to-a-long-passcode` with your organizer passcode.
2. In Supabase, go to **SQL Editor → New query**, paste the whole file and click **Run**.
3. Push the files to a GitHub repo. Then go to **Settings → Pages → Deploy from branch** (`main`, `/root`).
4. Open `https://<user>.github.io/<repo>/#admin` and log in with the passcode. From there you can edit or delete the sample content.

## How it works
- **Events & News**: only organizers can post these. Visitors can add events to their calendar with a `.ics` file.
- **Highlights, Tutorials, Resources, Core Directory**: anyone can submit. Submissions stay hidden until an organizer approves them in `#admin`.
- **Community Board**: anonymous posts and replies, with no login.
  - Readers can click "Me too" on a post to upvote it.
  - Each author's browser keeps a private key. With it, the author can mark the post resolved, mark a reply as helpful, or delete their own post.
  - Organizers can pin, hide or delete any post.
- **Join**: sign-ups are visible only to organizers. The organizer panel can export them as CSV.
- **Tutorial videos** can be:
  - a YouTube or Vimeo link, or
  - a video file committed to the repo (e.g. `videos/intro.mp4`, entered as `videos/intro.mp4`).
  GitHub blocks files over 100 MB, so use YouTube for long videos.

## Security notes
- The anon key is public by design. Row Level Security controls what it can do:
  - It can only **read** published content.
  - It can **submit** items, which arrive unapproved.
  - It can **sign up** new members.
  - Every other action goes through database functions. These check either the author's key or the organizer passcode, which is stored as a bcrypt hash.
- Running the SQL file again is safe. However, it **resets the organizer passcode** to whatever Section 6 contains.
- There is a basic flood limit: 10 new posts or 20 replies per minute across the whole site. If spam becomes a problem, consider adding Supabase Auth or a CAPTCHA.
