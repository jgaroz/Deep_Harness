# Contributing

Thank you for looking under the hull. Corrections, clearer explanations, new dives and better drawings are all welcome.

## Get started

You need [Node](https://nodejs.org) 22 or newer, and Chrome, Edge or Chromium for the browser tests. There is nothing to
install.

```sh
npm start                 # play at http://localhost:8123
npm test                  # the quick checks, about a second
npm run test:browser      # every dive in a real browser, about a minute
npm run look -- tank      # a picture of any screen, in shots/
```

## Good first changes

- **A sentence that is hard to understand.** All the texts are in `js/levels.js`.
- **An answer that can be argued with.** Open an issue with the dive, the question and your reason. If two answers can be
  defended, the question is wrong.
- **Something that looks broken.** Tell us the size of your window and its zoom, and add a picture.
- **A new dive.** Read [docs/levels.md](docs/levels.md), and open an issue with your idea before you write it all:
  one sentence that says what players will be able to do afterwards.

## Make a change

1. Read the guide for your kind of change: [levels](docs/levels.md), [architecture](docs/architecture.md) or
   [artwork](docs/artwork.md). [Decisions](docs/decisions.md) explains why some things are the way they are.
2. Keep the change to one topic.
3. Run `npm run format`, `npm test` and `npm run test:browser`.
4. Look at what you changed, on a computer and on a phone: `npm run look -- <screen> --size desktop,phone`.
5. Add a line to [CHANGELOG.md](CHANGELOG.md), under "Unreleased", if players or contributors would notice.
6. Open a pull request, and say what you checked and what you did not.

The rules of the project are in [AGENTS.md](AGENTS.md). They are the same for people and for agents.

## Working with a coding agent

You are welcome to use one. The project is set up for it: [docs/harness.md](docs/harness.md) explains how. Whatever an
agent wrote is yours when you send it, so read it first, and play the dive that you changed.

## License

By contributing you agree that your work is published under the [MIT license](LICENSE) of the project.
