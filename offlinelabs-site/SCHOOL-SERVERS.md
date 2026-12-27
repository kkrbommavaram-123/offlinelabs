# Offline Labs on school servers: Kiwix and Kolibri

`node offlinelabs-site/build.js` makes three packages from every lab that is `ready` in `catalog.json`. A new lab joins them by itself.

| Package | Where | For |
|---|---|---|
| All labs in one ZIP | `/download/offlinelabs-all-labs.zip` | USB sticks and memory cards. `START-HERE.html` links to the labs. |
| Kiwix file | `/download/offlinelabs.zim` | The Kiwix app or a Kiwix server. Works at once; the library steps below only make it easier to find. |
| Kolibri files | `offlinelabs-site/kolibri/` (not on the site) | `tools/kolibri_channel.py`, which uploads them to Kolibri Studio. |

The licence comes from `bundle/licence.json`: CC BY 4.0 for text, pictures and translations, MIT for the code. The creator is given as "Offline Labs".

## Kiwix Community Library

You need your own Kiwix account and your own GitHub account.

1. Make an account at https://cms.openzim.org. Turn on two-factor login (2FA) in the account's **Settings**, then log out and in again with it. The CMS refuses accounts without 2FA.
2. In the CMS, click your name at the top right and choose **Copy user ID**. Do not use **Copy token** in the same menu: a token works like a password.
3. Open [Kiwix's request form](https://github.com/openzim/zim-requests/issues/new?template=upload-community-zim.md) on GitHub. The request is public. Use the title and text below, with your user ID in it. Read it first: as publisher you vouch for what it says.
4. Kiwix creates the title, allows your account to upload, and says so in the request.
5. In the CMS, open the title "Offline Labs", then the **Upload** tab. Choose the URL option and paste `https://offlinelabs.org/download/offlinelabs.zim`, or drop in the downloaded file. Press **Upload**.
6. Kiwix checks it, asks for changes if needed, and publishes it. To update later, upload a newer file.

Title: `Upload community ZIM: Offline Labs`

```
- [x] I have a CMS account
**Your CMS user account ID**: PASTE-YOUR-USER-ID-HERE

- [x] Original Website(s) URL: https://offlinelabs.org
- [x] Content is legal in Switzerland
- [x] Content does not advertise fringe theory
- [x] Content is free content
  License: CC BY 4.0 (text, pictures, translations), MIT (code)
- Scraper or tool used: our own ZIM writer, part of the site's build
- Suggested Title Name: offlinelabs.org_mul_all

ZIM: https://offlinelabs.org/download/offlinelabs.zim

- [x] ZIM Title: Offline Labs
- [x] ZIM Description: Science practicals you do yourself, in ten languages, with no internet
- [x] ZIM Publisher: Offline Labs
- [x] ZIM Creator: Offline Labs
- [x] ZIM Language: eng,hin,tel,tam,ben,ara,spa,fra,por,swa
  One file for all languages, because every page contains all ten and separate files would repeat the same labs.
- [x] zimcheck raises no significant errors (zimcheck -A passes)
```

These steps were checked on 2026-12-22 against Kiwix's request form and the source code of the CMS, not by going through the screens.

## Kolibri

1. Make an account at https://studio.learningequality.org.
2. In Studio, open **Settings**, then **API Tokens**, and copy the token. Treat it like a password: do not send it to anyone or put it in a file.
3. On GitHub, open the repository's **Settings**, **Secrets and variables**, **Actions**, **New repository secret**. The name is `STUDIO_TOKEN` and the value is the token.
4. On GitHub, open **Actions**, **Kolibri channel**, **Run workflow**. It makes the channel "Offline Labs", or updates it.
5. In Studio, open the channel. If it says "Updated resources are ready for review", open that review, look through it and press **Deploy**. Every upload waits there first. The review page shows "0 resources" beside each folder; that is a display fault in Studio, and the total at the bottom is right.
6. Press **Publish**. Schools can now import the channel with the channel token that Studio shows.
7. To have it listed for everyone: **Share**, then **Submit to community library**. Learning Equality reviews it.

When labs are added or changed, repeat steps 4 to 6, and step 7 to have the new version listed. In step 4, check that the run started after the last pull request was live.

## What was checked

- Kiwix: `zimcheck -A` passes, and in kiwix-serve every page and lab opens with no missing file, no broken link and no request to the internet. Not tried: the Kiwix apps for phones and Windows.
- Kolibri: every lab was opened in Kolibri 0.19.5 as a guest (again on 2026-12-27, with 60 labs). A practical survives a reload: for a guest as long as the tab is open, for a signed-in student in the account. The upload works on one file at a time, because ricecooker 0.8.0 loses some pictures when labs and reading pages share one and it works on several at once. It takes some minutes.
- Kolibri does not let a lab open the print window, so the Print button of a lab sheet does nothing there. Print from the site or from a lab file instead.
- The teacher's page for test mode is in the ZIP and the Kiwix file, but not in the Kolibri channel. Teachers who use Kolibri can open it on the site or from its own file.
- Kiwix has no full-text search here, only search by title.

Sources: [Kiwix Community Library](https://hub.kiwix.org/weblog/2026/11/community-library-your-zims-available-to-all/), [ZIM naming](https://github.com/openzim/overview/wiki/ZIMs-Naming-Convention), [Kolibri Community Library](https://medium.com/learning-equality/introducing-the-kolibri-community-library-9a83a575ebe8), [how to submit](https://community.learningequality.org/t/share-your-kolibri-channels-in-the-community-library/4002).
