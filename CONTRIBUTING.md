# Contributing

Corrections to venue facts are as useful as code.

1. Create a branch from `main`.
2. Edit `index.html`. Read [docs/DATA.md](docs/DATA.md) before changing topics, venues or scoring.
3. Check your change using the list below.
4. Open a pull request saying what changed. For a venue fact, include a source or say who confirmed it and when.

## Check before you open a pull request

Run the server checks, which use a temporary data file:

```
node tests/smoke.mjs
```

The page itself has no automated tests, so check by hand:

- All five tabs open with no errors in the browser console.
- Moving a slider reorders the topics, and voting changes the count.
- A candidate's result changes as you score them.
- Updating a room changes its marks and its place in the list.
- "Use this" on a suggestion picks that option.
- The search listing's checks change as you edit its title and description.
- The plan shows the right times, open items and messages.
- Choices are still there after a reload.
- Nothing scrolls sideways at 375 pixels wide, in light and dark mode.

## House rules

- Don't add a venue fact without a source or a confirmation. Leave it unknown.
- Don't invent speakers, partners or numbers.
- Don't commit personal data, passwords or keys. The repository is public.
- Put new features in `features/<name>/`. No build step unless the team agrees otherwise.
- Escape any user-entered text with `esc()` before it goes into HTML.
- Write plain English with no hype.

## Licence

No licence has been chosen yet. The repository owner needs to decide this before others reuse the code.
