# Quick overview

A planner that helps AI Baithak's volunteers choose a topic, find a speaker and a room, and get the next free session ready. For the full detail, see [FEATURES.md](FEATURES.md).

## What it does today

| Area | What you get |
| --- | --- |
| **Topic decider** | 12 built-in topics scored out of 100, sliders for what matters, votes, and your own topics |
| **Speaker qualifications** | A checklist that changes with the topic, evidence for each point, and a clear verdict |
| **Venue finder** | Karachi venues ranked by fit, with unknown details shown as "?", and a status for each request |
| **Session plan** | Date, time and seats, a run sheet, and messages ready to copy |
| **Suggested picks** | A suggestion with reasons for the topic, speaker, room and date. A person always decides |
| **SEO listing** | Search title, description, link and event code for the session page, with checks |
| **Quick controls** | Ctrl+K (Cmd+K on Mac) to jump around or pick options, and dark and light modes |

These also need the Node server (`node server/index.mjs`):

| Area | What you get |
| --- | --- |
| **Live sharing** | Everyone connected sees the same plan update |
| **Readiness score** | How close the session is to ready, out of 100 |
| **RSVPs** | An attendee list kept by organisers, with a waitlist and check-in |
| **Date check** | Warnings for Ramadan, Eid, holidays and Friday prayers, with other dates to try |
| **Speaker tools** | Reads a candidate's GitHub or web page for evidence, and suggests co-host pairs |
| **Outreach** | Nine ready-written messages, including Roman Urdu, LinkedIn and X |
| **Archive** | Save a finished session with attendance and notes, and check ai-baithak.com for new ones |
| **Exports** | Calendar file, session brief, printable run sheet, venue and RSVP lists, and a snapshot |

## Limits to know

- The server has no sign-in. Don't put real sign-ups or speaker assessments online yet.
- Some AI buttons need a Claude artifact or an AI key.
- Nothing is booked, sent or published for you.

## Future scope

Ideas, not promises. None of these are built.

**First: make it safe and dependable**
1. **Organiser sign-in**, so contacts and speaker assessments stay private online.
2. **Permanent storage** for the hosted version, so plans and RSVPs aren't lost.

**Next: save volunteers time**

3. **Public RSVP page**, so people can sign up themselves and get a waitlist place.
4. **Reminders** before a session, to cut no-shows and tell the waitlist when a seat opens.
5. **"I can speak" and "I can host" forms**, so speakers and venues come to AI Baithak.
6. **Confirmed venue details**, such as capacity, projector, Wi-Fi, power, women's access and prayer space, building up after each session.

**Later: help the community grow**

7. **Feedback after each session**, feeding into the next topic's score.
8. **Topic voting by attendees**, not only organisers.
9. **Urdu and Roman Urdu** versions of the public pages.
10. **Session archive with slides, recordings and projects**, for people who couldn't come.
11. **A starter kit for other areas or cities** to run their own baithak.
12. **Honest impact numbers**, such as attendance, return visits and projects built, for hosts and supporters.

Every idea should keep AI Baithak's rules: free to attend, no promises of jobs or certificates, and no invented speakers, partners or numbers.
