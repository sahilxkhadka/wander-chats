# Security

Found a way to misuse something here? Please do not open a public issue. Report it privately: [Security, then Report a vulnerability](https://github.com/sahilxkhadka/wander-chats/security/advisories/new). You will hear back within a week.

Fixes go into the newest version, so please check that it still happens there.

These are the places we care about most:

- **The local server** (`packages/chats/server.js`). It listens on your own computer only, and should never hand out anything but the page.
- **Text in the chat.** What people type, and what they put in a command of their own, must always stay text. It should never become part of the page.
- **Code that runs in the chat.** It runs in a sandboxed frame, and should not get out of there.
- **The snow on other people's sites.** It loads nothing, stores nothing and sends nothing.
