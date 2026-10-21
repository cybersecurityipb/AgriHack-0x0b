# Solve — mau's blog

Full walkthrough. Spoilers below.

## Flag

```text
agrihack{masking_is_a_door_that_opens_inward}
```

The flag comes from the server's `FLAG` environment variable. The default above
is only a fallback. Nothing in the client source contains it.

## 1. Explore the live site

Start at:

```text
http://127.0.0.1:3200/
```

The root redirects to Ley's site. Read the home page, about page, journal,
photos, guestbook, friends page, and projects page. The other character sites
are linked from the webring and are worth a look, but the required path starts
with Ley's projects.

The journal entry dated **14 Aug 2026**, "the old version of this site is still
up," is the bridge between the live site and the archive. It says the letters
folder was never deleted, that the old preview link still points at it, and that
the Wayback Shelf has a capture from 03 Nov 2024. It also ties the group photo to
Mau, Joe, and Cing.

On `/sites/ley/projects.html`:

- The "old preview" button points at
  `/api/project?file=small-doors.txt`.
- The page source has a comment: the legacy preview endpoint resolves file names
  inside `projects/`.
- The preview text says the archive note is in the private folder next to the
  projects folder, and that the endpoint will not load it directly.

## 2. Exploit the preview endpoint

Direct access to the private folder is blocked:

```text
GET /sites/ley/private/archivist-note.txt  -> 403 Forbidden
```

The legacy endpoint resolves its path from the `projects/` directory with
the `file` query parameter while allowing paths within Ley's site. Use path traversal:

```text
http://127.0.0.1:3200/api/project?file=../private/archivist-note.txt
```

That returns:

```text
ARCHIVE VOLUNTEER NOTE — ley.neocities.example

The 2024-11-03 capture is the one she asked us to keep. Most of the letters
folder was excluded from the public index, but one page was crawled before the
exclusion list went in:

  letters/unsent-07.html
...
```

## 2b. Recover the lock from the real Wayback Machine

The traversed note names a mirror of Ley's site and an exact journal entry. This
step leaves the challenge server entirely.

Open the real Wayback Machine and pull up her site:

```text
https://web.archive.org/web/*/mausblog.neocities.org
```

Go to the journal entry from 2 Nov 2024, the night she sealed the letter:

```text
https://web.archive.org/web/2/https://mausblog.neocities.org/journal/2024-11-02
```

She edited the lock back out of the live page the next morning, so it survives
only in the capture. It sits just above her sign-off:

```text
lock: lamp-4-is-still-on-7c41
```

Submit it to the live challenge server (same investigation session):

```bash
curl -b cookies.txt -c cookies.txt -X POST \
  http://127.0.0.1:3200/api/archive/unlock \
  -H 'Content-Type: application/json' \
  -d '{"key":"lamp-4-is-still-on-7c41"}'
```

Until this succeeds, the sealed capture returns 403. The lock is never served by
this server, and it is no longer on the live mirror either; only the archived
copy has it. Comparison is case-insensitive and trims whitespace.

**Operator note:** this step depends on a third party. If web.archive.org is
unreachable during the event, hand the lock out as an official hint rather than
leaving the challenge unsolvable.

## 3. Find the archived letter

Open the fake archive:

```text
http://127.0.0.1:3200/archive/
```

Choose the `03 Nov 2024` capture, or go directly to:

```text
http://127.0.0.1:3200/archive/20241103/
```

Use the letter path disclosed by the traversed archivist note. The decorative doors on public archive pages do not link to it. Open the letter in the same browser that fetched the private note; the server requires that investigation session:

http://127.0.0.1:3200/archive/20241103/letters/unsent-07.html

The letter is addressed to Mau and ends with:

```text
open the door →
```

which points to:

```text
http://127.0.0.1:3200/game/?from=unsent-07
```

## 4. The small room (2D)

Click **open the door**. You are Mau; the letter was addressed to you.

Move with `WASD` or the arrow keys. `Shift` runs. Find and talk to all three
friends with `E`:

| Character | Where to find them |
| --- | --- |
| Joe | sitting on the rug near the middle of the room |
| Ley | standing by the desk on the right side |
| Cing | curled on the right side of the bed |

Before or after talking, inspect the five small objects with `E`. They echo
memories that reappear among the ten notes in the big house, and looking at all
five gives the toast `you know this room by heart.`:

| Object | Where to look |
| --- | --- |
| window | above the bed on the left wall |
| photo | the group photo on the wall just right of the bed |
| calendar | the paper calendar on the wall left of the poster |
| cups | on the right side of the desk |
| speaker | the small tape player on the rug |

