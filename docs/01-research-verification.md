# Kentwell Hall: research report vs live website

Cross-check of "Kentwell Hall Business and UI/UX Research" (PDF, prepared 17 Dec 2026) against https://www.kentwell.co.uk/ as live on 17 Dec 2026.

Pages checked: home, What's On, House Gardens Farm (/generaladmisson), Memberships, Group Bookings, Schools, Home Education, Food & Drink, Getting to Kentwell, Accessibility, FAQs, Dickensian Christmas and its weekend booking page (/dickensian-1).

Not checked: full checkout to payment, mobile rendering, page speed, analytics, Corporate, Filming, History, Blog, Vacancies, Volunteer.

## Summary

The report's broad reading of the business is right. Its UX hypotheses are mostly confirmed, and some are stronger than the report claims (stale events, broken links). The main gaps are things the report treats as unknown or missing that the live site already answers: the ticketing platform (Beyonk), the CMS (Squarespace), membership tiers and prices, and a groups enquiry form. It also misses two revenue lines: venue hire and home education.

## 1. Confirmed

| Report claim | Live site evidence |
|---|---|
| Heritage estate in Long Melford, Suffolk | Footer: Long Melford, CO10 9BA |
| House, gardens, farm, living history, seasonal events | All present. "Re-creation Events" is the headline differentiator |
| Schools and group visits | /schools, /home-ed, /group-bookings |
| Food and on-site spend | Tearoom / tea garden, shop, mulled wine "Tavern" at events |
| Scaresville exists (used as AI prompt example) | Listed on homepage events carousel |
| Practical info is spread across pages | Split across Getting to Kentwell, Accessibility, FAQs, Food & Drink, Weather, plus FAQ blocks repeated on event pages |
| No prominent Book Tickets action | Header has only a cart icon ("0"). No Book Tickets button in header or nav |
| Events calendar needs date and status clarity | Strongly confirmed, see section 3 |

## 2. Corrections and gaps in the report

**Ticketing provider is known: Beyonk.** Event pages embed Beyonk (shop.beyonk.com) and gift vouchers go to checkout.beyonk.com. Facts visible in the flow:
- Timed entry slots (e.g. 10:30, 11:30, 12:30 arrival for Dickensian)
- Group discount: 5% for 16+, 10% for 31+
- Booking protection: reschedule up to 1 day before
- £2 surcharge for buying at the gate; booking fees added online
- No refunds; tickets not transferable
- Beyonk reviews are embedded on event pages (recent ratings 9 to 10 out of 10)

Implication: the redesign is a front-end over Beyonk, not a new ticketing system. Proposal should scope "integrate and deep-link Beyonk widgets", and the report's open question on the booking provider can be closed.

**CMS is Squarespace.** All assets are on images.squarespace-cdn.com. This matters for scope: either a redesign within Squarespace (cheaper, limited) or a rebuild on another platform (more freedom, more cost, migration). The report does not mention this decision.

**Membership already exists with priced tiers.** The report treats membership as a hypothesis. Live:

| Tier | Access | Price |
|---|---|---|
| Silver Single | Gardens & Farm | £35.00 |
| Silver Joint | Gardens & Farm | £62.50 |
| Gold Single | House, Gardens & Farm | £45.00 |
| Gold Child | House, Gardens & Farm | £20.00 |
| Gold Joint | House, Gardens & Farm | £80.00 |

Plus booking fees. Gold gets 10% off special events (excluding Scaresville). Kentwell also sells Historic Houses memberships. The comparison problem is real (benefits are bullet lists above separate price cards, not a side-by-side table), but the pitch should be "make it clearer", not "add membership".

**Groups enquiry form already exists.** /group-bookings has a form plus events@ email. Offers: welcome talk by the owners for 15+, owner-led private guided tour for 25+, car rallies. The pitch is "improve the existing path", not "build one".

**Schools are booked as events, not only by enquiry.** Schools' Tudor Days have "Book now" buttons (Midsummer 29 Jun to 2 Jul 2027; Michaelmas 27 to 28 Sep 2027). The report's teacher journey ends in an enquiry form; the real journey is pick a date, then book. Both paths should exist.

