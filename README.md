# for you 🤍

A little website that says I love you.

## Make it yours

Everything personal is in **`config.js`**: her name, the letter, photo captions, the reasons jar, the countdown to your next visit, and the finale words. Edit it, save, and refresh.

`portrait.js` holds her face as letter art (made from `photos/11.jpg`). Don't edit that one by hand.

To preview it, just double-click `index.html`.

## Put it online with GitHub Pages (free)

1. Go to https://github.com/new and create a repo (e.g. `for-you`). Set it to **Public**; free Pages needs that. Don't add a README.
2. In Terminal:

   ```bash
   cd ~/Desktop/i-love-you
   git add .
   git commit -m "for you"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/for-you.git
   git push -u origin main
   ```

3. On GitHub, open the repo → **Settings** → **Pages** → under *Build and deployment* pick **Deploy from a branch** → branch **main**, folder **/ (root)** → **Save**.
4. Wait about a minute. Your site is live at **https://YOUR-USERNAME.github.io/for-you/**. Send her that link.

To change something later, edit the files, then:

```bash
git add . && git commit -m "update" && git push
```

GitHub redeploys on its own in about a minute.

> Heads up: a public repo means anyone who finds the link or the repo can see the photos. Remove any photo she'd rather keep private before pushing.
