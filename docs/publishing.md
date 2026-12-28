# Publishing

For maintainers. The two packages always share one version number.

## The first time

**1. Publish both packages from your computer.** You need an [npm](https://www.npmjs.com) account with two-factor authentication.

```sh
npm install
npm test
npm login
npm publish --workspace wander-snow
npm publish --workspace wander-chats
```

`npm publish` builds first. Add `--dry-run` to see what would go in without sending anything.

**2. Tell the app that it is out.** In `packages/chats/src/site.js`, set `published: true` and `source: 'https://github.com/sahilxkhadka/wander-chats'`. Until then the app says that its code has to wait for npm, and shows no link to the project.

**3. Let GitHub publish from now on.** On npmjs.com, open each package, then Settings, then Trusted publishing, and add GitHub Actions:

| Field | |
| --- | --- |
| Organization or user | `sahilxkhadka` |
| Repository | `wander-chats` |
| Workflow filename | `release.yml` |
| Allowed action | `npm stage publish` |

There is no token to store anywhere. A new entry expires if nothing is published with it [within two days](https://docs.npmjs.com/trusted-publishers), so do this shortly before the next release.

**4. Switch on what the project uses on GitHub.** In the repository's settings:

- Advanced Security: private vulnerability reporting, which [SECURITY.md](../SECURITY.md) points to.
- General: Discussions, if you want a place for questions and photos of snowmen.

## The website

The chat lives at [wander-chats.vercel.app](https://wander-chats.vercel.app), on [Vercel](https://vercel.com). [Import the repository](https://vercel.com/new/import?s=https://github.com/sahilxkhadka/wander-chats) with `packages/chats` as the Root Directory, and press Deploy. `packages/chats/vercel.json` holds every other setting, and there are no environment variables. After that, each push to `main` updates the website, and each pull request gets a preview of its own.

That file sends the same security headers as `packages/chats/server.js`. A test makes sure that they stay the same.

## Every release after that

1. Write what is new in [CHANGELOG.md](../CHANGELOG.md).
2. Run `npm run wardrobe` if there are new outfits, and look at the picture.
3. Run `npm run release 0.2.0` with the new number. It changes the version everywhere.
4. Commit, push, and [make a release on GitHub](https://github.com/sahilxkhadka/wander-chats/releases/new) with the tag `v0.2.0`.
5. The release workflow tests everything and hands both packages to npm. They wait there until you approve them: open the package on npmjs.com, or run `npm stage list` and `npm stage approve <id>`.

Which number? A new outfit, command or option raises the middle one. A fix raises the last one. Anything that breaks someone's page raises the first one, or the middle one while it is still 0.
