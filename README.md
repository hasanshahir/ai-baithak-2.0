# AI Baithak session planner

A small web app for planning the next [AI Baithak](https://ai-baithak.com/) session, a free, in-person AI meetup in Karachi. It answers four questions:

1. **What should we build next?** Topics are ranked by sliders you control, plus votes.
2. **Who is qualified to lead it?** Each topic has its own speaker requirements. Candidates are scored against them.
3. **Which room fits?** Karachi venues, filtered by area, size and needs, with a status for each request.
4. **Will the right people find it?** A search listing (SEO) written for attendees or speakers, with checks and code to copy.

Each choice comes with a suggested pick and the reasons for it.

The plan tab turns the choices into a timed run sheet, a list of what is still open, and messages to send to the venue and speaker.

This is an organiser's working tool, not the official AI Baithak website.

## Run it

There is nothing to install or build. Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8765
```

Then open http://localhost:8765.

For live syncing, RSVPs, exports and the Operations & Export Studio, run the Node server instead (stop the other one first, as both use port 8765):

```
node server/index.mjs
```

The server has no sign-in, so keep it on your own computer or a trusted network. Optional AI keys are listed in [docs/API.md](docs/API.md).

## Where data is saved

| Where the page runs | Where changes are saved |
| --- | --- |
| Local file, local server or ordinary web host | That browser only (`localStorage`) |
| Node server | `data/db.json` on the server, shared live with everyone connected |
| Published as a Claude artifact with the `db` capability | A database shared with the page's editors |

"Ask Claude to compare", "Improve with Claude", "Suggest topics with Claude" and "Search the web for more rooms" appear in a Claude artifact with the `sample` capability, and on the Node server. Some need an AI key there: see [docs/FEATURES.md](docs/FEATURES.md).

## Read next

- [docs/OVERVIEW.md](docs/OVERVIEW.md): the features on one page, and ideas for the future
- [docs/FEATURES.md](docs/FEATURES.md): everything the app does, and what it doesn't
- [docs/CONTEXT.md](docs/CONTEXT.md): what AI Baithak is, its rules, and why the app works as it does
- [docs/API.md](docs/API.md): the Node server, its endpoints and AI keys
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md): colours, type and components
- [docs/DATA.md](docs/DATA.md): how topics, venues and scores are defined, and how to change them
- [CONTRIBUTING.md](CONTRIBUTING.md): how to make and check a change
- [CLAUDE.md](CLAUDE.md): short instructions for AI coding assistants
