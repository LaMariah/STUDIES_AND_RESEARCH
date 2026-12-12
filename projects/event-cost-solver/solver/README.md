# Compatibility entry for Event Decision Lab

The former working-tool page now opens [Event Decision Lab with the convention preset](../../event-decision-lab/?preset=guide#lab). There is one interactive planning interface.

`solver.js` re-exports `../../event-decision-lab/engine.js` in Node. It contains no duplicate validation or calculation logic. The CLI remains compatible:

```sh
node projects/event-cost-solver/solver/cli.js projects/event-decision-lab/convention-example.json
node projects/event-cost-solver/solver/test.js
```

The twelve original checks are retained as compatibility regressions. `example-input.json` is the historical fixture. New examples should use the main Lab dataset. Browser consumers must load the shared `engine.js` before this compatibility entry.

The shared engine rejects malformed collections and negative quantities. Required setup, dietary, route-time and accessibility data that are missing produce a needs-confirmation result. Scenario reports from the CLI are pre-booking replanning comparisons. Fixed-booking recovery is displayed separately in the main Lab.
