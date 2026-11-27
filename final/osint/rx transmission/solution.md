# RX Transmission

## 1. First Listen — recognize the signal fingerprint

Listen to `publish/attachments/first-listen.wav` and use the accompanying note. The abridged, synthetic audio contains:

- the five-digit marker `39715` repeated ten times;
- six generic chime strikes;
- twelve challenge-created five-digit values, each spoken twice as a pair;
- six generic chime strikes at the end.

The spoken refrain and the long opening section are intentionally omitted. Participants should notice the numeric/chime framing and paired groups, not look for steganography or try to decrypt the random payload.

## 2. Find the station — research E03
From the challenge description and [NumbersOddities](https://www.numbersoddities.nl), we can narrow it down only to the transmissions with the first initial 'E' since it's stated that the number station is English.
<img width="1240" height="898" alt="image" src="https://github.com/user-attachments/assets/21410bd7-3df3-4c4d-9503-38a39c2c09f1" />

Then, using the public [Priyom E03 profile](https://priyom.org/number-stations/english/e03), participants find a strong format match. The important connection is that E03 is an English-language station, and the ENIGMA-style English category uses the `E` prefix. The profile also documents a distinctive number/chime format and a weekday/time message-rotation pattern.
<img width="1211" height="215" alt="image" src="https://github.com/user-attachments/assets/1fdad6b0-d9c2-4270-ae26-672f81105c54" />

Note that the description also says that the schedule for RX Transmission is the same pattern as E03
<img width="1436" height="625" alt="image" src="https://github.com/user-attachments/assets/ccc9a7c1-1edf-45af-a4e3-2834df5adbb1" />
This is used later to recover the missing message ID

## 3. Recover the missing message ID

`publish/attachments/case-card.txt` points to record `SIM-RX-0119`, dated **11 May 2003 at 20:00 UTC**. The `message_id` field for that row is blank in `monitoring-log.csv`.

The date is day 11 of the month, so use the first 14-day rotation (A–I) in the E03 profile. 11 May 2003 is Sunday; the Sunday 20:00 slot is **E**. The challenge's synthetic mapping assigns E to message ID **681**.

Mapping for the first rotation:

| Slot | Synthetic ID | Slot | Synthetic ID | Slot | Synthetic ID |
|---|---:|---|---:|---|---:|
| A | 417 | B | 826 | C | 593 |
| D | 274 | E | 681 | F | 935 |
| G | 142 | H | 760 | I | 308 |

The later rotation uses the remaining nine synthetic IDs. The selected case-card row is in the first half, so that second mapping is not required to recover this answer.

## 4. Unlock the decoded-message archive

The case card says the archive key is the recovered message ID repeated twice: `681681`. This opens `publish/attachments/messages.7z`, a 7-Zip AES-encrypted archive. It contains 18 CSV-linked records plus 50 noise records whose IDs are not in the CSV. Every `.txt` has a distinct password line.

The participant opens `681.txt`. Its destination clue is **VILLAGE HALL**, and its access password matches the private `GEOSINT_GATE_PASSWORD` in the ignored GeoSINT `.env`. The GeoSINT portal URL is inserted in the participant-facing CTFd description before release; it is intentionally not embedded in the message file.

## 5. Enter GeoSINT and locate the receiver site

The GeoSINT landing page requires the password from `681.txt`. Authentication is checked server-side and rate-limited; unauthenticated requests cannot access the image, map API, or challenge endpoints.

Password: `SgAEUDUUkhjHdd9UOQ3l2M95`

After login, participants see the static Village Hall image and an interactive Leaflet/OpenStreetMap guess map. They must locate the **receiver site**, not infer a transmitter location from HF propagation.

The final description adds a second OSINT hint: the receiver site is in the county referenced by the real station's nickname. E03 is known as the **Lincolnshire Poacher**, pointing investigators to Lincolnshire. The target is the Village Hall.

## 6. Validate and receive the flag

The answer is the Village Hall map marker from the case evidence:

- Latitude: `53.0309886`
- Longitude: `-0.6995994`
- Accepted radius: `0.5 km` (500 m)

The server calculates the distance and returns the value of `GEOSINT_COMPLETION_FLAG` from the private `.env` only after a correct guess. The same value must be configured as the CTFd flag. The flag is not sent in the initial HTML or challenge API response.

Once the correct location is submitted, you get the flag:
### agrihack{c0ngr4ts_n0w_y0u'Re_1_st3p_c1lo5er_t0_b3c0me_r4inb0lt}
