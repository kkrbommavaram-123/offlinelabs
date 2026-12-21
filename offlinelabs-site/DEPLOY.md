# Putting offlinelabs.org live: GitHub + Cloudflare Pages + GoDaddy

The plan: the code lives in a private GitHub repository called `offlinelabs`. Cloudflare Pages watches the repository, builds the site and serves it. Every push to `main` updates the live site within a minute or two. GoDaddy stays the place where the domain is registered, but its DNS moves to Cloudflare.

You do steps 2 to 5 yourself, because they need your own logins. Never send anyone your passwords; the sites ask you directly.

## 1. Repository (Claude does this once you've connected GitHub)

The repository holds `titration-lab/` (the lab) and `offlinelabs-site/` (the website). The build needs only Node.js, with no packages to install.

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

## 4. Connect the repository to Cloudflare Pages

1. In Cloudflare, go to **Workers & Pages**, then **Create application**. Choose the link to Pages (**Get started** or **Continue to Pages**), then **Import an existing Git repository**.
2. Choose **GitHub** and sign in. When GitHub asks which repositories Cloudflare can see, choose **Only select repositories** and pick `offlinelabs`.
3. Select `offlinelabs`, then choose **Begin setup**. Fill in:

   | Field | Value |
   |---|---|
   | Project name | `offlinelabs` |
   | Production branch | `main` |
   | Framework preset | None |
   | Build command | `node offlinelabs-site/build.js` |
   | Build output directory | `offlinelabs-site/public` |
   | Root directory | leave empty |
   | Environment variable | `NODE_VERSION` = `22` |

4. Choose **Save and Deploy**. After a minute you get a test address, `offlinelabs.pages.dev`. Open it and check that it works.

## 5. Use your domain

1. Open the Pages project and choose **Custom domains**, then **Set up a custom domain**. Enter `offlinelabs.org` and choose **Continue**, then confirm. Cloudflare adds the DNS record itself.
2. Repeat for `www.offlinelabs.org`.
3. Wait until both show **Active**. The HTTPS certificate is set up automatically, usually within a few minutes.

## Updating the site later

Change the files in the repository and push to `main`. Cloudflare rebuilds the site automatically. Phones that already saved the site pick up the new version the next time they are online.

## Check after it is live

1. Open https://offlinelabs.org on a phone and open the titration lab once.
2. Turn on airplane mode, close the browser, and open offlinelabs.org again. The home page, the lab and the about page should all open.
3. In Chrome on Android, the menu should offer **Install app** or **Add to Home screen**.
4. Tap **Download offline file**, send the file to another phone by WhatsApp, and open it there with no signal.

## Still open

- A licence. I suggest MIT for the code and CC BY 4.0 for the text and translations. Without one, other people may not legally reuse or translate the lab.
- A contact address for feedback. There is none on the site yet.
- Credits: left out on purpose for now.

Sources: [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/), [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/platform/custom-domains/), [GoDaddy: change nameservers](https://www.godaddy.com/en/help/edit-my-domain-nameservers-664).
