# PeakShift Devpost Submission

## Elevator pitch

PeakShift is an offline carbon-aware household load planner that turns flexible appliance timing into an exact, inspectable optimization problem. It shows how much modeled emissions intensity can be avoided by shifting the same energy demand into lower-carbon hours, while naming the limits of that model before showing the savings.

## Links

- Live demo: [https://aariv.xyz/peakshift/](https://aariv.xyz/peakshift/)
- Repository: [https://github.com/draarivpatel-ui/peakshift](https://github.com/draarivpatel-ui/peakshift)

## 60-second judge demo script

**0 to 10 seconds:** Open the live demo. Point out the **Offline static app** pill, the three synthetic profile choices **Solar-heavy**, **Wind-heavy**, and **Coal-heavy**, and the 24-bar intensity chart. The default sample queue has six editable appliances, including **EV top-up charge**, **Dishwasher**, **Heat-pump water heater**, and **Pool filtration pump**.

**10 to 20 seconds:** Press **Plan lowest-carbon schedule**. Show the **Optimized schedule** section, the exact branch-and-bound search metadata, and the **Circuit reservations by hour** timeline. Explain that one-shot runs stay contiguous, repeatable runs may split, and each circuit cannot be double-booked.

**20 to 30 seconds:** Scroll to **Modeled or measured?** The summary is intentionally locked. Check **I understand that the result is modeled, not measured**, then press **Show modeled summary**. This gate is part of the project: the carbon result is modeled, not measured.

**30 to 40 seconds:** Read the deterministic solar-heavy sample result: **1.85 kgCO2e** for the optimized plan versus **11.55 kgCO2e** for the naive evening plan, with modeled saving and reduction cards. Show the per-appliance table comparing naive windows, optimized windows, energy, and marginal savings.

**40 to 50 seconds:** With the solar-heavy summary still visible, point out **Download JSON report** and **Print summary**. Open **Custom JSON input** and identify **Apply JSON** and **Export current JSON** as the reproducible scenario path.

**50 to 60 seconds:** Switch to **Wind-heavy** and note that prior results are invalidated rather than reused. Scroll to **What this does not model** and **Model contract**. Close on the key distinction: exact optimization inside a clearly bounded hourly model, not a promise of measured real-world emissions reduction.

## Inspiration

Electricity demand and grid carbon intensity do not peak at the same time in every grid. Many household loads are flexible in timing even when their total energy use is not. PeakShift was inspired by a simple question: if a household still runs the same appliances for the same minutes, how much modeled carbon intensity can be avoided only by choosing better hours?

## What it does

- Ships three labeled synthetic grid-day profiles: solar-heavy, wind-heavy, and coal-heavy.
- Edits a household appliance queue with power, run minutes, finish-by hour, deadline flexibility, one-shot or repeatable behavior, and circuit id.
- Accepts and exports custom planning JSON with either a named profile or exactly 24 hourly intensity values.
- Uses exact deterministic branch-and-bound search over legal hour placements, with bit-mask circuit conflict checks and deterministic tie-breaking.
- Keeps one-shot runs contiguous, lets repeatable runs split across non-contiguous hours, enforces hard effective deadlines, and rejects impossible or oversized searches honestly.
- Compares the optimized plan with a naive 18:00-first behavioral baseline and reports kgCO2e totals, modeled savings, percent reduction, per-appliance marginal savings, a JSON report, and a printable summary.
- Requires an explicit modeled-not-measured acknowledgment before revealing the summary and visibly lists boundary exclusions.

## How we built it

PeakShift is dependency-free HTML, CSS, and vanilla JavaScript. The browser interface and Node test suite share the same ES module solver in `src/peakshift.js`. Synthetic profiles live in `src/profiles.js`, and the labeled six-appliance sample lives in `src/sample-data.js`.

The model separates occupancy from energy. A run reserves whole hours on its circuit because the input is hourly, but emissions are prorated by the real minutes inside those hours. The solver enumerates legal placements for every appliance, sorts candidates deterministically, and branches with per-circuit occupancy masks. It returns the minimum-cost feasible assignment under the stated model or an explicit error for infeasible and oversized instances.

The front end renders editable rows, an SVG intensity chart, a schedule timeline, acknowledgment-gated summary metrics, savings rows, and model-limit panels. The local server and browser-check scripts are development tools only; the app itself is a static page.

## Challenges

The first challenge was avoiding false precision. Minute-level placement would imply data the hourly input does not contain, while whole-hour energy accounting would overcharge partial final hours. PeakShift therefore uses whole-hour circuit reservations and minute-prorated emissions.

The second challenge was constraint interaction. The cheapest hour is not enough when appliance cycles must be contiguous, repeatable loads may split, deadlines are hard, and two appliances share a circuit. Exact search makes those interactions explicit, and brute-force oracle tests check the solver on small instances.

The third challenge was climate-impact honesty. Carbon timing can be oversold as measured impact. The interface instead treats the number as a modeled comparison, gates the summary behind an acknowledgment, and lists exclusions such as embodied carbon, rebound effects, tariffs, efficiency losses, measured marginal emissions, panel capacity, batteries, solar self-consumption, and demand-response rules.

## Accomplishments

- Built a static offline planner with zero runtime dependencies and no account, analytics, external service call, or build step.
- Implemented an exact deterministic solver rather than a black-box heuristic, including contiguous and split placement modes, deadlines, circuit conflicts, and explicit search-space refusal.
- Verified solver behavior with deterministic Node tests, including equivalence with brute-force enumeration on small instances.
- Added a separate browser harness that checks offline resource loading, rendering, acknowledgment gating, deterministic sample totals, profile invalidation, and unique generated appliance ids.
- Produced real screenshots, a local demo video, transparent model documentation, and visible limitations rather than overstating climate impact.

## What we learned

Load shifting is a constraint problem, not just a chart-reading exercise. The lowest-carbon hour may be infeasible after cycle contiguity, split behavior, deadlines, and shared circuits are considered. We also learned that boundary honesty is a product feature: users understand the result better when the interface makes them confront what is modeled and what is excluded.

## What's next

Useful next steps are sub-hourly intensity inputs, measured marginal-emissions data where available, tariff comparison as a separate objective, appliance-specific ramp and minimum-cycle constraints, service-panel limits, battery and rooftop-solar interactions, uncertainty ranges, and multi-objective optimization across carbon, cost, and comfort.

## Verification

Exact repository test command:

```sh
npm test
```

Additional browser verification command:

```sh
npm run check:browser
```

Node 22 or newer is required for the test suite. The static app can be served with `npm run serve` or any static file server.

## Assistance disclosure

Machine-assisted pair-programming tools contributed to implementation review, debugging, test-design ideas, documentation, and video-production scripting. Solver behavior, numerical outputs, tests, and final claims were checked through deterministic automated tests, brute-force oracle comparisons on small instances, and local browser verification. Local voice synthesis was used for demo narration.

## Safety and scope note

PeakShift is an educational model using synthetic data. It does not control appliances and does not provide energy, safety, financial, or emissions-compliance advice.
