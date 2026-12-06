# Selling domains plan (11 Nov 2026)

The live, editable version is the doc "Selling domains plan": https://claude.ai/artifact/H4M64jmQiW1gckThSQK7un
This copy is for code sessions; if they disagree, the doc wins.

**Goal.** Businesses buy their own web address inside our dashboard, already connected to their page, through one
reseller (Openprovider) for .com, .co.il and hundreds of other endings. Free for the first year with a paid custom site, renewed every year.

**Today.** `backend/routes/marketplace/custom_domains.py` connects an address a business already owns: Railway adds
it and issues the certificate, the owner copies a CNAME and a TXT record, `frontend/server.js` serves the business
page on that host. Missing: selling the address, and setting it up with nothing for the owner to copy.

**Reseller: Openprovider** (Tzvi, 6 Dec 2026). One free account and API for .com, .co, .app, .shop and .co.il
(1,900+ endings); a prepaid balance pays for each domain; a free account pays normal prices, the paid plan gives
wholesale prices. Test system still to confirm. .co.il: the registrant confirms an email within 72 hours or the order
fails; a business gives its company number; contact data must stay accurate. OpenSRS was the first pick but its
reseller sign-up was stuck for weeks (tickets 13121103, 13148917), so it is on hold. Name.com does not list .co.il.
Namecheap: API needs $50 balance or 20 domains plus whitelisted fixed IPs.

**Hosting limit.** Railway Pro: 20 custom domains per service; the frontend uses 2 (myisraelrental.com, www) as of
11 Nov 2026, and the planned *.myisraelrental.com wildcard takes one more. Railway has refused raising it for
one-domain-per-customer platforms. Past about 15 business domains, move them to Cloudflare for SaaS: 100 hostnames
included, then $0.10 a month each, up to 50,000; our DNS is already on Cloudflare.

**Rules.** The domain is registered in the business's name and they can transfer it out. No refunds on a
registered domain. Renewals need reminders, a retry and a grace period. Keep a prepaid float at the reseller with a
low-balance alert.

**Build order.** 1) search and buy, in Openprovider's test system first, if it has one, connected automatically; each choice is shown on a picture of their own site with that address in the browser bar (as Squarespace's sign-up does); 2) card payment and
yearly renewal, free first year with a paid custom site; 3) Cloudflare for SaaS before ~15 business domains;
4) email on their domain as a monthly add-on.

**Waiting on Tzvi.** Open a free Openprovider reseller account, add money to its balance, ask whether it has a test system; send the prices for .com, .co.il, .co, .app and .shop; set our selling
prices; choose the payment company. Open: free year for every business or only paid sites; email at launch or
later; who is the technical contact on each domain.
