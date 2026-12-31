<h1 align="center">Tracker Blocker for Mailspring</h1>

<p align="center">
  Blocks tracking pixels in the mail you receive in <a href="https://getmailspring.com">Mailspring</a>, and tells you who was tracking you. Other images keep loading.
</p>

<p align="center">
  <a href="https://github.com/AlexandreAgrn/mailspring-tracker-blocker/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/AlexandreAgrn/mailspring-tracker-blocker?color=5558c8&label=release"></a>
  <img alt="Made for Mailspring 2" src="https://img.shields.io/badge/Mailspring-2.0-f0937a">
  <a href="LICENSE.md"><img alt="GPL-3.0 license" src="https://img.shields.io/badge/license-GPL--3.0-2e7a55"></a>
</p>

<p align="center"><img src="docs/message.png" alt="A newsletter in Mailspring with the line: 3 trackers blocked, Mailchimp, SendGrid, 1 unknown" width="576"></p>

<sub>Illustration with a fictional sender.</sub>

## ✨ What it does

- **Blocks known trackers:** 468 rules for 319 services, from the [MailTrackerBlocker](https://github.com/apparition47/MailTrackerBlocker) list.
- **Blocks unknown ones:** invisible images, 2 pixels or less, or hidden.
- **Looks everywhere an image can hide:** `img`, `srcset`, `picture`, backgrounds, style sheets.
- **Names them:** a line above the message says how many were blocked and whose they were. A service is only named when the address proves it; the others are counted as unknown, with their domain.
- **Covers your replies:** trackers in the message you quote are removed too, so they are not loaded again, by you or by the next reader.
- **Leaves you in control:** allow trackers for one message, or for a sender.
- **Cleans links:** removes `utm_*`, `mc_eid` and similar parameters from the links of the messages you read. Unsubscribe links and signed links are left alone, and redirects are not unwrapped. A switch turns it off.

### Mailspring's own read receipts

Read receipts sent by other Mailspring users are **not blocked by default**: they are a Mailspring Pro feature, sent by a person rather than a mailing service. A switch in the preferences blocks them too.

## 📦 Install

1. Download `tracker-blocker-vX.Y.Z.zip` from the [latest release](https://github.com/AlexandreAgrn/mailspring-tracker-blocker/releases/latest) and unzip it, or clone this repository **without** running `npm install`.
2. In Mailspring: **Developer > Install a Plugin...**, then choose the `tracker-blocker` folder.
3. **Quit Mailspring completely (Cmd+Q) and relaunch it.**

To update, repeat these steps: a new version replaces the previous one.

To remove the plugin, quit Mailspring, then delete the `tracker-blocker` folder from Mailspring's `packages` folder:

| System | Folder |
| --- | --- |
| macOS | `~/Library/Application Support/Mailspring/packages` |
| Windows | `%APPDATA%\Mailspring\packages` |
| Linux | `~/.config/Mailspring/packages` |

Requires Mailspring 2. Built and tested on Mailspring 2.0.3.

## ⚙️ Settings

![Preferences > Tracker Blocker](docs/settings.png)

The values are stored in Mailspring's `config.json`, under `"tracker-blocker"`.

The plugin speaks English, French and German, following Mailspring's language.

## 🔒 Privacy

Everything happens on your computer. The list comes with the plugin and is updated with it: nothing is downloaded, and the plugin makes no network requests.

## How it decides

1. The message is parsed in a document that is never displayed, so nothing is fetched while looking.
2. Rules with a domain and a path block the image whatever its size.
3. Rules with only a domain spare images that are declared visible: some services host real pictures on the domain they track with.
4. Rules with only a path, such as `/open.gif`, need a second sign, such as an invisible image. Ordinary images can share the same path.
5. Images hidden until a media query shows them, the mobile version of a picture for instance, are kept.
6. A message without trackers is displayed exactly as it was received.

## Known limitations

- A full-size picture with an address unique to you can also tell that you opened the message. It cannot be told apart from an ordinary picture. To block everything, turn off automatic image loading in Mailspring's preferences.
- Clicking a tracked link still tells the sender that you clicked.

## 🎨 Companion theme: Brume

<p align="center">
  <a href="https://github.com/AlexandreAgrn/mailspring-theme-brume"><img src="https://raw.githubusercontent.com/AlexandreAgrn/mailspring-theme-brume/main/screenshots/brume.png" alt="Brume for Mailspring: navigation rail, thread list and a conversation" width="80%"></a>
</p>

[Brume](https://github.com/AlexandreAgrn/mailspring-theme-brume) is a light, pastel theme for Mailspring, in two variants, ready for Mailspring 2. Tracker Blocker is fully compatible: the line above the message takes Brume's accent color, as in the picture above.

## 🛠️ Development

```sh
npm install
npm test        # compiles to lib/ and runs the tests
```

Mailspring does not compile TypeScript at runtime, so the compiled `lib/` folder is committed. Run `npm run build` before committing a change.

To update the list:

```sh
git clone --depth 1 https://github.com/apparition47/MailTrackerBlocker /tmp/mtb
node scripts/build-list.js /tmp/mtb
```

## 💬 Feedback

A tracker that got through, or a picture that disappeared? [Open an issue](https://github.com/AlexandreAgrn/mailspring-tracker-blocker/issues) with the image's address, with the identifiers in it changed.

## License and credits

GPL-3.0, like Mailspring. The tracker list in `data/trackers.json` is adapted from MailTrackerBlocker by Aaron Lee, under the BSD 3-Clause license: see [data/LICENSE-MailTrackerBlocker.txt](data/LICENSE-MailTrackerBlocker.txt).
