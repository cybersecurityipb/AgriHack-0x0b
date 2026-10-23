# traffsis

The finance department had a quiet reputation inside the company. No dramatic incidents, no late-night emergencies, just steady work and clean audits. That reputation made it the perfect target. Attackers do not always go after the loudest door; sometimes they look for the one nobody bothers to check, a workstation that handles money, trusts its users, and has never given the security team a reason to worry.

The intrusion did not start with an explosion. It started with a small, unassuming file that landed on a finance workstation and was opened like any other attachment. The file was not the real weapon. It was a loader, a piece of code whose only job was to run quietly, reach out, and fetch the real payload from somewhere else. Loaders are patient, small, and deliberately boring. They are designed to look like nothing so that the thing they bring in can do everything.

Once executed, the loader began to behave the way these programs always do. It checked its surroundings, waited for a moment, and then made contact with the outside world. A handful of network requests left the workstation, blending into the normal chatter of a busy office network. To the firewall, it looked like another machine fetching something from the internet. To the analyst who would later read the traffic, it would look like a conversation, one side of which was a very guilty piece of software.

Fortunately, someone was watching. The company’s network monitoring system was configured to record traffic from the finance subnet, a decision made months earlier by an engineer who was told it was unnecessary. When the alerts began, the full session was already sitting on disk: every packet the workstation sent and received while the loader was alive, preserved in a capture file that no attacker had thought to look for, let alone delete.

The security team did not stop at the network side. As soon as the suspicious file was identified, they pulled a copy and submitted it to an isolated sandbox, a disposable machine built to run malware safely and record everything it does. The sandbox watched the sample execute, logged the processes it spawned, the files it touched, the registry keys it modified, and the addresses it contacted, then packaged the results into a triage export for the analysts to review.

That leaves two pieces of evidence, and neither is complete on its own. The packet capture shows what actually happened on the real workstation, but the contents may be encoded, compressed, or disguised. The sandbox export shows what the loader does in a controlled environment, but it is only a report, and reports can leave out the details that matter most. One tells you what was said; the other tells you what the speaker is capable of. The truth sits where they overlap.

You have been called in as the analyst. The incident response lead has handed you both files and a short briefing: the loader is dead, the workstation is isolated, and the attackers have gone silent. What the company still does not know is what was downloaded, where it came from, and whether anything in that session reveals more about the people behind it. Management is asking for answers, and the auditors are asking for a timeline.

Start with the traffic. Look at who the workstation talked to, in what order, and how the conversations differ from ordinary browsing. A loader leaves habits: an unusual user agent, a strangely regular beacon interval, a download that is far too small or oddly shaped for what it claims to be. Then turn to the triage export and ask what it predicts. When the report says the sample should contact a specific address or fetch a specific file, check whether the capture agrees.

Attackers like to believe that encoding is the same as hiding. A string wrapped in a few layers of obfuscation feels invisible to the person who wrote it, but it is only a puzzle waiting for someone patient enough to unwrap it. Every layer you peel back brings you closer to what the loader was really told to do, and to what the operator wanted to keep out of sight.

Your task is to reconstruct the full session: identify the loader’s behavior, follow its network activity from first contact to final download, and recover the artifact the attackers tried to bury inside ordinary-looking traffic. The evidence is complete, the clock is ticking, and the flag is waiting in the space between what the packets say and what the sandbox saw.

## flag 

agrihack{dns_47_60_8225866f7c74}

