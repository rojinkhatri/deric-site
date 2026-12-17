# getderic.com

The launch site for Deric, a self-improvement app that pays you back for completing your goals. Built and looked after by Dropix.

## How it's hosted
- GitHub Pages from the `main` branch of this repository, with `CNAME` = getderic.com.
- **A push to `main` is a deploy.** Work on a branch, and merge to `main` only when Rojin says go.
- Pages are plain HTML. `/faq` serves `faq.html`, and so on.

## Files
- `index.html`, `how-it-works.html`, `faq.html`, `privacy.html`, `terms.html`: each page keeps its own styles in the head.
- `fx.css` and `fx.js`: the motion layer on every page. It includes:
  - the particle hero, the letter reveal, magnetic buttons and 3D tilt cards
  - rolling money numbers, the floating phone and the goals ticker
  - smooth scrolling (Lenis 1.1.13 from unpkg), page cross-fades and the custom pointer
  - All of it switches off for visitors who ask for less motion (`prefers-reduced-motion`).
- `sitemap.xml`, `robots.txt`, plus a canonical link and Open Graph tags in every page head. `index.html` has WebSite and Organization JSON-LD, and `faq.html` has FAQPage JSON-LD.
- `<key>.txt` in the root is the IndexNow key. Use it to tell search engines about changed pages after a deploy.

## Things to know
- The waitlist form posts to Formspree for real. Never test it with fake addresses on the live site.
- The site sets no cookies, so there is no cookie banner.
- The money slider's numbers come from `updateMoney()` in `index.html`: 40% back at 50%, 70% at 75%, 2x at 100%. Change them there if the plan changes.
- Previews are made from an empty folder with a separate Cloudflare worker (see Dropix `playbooks/deploy.md`), never from this repo.
