# Selling domains plan (11 Nov 2026)

The live, editable version is the doc "Selling domains plan": https://claude.ai/artifact/H4M64jmQiW1gckThSQK7un
This copy is for code sessions; if they disagree, the doc wins.

**Goal.** Businesses buy their own web address inside our dashboard, already connected to their page, through one
reseller (Openprovider) for .com, .co.il and hundreds of other endings. Sold at our cost plus a markup, renewed every year.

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
low-balance alert. Built 10 Dec 2026: the hourly domains loop reads the balance (GET /resellers; /resellers/{id} answers 501) and emails the admins under DOMAIN_BALANCE_ALERT_USD (30).
**Honest price** (applies to every ending we list, sale or offer): the yearly price shows beside the first-year price
on every result, and an ending whose yearly price is more than double its first year (like .shop, $0.98 then $30.20)
never gets a sale badge, a top spot or a place in any free offer.

**Build order.** 1) search and buy, in Openprovider's test system first, if it has one, connected automatically; each choice is shown on a picture of their own site with that address in the browser bar (as Squarespace's sign-up does); 2) card payment and
yearly renewal, every address sold at our cost plus one markup (no free year; Tzvi, 10 Dec 2026), set by
`DOMAIN_MARGIN_USD`, rounded up to .99; 3) Cloudflare for SaaS before ~15 business domains;
4) email on their domain as a monthly add-on, through Openprovider's own white-label business email (from $0.70 a
mailbox a month on its site, made from the control panel or the API; its API calls and our exact price not read yet).

**Account (10 Dec 2026).** Open: RID 331946, membership Basic S to 2027-12-08, balance $0, 2FA off (mandatory from 11 Jan).
Our cost, first year / renewal, read from its control panel: .com $8.71 / $11.17; .co.il $56.00 / $56.00; .co $15.00 / $30.00;
.app $9.00 / $14.20; .shop $0.98 / $30.20 (first-year prices marked "Hot Price" are promotions and can end).

**Built (10 Dec 2026).** Buy asks whose name the address is registered in (English letters), then PayPal
takes the first year. After payment, with `DOMAIN_AUTO_REGISTER=1` on the backend, the server connects
www.<address> on Railway, registers the address for one year in the owner's name (our handle
`OPENPROVIDER_HANDLE` as admin, tech and billing contact; Openprovider name servers; auto-renew off) and puts
Railway's records in its zone. Switched off, or if any step fails, the admins are emailed to finish by hand.
Renewals (10 Dec 2026): auto-renew stays off and the owner pays each year. Emails go out 30, 7 and 1 days
before the expiry day, on it, and 7 and 25 days after; a Renew button opens 60 days before and closes 30 after
(later costs a restore fee: the owner writes to us). Paying renews it at Openprovider; if that fails, admins are
emailed. Not built yet: the bare address without www.

**Waiting on Tzvi.** Turn on 2FA, add money to the balance, ask whether it has a test system; choose the
markup in dollars; choose the payment company. Open: email at launch or later; who is the technical contact on each domain.
