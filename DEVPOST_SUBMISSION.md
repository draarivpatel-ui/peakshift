# PeakShift Devpost Submission

## Elevator pitch

PeakShift is an offline carbon-aware household load planner that turns flexible appliance timing into an exact, inspectable optimization problem. It shows how much modeled emissions intensity can be avoided by shifting the same energy demand into lower-carbon hours, while naming the limits of that model before showing the savings.

## Links

- Live demo: [https://aariv.xyz/peakshift/](https://aariv.xyz/peakshift/)
- Repository: [https://github.com/draarivpatel-ui/peakshift](https://github.com/draarivpatel-ui/peakshift)

## 30-second judge demo script

**0 to 5 seconds:** Open the live demo. Read the one-sentence problem statement above the fold, point out the **Offline static app** pill, and identify the editable six-appliance household sample.

**5 to 10 seconds:** Press the 1-click **Run 30s Judge Demo** button. Explain that it loads the shipped solar-heavy showcase and drives the same exact branch-and-bound solver as the editable planner, with no network call and no hardcoded verdict.

**10 to 17 seconds:** Read the live proof card. It reports real computed optimized kgCO2e, naive-evening kgCO2e, modeled saving, reduction, exact search evidence, and a concrete appliance window move.

**17 to 24 seconds:** Show the **Optimized schedule** section and the **Circuit reservations by hour** timeline. Explain that one-shot runs stay contiguous, repeatable runs may split, deadlines are hard, and each circuit cannot be double-booked.

**24 to 30 seconds:** Scroll to **Modeled or measured?** The detailed summary remains intentionally locked until the judge checks **I understand that the result is modeled, not measured** and presses **Show modeled summary**. Close on the distinction: exact optimization inside a clearly bounded hourly model, not a promise of measured real-world emissions reduction.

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
