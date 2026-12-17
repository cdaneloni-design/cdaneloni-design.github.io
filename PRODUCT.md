# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Carlo Daneloni's wider professional network: recruiters, hiring teams in finance and strategy, alumni, founders, investors, and people he meets at events. The usual visit comes right after a CV, a LinkedIn profile, an introduction or a conversation. The visitor wants to know three things: who he is, whether the claims hold up, and whether to get in touch. No single employer type is the main audience. The site is his general calling card.

## Product Purpose
A one-page personal site that presents Carlo as a candidate and collaborator in strategy, finance and growth. A visit succeeds when the visitor:
1. **Gets in touch** through LinkedIn or email.
2. **Trusts the CV.** Certificates, transcripts, references, a real case study and awards back up each claim.
3. **Remembers him.** His personal story (Arezzo, the farm summer, Il Borro, his interests) sets him apart from other candidates with similar CVs.

## Positioning
The claims are ones other candidates cannot simply copy, because they are documented:
- First Class Honours at Greenwich.
- MSc in Economics and Strategy for Business at Imperial College London, since Sep 2026.
- Incoming JPMorgan Global Finance & Business Management Intern for summer 2027.
- Back-to-back business competition wins.
- A delivered consultancy report for a real client, Enterprise Mobility.
- Hands-on market entry and fundraising work with measured results.

All of this rests on a grounded Tuscan upbringing and work ethic. He presents himself as someone who gets on with the work rather than talking about it.

## Operating Context
- People mostly open the site from a link: in a CV, on LinkedIn, in an email signature, or straight after meeting him.
- Many skim on a phone. Others read closely on a desktop while comparing him to other candidates.
- Supporting files open from the page:
  - the CV PDF
  - the Greenwich degree certificate and transcript
  - the Enterprise Mobility PDF report and the interactive case study page
- **Hosting:** static files on GitHub Pages with a custom domain, carlodaneloni.com, per `website-launch-guide.md`. Google Search Console is verified with `google0f0b28ca36246818.html`.

## Capabilities and Constraints
- **Source of truth:** the root `index.html`. It is a single self-contained static HTML file with no framework and no build step. `publish/` is an older snapshot. Don't treat it as current.
- **Missing files:** the root page links to `greenwich-degree-certificate.pdf`, `greenwich-transcript.pdf`, `enterprise-mobility-case-study.html` and `enterprise-mobility.pdf`. These exist only in `publish/` right now. Keep these links working when deploying.
- **Current CV:** `Carlo-Daneloni-CV-JPM.pdf`.
- **Existing interactions:** a ⌘K command palette, an animated stat counter, a photo carousel and a contact section.
- **Undecided:** whether `publish/` is still the folder that gets deployed.

## Brand Commitments
- The name is Carlo Daneloni, and the tagline is "Strategy, Finance & Growth".
- **Voice:** first person, plain, understated and concrete. Short sentences. No hype.
- **Signature quote:** "Life is full of trains, but you have to go to the station to catch them."
- **Identity:** from Arezzo, based in London. The tagline on the old version was "International Business & Strategy". The current one is "Strategy, Finance & Growth".

## Evidence on Hand
- **Experience:**
  - JPMorgan (incoming 2027)
  - Blackmont Consulting: market sizing, a 7S diagnostic, a ₹50–52 Cr opportunity
  - Female Archetypes: a £10,000 grant and a 48-prospect investor database
  - FeedEat UK launch: 10 pitches, 3 clients
  - Il Borro Relais & Châteaux
  - Promode SRL
  - farm work
- **Education:** Imperial MSc, the Greenwich BA (First), Kaplan English (C1) and the Scientific Lyceum in Arezzo.
- **Awards:**
  - Champions of Consultancy 2026
  - Star of the Future
  - Global Business Simulation, won in 2024–25 and 2025–26
  - Chinese Government Mobility Programme, June 2026
  - co-founder of two student societies
- **References:** written quotes from Dr Zheyuan Hu and Dr Balint Dioszegi at Greenwich Business School.
- **Projects:** the Enterprise Mobility "Residential Mobility 2.0" report (44 pages, with an interactive case study), the FeedEat UK launch and the Sabrina Candi law firm website.
- **Photos:** in `publish/`, `Event Photos/`, `Unsorted Photos/` and `case-study-assets/`. Employer logos are in `logos/`. Open Graph images are `og-image-2026.png` and `og-image.jpg`.
- **Not to fabricate:** never invent metrics, testimonials, employers, awards or dates. Every claim must trace back to the CV or the documents above.

## Product Principles
1. **Proof over adjectives.** Back every claim with a number, a document, a named organisation or a reference.
2. **Make contact effortless.** LinkedIn and email should always be one step away.
3. **Show the person behind the CV.** Keep the personal story as a reason to remember him, not as filler.
4. **Keep it current.** Dates, roles and the tagline must match the latest CV. The site loses trust the moment it is out of date.
5. **Understated confidence.** Let the facts carry the weight, in line with his "get on with the work" voice.
