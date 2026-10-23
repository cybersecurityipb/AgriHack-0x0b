# Chall 2 — Multi-forensics (AD1)

## Deskripsi

`https://drive.google.com/drive/folders/1WXcVETb6GkMwjiQri2bme75IKCvSDqy4?hl=ID`

Every office has a moment like this one. A deadline is close, a document will not cooperate, and the approved tools are not doing the job. In the finance department, that moment arrived on an ordinary afternoon, when a staff member sat down to convert a stack of reports into PDF format and found that every online converter she tried would reject her files. Too large, too many pages, a daily limit reached. The deadline did not care about any of that.

So she did what thousands of frustrated people do every day: she searched for a free alternative. The results offered a GitHub page with a clean README, a few stars, a friendly description, and a download link for something called a “PDF converter.” It looked like a small open-source utility written by a helpful developer. GitHub carries a certain aura of trust, and she did not stop to wonder whether anyone had actually read the code. She downloaded it, ran it, and went back to work.

The converter did nothing visible. No window appeared, no progress bar moved, and her files stayed exactly as they were. She assumed it had failed silently, shrugged, and kept working. That silence was the first sign that something was wrong. A tool that does nothing is either broken or doing something else, and this one was very busy. While she moved on to her next task, it quietly began walking through her working directory, opening one document after another.

A few minutes later, the changes became impossible to ignore. Spreadsheets, contracts, invoices, and scanned receipts all lost their familiar extensions and became files ending in .enc. They no longer opened in any application. In the middle of the folder, a new text file had appeared: a ransom note, polite in tone and absolute in its demands, explaining that her documents had been encrypted and that only the people who wrote the note could bring them back, for a price.

The incident response team was called in, and they found themselves with a difficult decision. The workstation was a liability. It had run untrusted code, it was connected to the corporate network, and every minute it stayed online increased the risk. Management wanted it wiped and reissued, and the IT lead agreed. But before the machine was reimaged, the team had a narrow window to collect whatever evidence they could, and they had to choose carefully, because they would not get a second chance.

What they managed to acquire was the user data folder, the entire C:\Users directory, copied out of the workstation before it was erased. It contains the staff member’s documents, her downloads, her application data, and the leftovers of everything she had done that week. It also contains the encrypted files and the ransom note, along with whatever the malicious program left behind while it worked. What the team did not manage to collect were the registry hives. They did not make it into the acquisition, and after the reimage they no longer exist anywhere.

That omission matters. Windows keeps a surprising amount of system identity and configuration in the registry, and many investigations lean on it heavily. Without the hives, the usual shortcuts are gone, and the analyst has to work from what the user folder alone can tell them. Fortunately, one piece of the missing context was recorded elsewhere before the machine was wiped. The workstation’s machine identifier was noted in the asset inventory: 12e4064f-9256-4ecd-b393-02b7debca572. It is a small detail, but small details are exactly what this kind of case turns on.

You have been brought in as the forensic analyst, and the situation is clear. The machine is gone, the attackers are silent, and the only witness is a folder of files. Management wants to know whether the encrypted documents can be recovered, because the company has no interest in paying for them. The staff member wants to know whether she is to blame. The auditors want to know what was lost. None of these questions can be answered until someone understands exactly what the “converter” did and how it did it.

Start where the story started: with the download. Look at what the user’s folder says about where the program came from, when it arrived, and what it left behind when it ran. Examine the ransom note for what it reveals and what it conceals. Study the encrypted files for patterns in their structure, because ransomware written in a hurry tends to carry marks of its own design. Then consider how the machine identifier you were given might connect the pieces, because attackers sometimes tie their work to the victim’s machine in ways they believe no one will ever notice.

Your task is to reconstruct the attack from the evidence in the user folder, work out how the encryption was performed, and recover what the attackers believed was gone forever. The workstation has been wiped, the hives are lost, and the deadline is still real, but the evidence you need survived. The flag is waiting in the files that were left behind.

## Flag

```
agrihack{multi-forens_enough??}
```

## SP

| #   | Langkah                                            | Hasil                                           |
| --- | -------------------------------------------------- | ----------------------------------------------- |
| 1   | Buka AD1, telusuri `Users\bagas\Documents\Finance` | 8 file `.enc` + catatan                         |
| 2   | Baca header container                              | `AGRI2`, PBKDF2-HMAC-SHA256 120000, AES-256-GCM |
| 3   | Pakai Machine GUID di atas sebagai password        | kunci turunan                                   |
| 4   | Dekripsi semua container                           | PDF, txt, dan satu PNG                          |
| 5   | Baca pola garis pada PNG                           | flag                                            |

Container yang paling besar, `stego-secret.png.enc` (520.860 byte),
menghasilkan PNG 1892×991 berisi flag.

---

## Format container

```
"AGRI2"          5 byte magic
version          u8   = 1
kdf              u8   = 1  (pbkdf2-hmac-sha256)
cipher           u8   = 1  (aes-256-gcm)
rounds           u32  little endian = 120000
salt             16 byte
nonce            12 byte
tag              16 byte
ciphertext       sisa file
```

Kunci: `PBKDF2-HMAC-SHA256(password=MachineGuid, salt=salt, 120000, 32)`.
Dekripsi: `AES-256-GCM` dengan `nonce`, verifikasi `tag`.
