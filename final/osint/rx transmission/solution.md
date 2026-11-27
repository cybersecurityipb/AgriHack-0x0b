# RX Transmission — Organizer Solution

**Status:** organizer-only. The challenge uses a fictional RX case built around public E03 references and synthetic evidence. Do not publish this file with participant materials.

## Intended solve path

### 1. First Listen — recognize the signal fingerprint

Participants listen to `publish/attachments/first-listen.wav` and use the accompanying note. The abridged, synthetic audio contains:

- the five-digit marker `39715` repeated ten times;
- six generic chime strikes;
- twelve challenge-created five-digit values, each spoken twice as a pair;
- six generic chime strikes at the end.

The spoken refrain and the long opening section are intentionally omitted. Participants should notice the numeric/chime framing and paired groups, not look for steganography or try to decrypt the random payload.

### 2. Find the station — research E03

Using the public [Priyom E03 profile](https://priyom.org/number-stations/english/e03), participants find a strong format match. The important connection is that E03 is an English-language station, and the ENIGMA-style English category uses the `E` prefix. The profile also documents a distinctive number/chime format and a weekday/time message-rotation pattern.

The [historical E03 schedule](https://priyom.org/number-stations/english/e03/schedule) is useful context, but the synthetic frequency values in our CSV deliberately do **not** match that page. The intended comparison is the day/time/message rotation, not an exact frequency lookup.

### 3. Recover the missing message ID

`publish/attachments/case-card.txt` points to record `SIM-RX-0119`, dated **11 May 2003 at 20:00 UTC**. The `message_id` field for that row is blank in `monitoring-log.csv`.

The date is day 11 of the month, so use the first 14-day rotation (A–I) in the E03 profile. 11 May 2003 is Sunday; the Sunday 20:00 slot is **E**. The challenge's synthetic mapping assigns E to message ID **681**.

Organizer mapping for the first rotation:

| Slot | Synthetic ID | Slot | Synthetic ID | Slot | Synthetic ID |
|---|---:|---|---:|---|---:|
| A | 417 | B | 826 | C | 593 |
| D | 274 | E | 681 | F | 935 |
| G | 142 | H | 760 | I | 308 |

The later rotation uses the remaining nine synthetic IDs. The selected case-card row is in the first half, so that second mapping is not required to recover this answer.

### 4. Unlock the decoded-message archive

The case card says the archive key is the recovered message ID repeated twice: `681681`. This opens `publish/attachments/messages.7z`, a 7-Zip AES-encrypted archive. It contains 18 CSV-linked records plus 50 noise records whose IDs are not in the CSV. Every `.txt` has a distinct password line.

The participant opens `681.txt`. Its destination clue is **VILLAGE HALL**, and its access password matches the private `GEOSINT_GATE_PASSWORD` in the ignored GeoSINT `.env`. The GeoSINT portal URL is inserted in the participant-facing CTFd description before release; it is intentionally not embedded in the message file.

### 5. Enter GeoSINT and locate the receiver site

The GeoSINT landing page requires the password from `681.txt`. Authentication is checked server-side and rate-limited; unauthenticated requests cannot access the image, map API, or challenge endpoints.

After login, participants see the static Village Hall image and an interactive Leaflet/OpenStreetMap guess map. They must locate the **receiver site**, not infer a transmitter location from HF propagation.

### 6. Validate and receive the flag

The answer is the Village Hall map marker from the case evidence:

- Latitude: `53.0309886`
- Longitude: `-0.6995994`
- Accepted radius: `0.5 km` (500 m)

The server calculates the distance and returns the value of `GEOSINT_COMPLETION_FLAG` from the private `.env` only after a correct guess. The same value must be configured as the CTFd flag. The flag is not sent in the initial HTML or challenge API response.

## Security and release notes

- Keep `.env`, this writeup, and the plaintext `organizer/message-bank/` out of public web roots and public repositories.
- The archive key `681681` is intentionally derived from the message ID; it is a puzzle gate, not strong cryptographic protection against offline brute force.
- Replace the `[add the portal URL here]` placeholder in `publish/description.md` before release.
- The case dates, message IDs, frequencies, logs, audio, and message texts are challenge-created. Do not present them as authentic historical E03 interceptions.
- The E03 profile states ten broadcasts per day, while its rotation matrix lists eleven hourly slots from 12:00 to 22:00 UTC. Our generated log follows the eleven slots shown in the matrix; do not make the total-count discrepancy a required solve step.
- The supplied image appears to contain Google imagery attribution. Confirm reuse permission before public release.
