# Offline Labs on school servers: Kiwix and Kolibri

`node offlinelabs-site/build.js` makes three packages from every lab that is `ready` in `catalog.json`. A new lab joins them by itself.

| Package | Where | For |
|---|---|---|
| All labs in one ZIP | `/download/offlinelabs-all-labs.zip` | USB sticks and memory cards. `START-HERE.html` links to the labs. |
| Kiwix file | `/download/offlinelabs.zim` | The Kiwix app or a Kiwix server. Works at once; the library steps below only make it easier to find. |
| Kolibri files | `offlinelabs-site/kolibri/` (not on the site) | `tools/kolibri_channel.py`, which uploads them to Kolibri Studio. |

The licence comes from `bundle/licence.json`: CC BY 4.0 for text, pictures and translations, MIT for the code. The creator is given as "Offline Labs".

## Kiwix Community Library

You need your own accounts for steps 1 and 2.

1. Make an account at https://cms.openzim.org.
2. Open a request at https://github.com/openzim/zim-requests/issues/new/choose with the template for uploading a community ZIM. Use the text below and add your user name from step 1.
3. Kiwix creates the title and gives your account permission to upload.
4. Download https://offlinelabs.org/download/offlinelabs.zim. It is saved as `offlinelabs.org_mul_all_<year>-<month>.zim`. Upload it.
5. Kiwix checks it, asks for changes if needed, and publishes it. To update later, upload a newer file.

> **Upload community ZIM: Offline Labs**
>
> - Name: `offlinelabs.org_mul_all`
> - Title: Offline Labs
> - Description: Science practicals you do yourself, in ten languages, with no internet
> - Website: https://offlinelabs.org
> - Languages: eng, hin, tel, tam, ben, ara, spa, fra, por, swa (every page has all ten)
> - Creator and publisher: Offline Labs
> - Licence: CC BY 4.0 for text, pictures and translations; MIT for the code
> - Made with: our own writer, part of the site build. It passes `zimcheck -A`.
> - Educational content, made by us. Translations are first drafts that teachers have not checked yet.
> - CMS user name: …

## Kolibri

1. Make an account at https://studio.learningequality.org.
2. In Studio, open **Settings**, then **API Tokens**, and copy the token. Treat it like a password: do not send it to anyone or put it in a file.
3. On GitHub, open the repository's **Settings**, **Secrets and variables**, **Actions**, **New repository secret**. The name is `STUDIO_TOKEN` and the value is the token.
4. On GitHub, open **Actions**, **Kolibri channel**, **Run workflow**. It makes the channel "Offline Labs", or updates it.
5. In Studio, open the channel, look through it and press **Publish**. Schools can now import it with the channel token that Studio shows.
6. To have it listed for everyone: **Share**, then **Submit to community library**. Learning Equality reviews it.

When labs are added or changed, repeat steps 4 and 5.

## What was checked

- Kiwix: `zimcheck -A` passes, and in kiwix-serve every page and lab opens with no missing file, no broken link and no request to the internet. Not tried: the Kiwix apps for phones and Windows.
- Kolibri: every lab was opened in Kolibri 0.19.5 as a guest. A practical survives a reload: for a guest as long as the tab is open, for a signed-in student in the account. Not tried: uploading to Studio itself.
- Kolibri does not let a lab open the print window, so the Print button of a lab sheet does nothing there. Print from the site or from a lab file instead.
- The teacher's page for test mode is in the ZIP and the Kiwix file, but not in the Kolibri channel. Teachers who use Kolibri can open it on the site or from its own file.
- Kiwix has no full-text search here, only search by title.

Sources: [Kiwix Community Library](https://hub.kiwix.org/weblog/2026/11/community-library-your-zims-available-to-all/), [ZIM naming](https://github.com/openzim/overview/wiki/ZIMs-Naming-Convention), [Kolibri Community Library](https://medium.com/learning-equality/introducing-the-kolibri-community-library-9a83a575ebe8), [how to submit](https://community.learningequality.org/t/share-your-kolibri-channels-in-the-community-library/4002).
