# Data and scoring

All built-in data sits near the top of the script in `index.html`.

## Topics: `TOPICS`

| Field | Meaning |
| --- | --- |
| `id` | Short unique name. Never change it: saved votes and speaker scores use it |
| `t`, `d`, `why` | Title, what people leave with, reason to run it |
| `l` | Level: 1 new to AI, 2 tried a few things, 3 building already |
| `r` | Four ratings from 1 to 5: builds on past sessions, hands-on, light setup, solves a Karachi problem |
| `split` | Percentages for watch, build and talk. Must total 100 |
| `must` | Speaker requirements that can be shown with evidence. Don't reorder: scores are saved by position |
| `good`, `ask` | Nice-to-haves and screening questions |
| `walk` | Set to 1 for an outdoor walking session |

**Score:** each criterion is worth 0 to 5, multiplied by its slider (0 to 3), and shown as a percentage of the maximum. Votes count only once somebody has voted.

## Speakers

Each candidate is checked against the topic's `must` list and the shared `BASICS` list.

| Result | When (first match wins) |
| --- | --- |
| Not suitable | Won't accept the no-sales, no-promises rule |
| Not available | Not free on the date, or not willing to volunteer |
| Try another topic | Two or more topic requirements missing |
| Pair with a co-host | One topic requirement missing |
| Ready to invite | Clear evidence for everything |
| Check the basics | Topic requirements proven, basics not yet |
| Ask for more | Anything else |

The code refers to `BASICS` by position (items 4 and 5), so update `verdict` if you reorder it.

**Never commit candidates' names, contact details or assessments.** This repository is public. They belong only in the app's saved data.

## Venues: `VENUES`

| Field | Meaning |
| --- | --- |
| `id`, `n`, `a`, `k` | Unique name, display name, area, kind |
| `last`, `h` | Date last used, and for which session |
| `cap` | People it holds. Leave out if unknown |
| `screen`, `power`, `step`, `free` | `'y'` or `'n'`. Leave out if unknown |
| `x`, `u` | Short note, and the source link |
| `low` | 1 to rank lower: a doubt about size or whether it is open |
| `out` | 1 if outdoors |

`free:'y'` on past hosts rests on the site's statement that it has never paid for a venue.

**Order:** confirmed needs raise a room, failed needs lower it, past hosts get a small lift, and offered rooms rise while declined ones sink. Between equals, the host used longest ago comes first.

## Past sessions: `PAST`

Newest first. After a session, add it to the top and update the "days after session 9" text in `plan()`.

## Saved data

Four collections: `plan` (one document, `current`), `topics`, `venues` and `speakers`. Built-in venues are stored only as changes on top of `VENUES`. If you rename a field, convert old saved data on load.
