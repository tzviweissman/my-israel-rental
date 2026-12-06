# Selling domains plan (11 Nov 2026)

The live, editable version is the doc "Selling domains plan": https://claude.ai/artifact/H4M64jmQiW1gckThSQK7un
This copy is for code sessions; if they disagree, the doc wins.

**Goal.** Businesses buy their own web address inside our dashboard, already connected to their page, through one
reseller (OpenSRS) for both .com and .co.il. Free for the first year with a paid custom site, renewed every year.

**Today.** `backend/routes/marketplace/custom_domains.py` connects an address a business already owns: Railway adds
it and issues the certificate, the owner copies a CNAME and a TXT record, `frontend/server.js` serves the business
page on that host. Missing: selling the address, and setting it up with nothing for the owner to copy.

**Reseller: OpenSRS (Tucows).** One account and API for .com and .co.il, no signup or monthly fee, starting tier has
no requirements. Wholesale prices are shown only inside a reseller account. .co.il: the registrant confirms an email
within 72 hours or the order fails; a business gives its company number; contact data must stay accurate.
Alternatives: Namecheap ($50 deposit, API needs $50 balance or 20 domains plus whitelisted fixed IPs), Name.com
(no signup fee, smaller reseller community), Dynadot (reseller terms not confirmed).

**Hosting limit.** Railway Pro: 20 custom domains per service; the frontend uses 2 (myisraelrental.com, www) as of
11 Nov 2026, and the planned *.myisraelrental.com wildcard takes one more. Railway has refused raising it for
one-domain-per-customer platforms. Past about 15 business domains, move them to Cloudflare for SaaS: 100 hostnames
included, then $0.10 a month each, up to 50,000; our DNS is already on Cloudflare.

**Rules.** The domain is registered in the business's name and they can transfer it out. No refunds on a
registered domain. Renewals need reminders, a retry and a grace period. Keep a prepaid float at the reseller with a
low-balance alert.

**Build order.** 1) search and buy, in the OpenSRS test system first, connected automatically; each choice is shown on a picture of their own site with that address in the browser bar (as Squarespace's sign-up does); 2) card payment and
yearly renewal, free first year with a paid custom site; 3) Cloudflare for SaaS before ~15 business domains;
4) email on their domain as a monthly add-on.

**Waiting on Tzvi.** Open the OpenSRS reseller and sandbox accounts; send the wholesale prices; set our selling
prices; choose the payment company. Open: free year for every business or only paid sites; email at launch or
later; who is the technical contact on each domain.