**Missing revenue streams in the report:**
- Venue hire: Corporate hospitality, events, functions; Filming & Photography (has its own top-level nav section)
- Home education days (separate audience from schools)
- Gift vouchers (Beyonk)
- Car rallies and private owner tours
- Historic Houses membership referrals

**Navigation differs from the report's suggestion.** Live top nav: What's On, About Kentwell, Visitor Information, Venue Hire, Education, Contact. The report's proposed IA (Visit, What's On, Explore, Schools, Groups, Membership) drops Venue Hire. Keep a Venue Hire / Corporate entry in the new IA.

**Ownership and positioning.** Privately owned by the Phillips family since 1970/71, not National Trust or English Heritage; a Historic Houses member. Owners are personally part of the group offer. This "lived-in family home, owner-led" angle is a stronger differentiator than the report's general "heritage estate" framing, and it suggests better comparison sites (privately owned Historic Houses properties) than Hampton Court Palace.

**Proof points the report misses:** Historic Houses Garden of the Year, Judges' Choice 2026 (on homepage); "celebrating 50+ years open" banner; living history "200 or more interpreters" on school days.

## 3. Live issues found (useful evidence for the pitch)

1. **Stale content.** What's On shows Dickensian Christmas (5 to 6 and 12 to 13 Dec 2026) which has already passed, and says "Kentwell is currently closed to the public". Home Education lists May and June 2026 dates. The House Gardens Farm booking widget says "No dates are currently scheduled".
2. **Broken "View More" links.** On the homepage carousel, Snowdrops, Lambs & Spring Bulbs, Tudor May Day, Magic Weekend and Scaresville all link back to the homepage.
3. **Undated events.** The 14-item homepage carousel shows no dates or status for any event.
4. **"Calendar" heading with no calendar.** What's On has a Calendar heading but only two text items below it.
5. **Newsletter signup may be broken.** Both the footer signup and the Schools mailing list block render "This newsletter signup form needs a storage option". Needs a manual check in a browser, but if confirmed, email capture is currently not working.
6. **No opening times or general admission prices** found on any page checked.
7. **Inconsistent facts:** gardens "over 30 acres" vs "over 25 acres of gardens and parkland"; tearoom called Paddocks Tea Garden, Stableyard Tearoom and Stableyard Cafe on different pages.
8. **Housekeeping:** footer reads ©2025; URLs with typos (/generaladmisson, /membershitickets); YouTube link is a search results page, not a channel.

## 4. Business questions still open

- Visitor numbers, revenue split, conversion data (need analytics access)
- 2027 programme dates and general admission pricing
- Whether they want to stay on Squarespace
- Beyonk plan and what it allows (embeds, API, reporting, email)
- What email platform, if any, sits behind the newsletter

## 5. Content facts for the prototype and AI assistant knowledge base

- Address: Kentwell Hall, Long Melford, Suffolk CO10 9BA. Entrance on High Street. what3words ///september.remembers.raven
- Train: Sudbury station, about 4 miles. Bus: 41, 42, 43, 43A, 43B, X43, 45 (Sudbury to Bury St Edmunds). Free parking top of the Avenue; accessible parking closer to entrance
- No dogs (guide dogs allowed), no picnics in grounds (picnic area outside gates), no bikes or scooters, no smoking or vaping, no drones without approval
- Tearoom needs at least a Gardens Only ticket; open until 15 min before close
- Disabled and carer tickets with listed evidence types; 3 manual wheelchairs, first come first served
- House: ground floor only is wheelchair suitable; no motorised chairs or scooters inside; pushchairs left in courtyard
- Card and cash accepted in shop and tearoom
- Event list (2026 programme): House Gardens & Farm general days, Snowdrops (Feb), Lambs & Spring Bulbs, Easter, Tudor May Day, Magic Weekend, WW1 Bringing the Boys Home, Hands-On History Days, Tudor Midsummer (1553), History Festival Through the Ages, Through the Ages II, Tudor Michaelmas, ScaresVille, Dickensian Christmas
- Social: Instagram @kentwellhall, Facebook /KentwellHall, TikTok @kentwell_hall

## Verdict

Use the report as the strategic frame, but update it before it goes in front of the client: close the ticketing and CMS questions, reframe membership, groups and schools as "improve what exists", add venue hire and home education, and replace generic UX hypotheses with the concrete live issues in section 3. Those issues are the most persuasive part of the pitch because the client can see them today.
