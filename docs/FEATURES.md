# Features

Everything the session planner does today. For how the scoring and data work, see [DATA.md](DATA.md). For the server's endpoints, see [API.md](API.md).

## Three ways to run it

| | Plain page | Node server | Claude artifact |
| --- | --- | --- | --- |
| How | Open `index.html` | `node server/index.mjs` | Private page on claude.ai |
| Core planner | Yes | Yes | Yes |
| Saves to | This browser | A file on the server, updated live for everyone connected | A database shared with editors \* |
| Operations & Export Studio | No | Yes | No |
| AI buttons | Copy a prompt instead | Some need an AI key (see below) | Yes \* |

## Overview board

- Five cards at the top show the current topic, speaker, room, date and search listing, with the status of each.
- Each card opens its section, and so does the menu fixed to the top of the page. Sections can be linked to directly: `#topic`, `#speaker`, `#venue`, `#plan`, `#reach`.
- Until a topic is picked, the top-scoring one stands in and is labelled "Leading by score".

## Suggested picks

- A suggestion for the topic, speaker, room and date, with reasons and, where useful, what to check. "Use this" picks it.
- By default it follows the planner's own rules, so it works anywhere without AI.
- **Ask Claude to compare** weighs up the options and names one risk. Claude can only choose from the options listed. \*
- Elsewhere, **Copy a prompt for any AI** gives you the same question to paste into another assistant.
- Speaker names are replaced with "Candidate A", "Candidate B" and so on. The description you wrote about each person is still included, so keep names out of it.
- A Claude suggestion disappears when the facts behind it change.

## Topic decider

- 12 built-in topics, each with a level, what people leave with, and a reason to run it.
- A score out of 100 for every topic, ranked highest first.
- An audience choice: mixed room, new to AI, tried a few things, or building already.
- Six sliders for what matters, from "Ignore" to "Matters most":
  - fits the audience
  - builds on past sessions
  - everyone makes something
  - works on weak Wi-Fi and free accounts
  - solves a Karachi problem
  - votes
- Votes that can be added or taken back. They are a simple tally, not one per person.
- Add your own topic, with ratings and speaker requirements. The app warns if its title may overlap with a past session.
- Remove an added topic, with undo.
- A list of topics already covered, with dates.
- **Suggest topics with Claude** adds three new ideas to the ranking, labelled as Claude's. \*

## Speaker qualifications

- Must-haves, good-to-haves and screening questions for the chosen topic.
- Five requirements that apply to every session, such as showing real work and making no sales pitch.
- Add, edit and remove candidates, with a link to their work. Removing has undo.
- Mark each requirement as not checked, no, some evidence or clear evidence.
- A result for each candidate, with a reason:
  - Ready to invite
  - Check the basics
  - Ask for more
  - Pair with a co-host
  - Try another topic
  - Not available
  - Not suitable
- Results follow the topic: change it, and candidates are checked against the new requirements.

## Venue finder

- 16 built-in Karachi venues: past hosts, listed partners and other possible rooms.
- Search by name, area or type. Filter by area or to past hosts only.
- Set the number of people and what the room must have: projector or screen, power and Wi-Fi, lift or step-free entry, free of charge.
- Each need is marked confirmed, not met or unknown. Unknown details are never guessed.
- Rooms are ordered by fit. Past hosts get a small lift, and between equal rooms the one used longest ago comes first.
- Outdoor places come first when the AI Walk topic is picked.
- Track each request: not asked, asked, offered or declined.
- Record capacity, facilities and a team note for any room.
- Links to a map search and, where there is one, the source.
- Add your own room, and remove it with undo.
- **Search the web for more rooms** finds venues with Claude. You choose which to add. \*

## The plan

- Set the date, start time and length (2, 2½ or 3 hours).
- A timed run sheet: arrive, watch, build, talk, wrap up. The split depends on the topic.
- A list of what is still open, such as an unconfirmed projector or an unproven speaker.
- Notes on the gap since session 9, and a warning for dates likely to fall in Ramadan or Eid al-Fitr 2027.
- Ready-written messages to the venue and the speaker, filled in from the plan, each with a copy button. The app does not send them.

## Get found (SEO)