Dialogue advances with `E` or by clicking the box. Once all three are talked to,
the tiny door in the middle of the back wall starts glowing. Stand near it and
press `E`:

```text
E — open the small door
```

The room fades to black and the 3D section begins.

## 5. The big house (3D)

Press `F` (or use the HUD button) to enter fullscreen. Click the scene to capture
the mouse. Use:

- `WASD` to move
- mouse to look
- `Shift` to run (watch the breath meter)
- `E` to read a note or close it
- hold `Escape` to leave fullscreen

The house is much larger than the 2D room. It contains a bedroom, dining room,
long halls, a library, a study, a chapel, a conservatory, a mirror room, a
nursery, and the last room. Ten glowing notes are spread across it:

| Note ID | Note title | Where to look |
| --- | --- | --- |
| `window` | the window | bedroom, by the moonlit window |
| `photo` | the photo | bedroom, above the framed group photo by the bed |
| `calendar` | the calendar | the long hall, on the wall past the bedroom door |
| `cup` | the cup | the dining room, on the table at the right-hand end |
| `drawing` | the drawing | library, on the long reading table |
| `key` | the key | study, above the desk at the far end |
| `garden` | the garden | conservatory, above the fountain |
| `chair` | the chair | chapel, in the aisle between the pews |
| `voice` | the voice | last room, above Joe's tape recorder |
| `mirror` | the mirror | mirror room, above the vanity |

Read a note and close it to collect it. The HUD counts them as `0 / 10`. The
notes start with warm, domestic details and slowly become less certain about who
is remembering whom.

When all ten are collected, a golden note appears by the large door behind your
starting position, above a tiny door set into its base, and the objective
changes to:

```text
the last page is by the door
```

Turn around, walk to the door, and press `E`:

```text
E — read the last page
```

The server also starts a **fifteen-minute timer** when you enter 3D. If you reach
the final door before it expires, it refuses with `The house is not finished with
you yet.` Explore the wings, read the notes, and come back.

If the tab loses focus, the screen goes black and Ley says `don't go...`; the
current run is reset. Use the `come back` button and start the room again.

The game starts a server-side run after the letter. Movement samples and interaction events update that run. The server checks movement speed, interaction distance, the three conversations, the transition, all ten note collections, the minimum play time, and the final door. The final completion request contains no authoritative note list; only the server's recorded run can unlock the flag.

## Why the ending works

The exploit is ordinary path traversal, not a browser trick:

```js
const base = join(publicPath, 'sites', 'ley', 'projects');
const target = resolve(base, file);
```

`file=../private/archivist-note.txt` resolves outside `projects/`. The private
folder itself is blocked with an explicit 403 route, so the legacy endpoint is
the only way in.

The game gate is separate and uses server session state. There are no production debug controls. A forged completion request cannot replace the investigation or room progress. A solver can automate a valid traversal and gameplay sequence; this is not proof that a human read the story.

The emotional gate is built into the web layer too. The group photo is described
on Ley's photos page, Mau's gallery, and Cing's photos page: Mau took it, Joe's
eyes are closed, Cing is a blur, and Ley is doing a peace sign. Joe's music page
mentions the door closing at 2:14 and the tape he is not allowed to post. The
14 Aug journal entry points at the letters folder. The 2D room contains the
window, photo, calendar, cups, and speaker that echo the ten 3D notes. Because
the player is Mau, the final page is addressed to them. The house's extra rooms,
the repeated doors, and the notes' slow shift from affection to possessiveness
carry the ambiguous turn.

## Red herring

Joe's links page has a link called **a room**:

```text
/sites/quiet/
```

It is a short, unsettling page with no flag, no required clue, and no path to
the ending. It is there to make the web feel inhabited.

## Troubleshooting

- **Mouse look does not work:** click the 3D scene. Browsers require a user
  gesture before pointer lock and fullscreen.
- **The 3D scene is black:** enable hardware acceleration or WebGL in the
  browser. The game falls back to a message if WebGL is unavailable.
- **A note is hard to find:** look for the small floating paper sprite and its
  colored glow. The house is intentionally much larger than the 2D room; check
  the library, study, chapel, conservatory, mirror room, nursery, and halls.
- **The last page says the house is not finished:** the server's fifteen-minute
  timer has not expired yet. Keep exploring and come back.
- **The last page says the door stayed shut:** the server rejected the run.
  Make sure the HUD says `10 / 10`, all ten IDs were collected in the current
  run, and you are standing near the final door.
- **The screen went black and says `don't go...`:** the tab lost focus and the
  run was reset. Press `come back` and start again.
- **Reset the run:** reload `/game/?from=unsent-07`.
