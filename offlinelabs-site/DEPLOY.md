# Putting offlinelabs.org live: GitHub + Cloudflare Pages + GoDaddy

The plan: the code lives in a public GitHub repository called `offlinelabs`. Cloudflare watches the repository, builds the site and serves it. Every push to `main` updates the live site within a minute or two. GoDaddy stays the place where the domain is registered, but its DNS moves to Cloudflare.

You do steps 2 to 5 yourself, because they need your own logins. Never send anyone your passwords; the sites ask you directly.

## 1. Repository (done)

The public repository `kkrbommavaram-123/offlinelabs` holds `titration-lab/` and `circuit-lab/` (the labs) and `offlinelabs-site/` (the website). The build needs only Node.js, with no packages to install.

## 2. Cloudflare account and domain

1. Sign up at dash.cloudflare.com (the Free plan is enough).
2. Choose **Add a domain**, type `offlinelabs.org`, and choose the **Free** plan. Leave the DNS records it finds as they are.
3. Cloudflare shows two nameservers, such as `anna.ns.cloudflare.com` and `bob.ns.cloudflare.com`. Keep this page open.

## 3. Point GoDaddy at Cloudflare

1. Sign in to GoDaddy and open **Domain Portfolio**. Select `offlinelabs.org`.
2. Open the **DNS** tab. If it shows **DNSSEC** switched on, turn it off first.
3. Open the **Nameservers** tab and choose **Change Nameservers**. Tick **I understand and wish to proceed**, then choose **Continue**.
4. Choose **I'll use my own nameservers**. Enter the two Cloudflare nameservers and remove any others. Choose **Save**, then **Continue**. GoDaddy may ask for a verification code.
5. This usually takes effect within an hour, and at most 48 hours. Cloudflare emails you when the domain is **Active**. You can do step 4 while you wait.

## 4. Connect the repository to Cloudflare

Cloudflare's newer dashboard creates a **Worker** (not a classic Pages project) when you import a repository. The repository has a `wrangler.jsonc` file that tells it to serve the built site, so the defaults work.

1. In Cloudflare, go to **Workers & Pages** → **Create application** → import the GitHub repository `offlinelabs` (give Cloudflare access to just that repository when GitHub asks).
2. Fill in:

   | Field | Value |
   |---|---|
   | Project name | `offlinelabs` |
   | Build command | `node offlinelabs-site/build.js` |
   | Deploy command | `npx wrangler deploy` (the default) |
   | Preview command | leave the default |
   | Root directory (Advanced settings) | leave empty |

3. Choose **Deploy**. After a minute or two you get a test address ending in `workers.dev`. Open it and check it.

## 5. Use your domain

1. Wait until Cloudflare shows the domain as **Active** (nameservers accepted). Then open the `offlinelabs` Worker → **Settings** → **Domains & Routes** → **Add** → **Custom domain**, enter `offlinelabs.org` and confirm. Cloudflare adds the DNS record itself.
2. Repeat for `www.offlinelabs.org`.
3. Wait until both show **Active**. The HTTPS certificate is set up automatically, usually within a few minutes.

## Updating the site later

Change the files in the repository and push to `main`. Cloudflare rebuilds the site automatically. A phone keeps what it has saved and renews it, one file after another, when it is online: the lab that is open at once, the others within a day.

## If the site no longer updates

A commit on `main` that Cloudflare builds has the check "Workers Builds: offlinelabs" on GitHub. If new commits lack it, open the `offlinelabs` Worker → **Settings** → **Builds**. When "Git repository" shows only **Connect**, the link is lost: connect `kkrbommavaram-123/offlinelabs` again with the values of step 4 and the production branch `main`. Then push a commit to `main`, because connecting alone starts no build.

## Check after it is live

1. Open https://offlinelabs.org on a phone, then open one lab and wait until it says "Saved".
2. Turn on airplane mode, close the browser, and open that lab again. It should open. A lab that you have not opened should say that it is not saved, and list the one that is.
3. In Chrome on Android, the menu should offer **Install app** or **Add to Home screen**.
4. Tap **Download offline file**, send the file to another phone by WhatsApp, and open it there with no signal.

## Still open

- Credits: left out on purpose for now.

Sources: [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/), [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/platform/custom-domains/), [GoDaddy: change nameservers](https://www.godaddy.com/en/help/edit-my-domain-nameservers-664).
