# AGRIHACK Ransomware — Windows memory

`https://drive.google.com/drive/folders/1jpjs-Flxvzp4kRAchY6ETNsKPPJtONG1?hl=ID`

Monday mornings on the third floor of the headquarters building always began the same way: the smell of instant coffee drifting from the pantry, keyboards clattering over one another, and a stack of reports waiting to be reconciled. The Finance department was the heart of the company. It was where hundreds of salaries were calculated, vendor invoices were approved, and the numbers that decided the company’s fate were recorded with care. No one suspected that on this particular morning, one of the computers in the corner of the room was already hosting something that did not belong to it.

The machine belonged to a senior accountant who had worked there for over a decade. He was known as meticulous, orderly, and perhaps a little too trusting of his inbox. The day before, an email titled “Q3 Invoice Revision - Please Review Urgently” had arrived, and he opened it without a second thought. The attachment looked like an ordinary spreadsheet. The sender’s name looked familiar enough. Nothing about it felt wrong, which is exactly why it worked.

For a while, nothing happened. The workstation hummed along as usual, spreadsheets opened and closed, and the accountant went home on time. But somewhere in the quiet of that evening, a process that had no business being there began to wake up. It did not announce itself. It did not flash a warning. It simply started working, patiently and methodically, while the building slept.

By morning, the first signs appeared. Files that had opened normally the day before now refused to load. Extensions had changed into strings no one recognized. A colleague two desks over noticed her shared drive folders behaving strangely, and then the ransom note appeared: a plain text file dropped into every directory, demanding payment in cryptocurrency and promising a decryption key in return. The room fell silent. Someone whispered the word that every IT team dreads.

The IT security team arrived within minutes. The lead responder, a calm and experienced engineer, made a decision that would define the entire investigation: do not shut the machine down. Powering off would destroy everything that lived only in RAM, including running processes, network connections, encryption keys, and the traces of whatever had launched the attack. Instead, she plugged in a forensic tool and captured the machine’s memory while the malicious payload was still running.

That capture is now all that remains. The disk is encrypted, the backups are of uncertain integrity, and the attackers have gone quiet. What the team has is a single memory image, a frozen snapshot of the machine at the exact moment the ransomware was doing its work. Every process, every loaded module, every open handle and network socket from that moment is preserved inside it, waiting for someone patient enough to read it.

The company’s management is under pressure. Payroll is due in three days, auditors are scheduled for next week, and every hour of downtime costs money. The executives want answers to simple questions. What was the malicious process? How did it get onto the machine? Where was it talking to? And is there anything left in memory that could help recover the encrypted data without paying a cent to the people responsible?

You have been brought in as the forensic analyst. You were not there when it happened, and you cannot interview the machine or rewind the clock. All you have is the memory dump and your skills. Somewhere inside it, the ransomware has left fingerprints: an odd parent-child process relationship, a suspicious command line, a library loaded from a path it should never come from, a connection to an address that makes no sense for a finance workstation.

Attackers rarely work in silence. Even the most careful ones leave behind traces, and memory does not lie the way logs can. Processes can be hidden from the surface, names can be disguised, and timestamps can be tampered with, but the structures that make a system run have to exist somewhere. Your job is to find what does not belong, follow it to its source, and piece together the story of what happened in those final hours.

The investigation begins with one question: what was running on this machine when the lights were still on? Examine the capture, identify the payload, and recover what the attackers hoped would stay hidden. The flag is waiting inside the memory of a workstation that never got the chance to shut down.

## Flag

`agrihack{noeasy#########################}`
