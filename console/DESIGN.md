# OB Console design direction

## Product intent

OB Console is an operations workspace for Myanmar lottery shops. Staff need to make quick, careful decisions about draws, bets, wallet requests, support, limits, and ledger activity. The interface should feel calm and accountable when money is involved.

## Visual language

- Use a quiet charcoal and evergreen foundation with clear, neutral surfaces.
- Reserve saturated green for the active navigation item, positive status, and the main action on a screen.
- Use amber for pending work and red for errors or destructive actions. Do not rely on color alone to explain status.
- Keep financial values tabular and easy to scan. Use compact data layouts where the work needs them, with readable 14px operator text and comfortable controls.
- Use one Lucide outline icon language. Avoid decorative gradients, grid backdrops, and glowing effects that compete with operational data.
- Use modest 8–12px corner radii, quiet borders, and short transitions. Keep motion useful and respect reduced-motion preferences.

## Layout and interaction

- Keep primary navigation grouped by work: overview, operations, configuration, and financial controls.
- Keep the selected section obvious in the sidebar and provide visible keyboard focus.
- Make headers and operator controls easy to reach on narrow screens; avoid page-level horizontal overflow.
- Keep the data hierarchy stable across dashboard cards, tables, dialogs, and empty/error states.
- Preserve all existing routes, permissions, API behavior, filters, and workflows while changing presentation.

## Quality checks

- Review desktop, tablet, and a 375px viewport.
- Check that focus, disabled, pending, success, and error states are distinguishable.
- Confirm all changed pages build and that operational behavior still uses live data.
