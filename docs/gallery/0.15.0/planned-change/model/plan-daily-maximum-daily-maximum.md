# Daily maximum fee (plan-daily-maximum)
Status: accepted 2026-12-24
## Context
Drivers find long stays too expensive. The owner wants a maximum of 18 EUR a day and "sensible" charging for longer stays. The meter takes only a duration in minutes today (`fee_cents(minutes)`).
## Decisions
### D1: A day is 24 hours counted from arrival
The maximum of 18.00 EUR applies to each consecutive period of 24 hours of the stay; a stay of several days is the sum of its periods, the last one charged by started hours (M-4, M-5). This needs no new input and no clock. *Rejected:* a calendar day (midnight to midnight): the meter would need the arrival time and a time zone, a stay across midnight would pay two maxima within minutes, and the function signature would change.
## Consequences
`fee_cents` keeps its signature. A stay of 24 hours and 1 minute costs 20.50 EUR. The free time (M-2) applies only to a whole stay of up to 15 minutes, not to a remainder after a full day.