- A search listing for either people who might attend or people who might speak.
- A ready-written title, description and web address for the topic, all editable, with a reset.
- A preview of how it could look in a search result.
- Checks for length, naming Karachi, saying it is free, a clean web address, and no promises of jobs or certificates.
- Phrases to use on the page. These are ideas, not measured search volumes.
- Code to paste into the page's head, including event details for search engines once a room, date and time are set.
- The speaker's name is left out unless you tick the box.
- **Improve with Claude** rewrites the listing. \*

## Operations & Export Studio (Node server only)

A panel under the overview board with five tabs.

**Known problem:** the date check, link check, co-host matching, outreach messages, archiving and site check work on the server but show an error in the page. `public/baithak-sdk.js` calls addresses that `server/index.mjs` doesn't have. RSVPs, the readiness score and exports load normally.

**Readiness & Date**
- A readiness score out of 100: topic 20, speaker 30, room 30, date 20, with a list of what is blocking it.
- A date check for Ramadan, Eid, Ashura, public holidays, Friday prayers and weekdays, with other dates to try. Islamic dates are estimates.

**Speakers & Co-Host**
- Reads a candidate's GitHub profile or web page and suggests which requirements it may support. It never suggests more than "some evidence", so a person still has to check.
- Suggests pairs of candidates who cover the topic together.

**RSVPs**
- Add attendees with their level, whether they bring a laptop, an idea and a contact.
- A waitlist starts when the room is full. Cancelling a confirmed seat moves up whoever has waited longest.
- Check people in, and see totals and a suggested audience level.

**Outreach**
- Nine ready-written messages: venue request, 48-hour follow-up, speaker invite, co-host invite, WhatsApp announcement, Roman Urdu invite, LinkedIn post, X thread and thank-you.
- Copy each one, or open it as a draft in WhatsApp or, where offered, email.

**Exports & Archive**
- Calendar file, session brief, printable run sheet, venue list, attendee list without contacts, and a JSON snapshot.
- The snapshot leaves out attendee contacts, speakers, venue notes, session notes and the activity log. It still lists attendees by name, so check before sharing it.
- Compare ai-baithak.com with the built-in session list.
- Archive a session with attendance and notes, which also updates the venue's history. **Ticking "reset for next session" deletes all RSVPs** and moves the date on about three weeks, so export the list first. The export leaves out contacts, so note down any you need.

Also available through the API but not in the studio: one vote per voter ID, venue follow-up reminders, session analytics, backup import and an activity log.

### AI on the server

- With a key in `.env` for Anthropic, OpenAI, Gemini or OpenRouter, the AI buttons use that service. The page still calls the result Claude's, whichever service answered.
- Without a key:
  - "Suggest topics with Claude" picks from a built-in list of ideas.
  - "Search the web for more rooms" uses a built-in venue list and OpenStreetMap.
  - "Ask Claude to compare" and "Improve with Claude" don't work and show an error. The rule-based suggestions still do.

### Before you put the server online

It runs on your own computer by default. It has no sign-in, and it accepts requests from any website. Anyone who can reach it can read and change speaker assessments and attendee contacts, so don't expose it publicly as it is. The `?mode=public` views hide private details, but nothing makes a visitor use them. This applies to a Vercel deployment too, where saved data is also temporary unless storage is added.

## Saving and sharing

- Choices save automatically and are there after a reload.
- On a local or ordinary web page, they stay in that browser.
- On the Node server, they go into `data/db.json`, which is kept out of the repository, and appear live for everyone connected.
- In the Claude artifact, the plan is set up to be shared: people who can view it see the plan, contributors and editors can change it, and only they can see speaker candidates. \*

## Design and access

- Works on phones and desktops. Starts in dark mode, with a light "Paper" mode in the menu.
- Labelled controls and visible keyboard focus.
- Plain HTML, CSS and JavaScript with no install or build step. Fonts load from Google Fonts, with fallbacks offline. The server needs Node but no packages.

\* Runs in the Claude artifact, and on the Node server as described above. Not yet tried in the live artifact, which also doesn't have the new look yet. The suggestion and SEO buttons were tested with stand-in replies, not yet with live Claude.

## Not included

- No public sign-up page. Organisers add attendees themselves.
- No sending of messages. WhatsApp and email links open a draft for you to send.
- No calendar sync. The calendar file is added by hand.
- No live venue availability or booking.
- No sign-in or user roles on the server.
- No publishing to ai-baithak.com and no search ranking data. The SEO code is copied across by hand.
- No automatic update of the past session list. The site check only points out what looks new.
