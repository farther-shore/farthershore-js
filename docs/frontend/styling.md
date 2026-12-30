# Style your customer app

Canonical URL: https://docs.farthershore.com/frontend/styling

> Make the customer app look like your product: theme tokens, the stable class and data-slot hooks, and what is safe to change.

The managed components in `@farthershore/farthershore-js` are headless: they render markup with stable class names and `data-*` attributes and ship no CSS. Every pixel of your customer app is plain CSS in `frontend/src/styles/` (plus `frontend/src/shell/shell.css`), and all of it is yours to change.

## Keep the standard app, or make it yours

Until you commit to `frontend/`, the platform keeps it updated to the latest standard customer app, and your business serves that app. Your first commit to `frontend/` makes it yours: updates stop, and hosting serves your build (see [Frontend overview](./overview.md)).

- **Keep tracking the standard app** while the default look is enough. You get new surfaces and fixes without merging anything.
- **Make it yours** to restyle, add pages or rearrange surfaces. From then on you take SDK and template updates yourself, the same way you would update any dependency.

Your product's name, logo and icon are not repository files. Set them with `farthershore businesses update --display-name`, `--logo-file` and `--icon-file` (see [Business settings](https://docs.farthershore.com/operate/business-settings.md)); the app reads them at runtime.

## Where the styles live

| File                                             | What it holds                                                                                                                                      |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components.css`                                 | Styles for the managed components (the `.fs-*` classes). Reads its values from `tokens.css`.                                                       |
| `docs.css`                                       | Styles for the docs and legal pages (the `.fs-docs-*` classes).                                                                                    |
| `tokens.css`                                     | Every shared value: colors, type, spacing and corners. The other files need it, so always load it. Change tokens here to retheme.                  |
| `public.css`, `authed.css`, `../shell/shell.css` | Page and layout styles for the standard app's own pages (`shell.css` lives in `frontend/src/shell/`). They are not part of the component contract. |

The file split is a starting arrangement, not a requirement. What matters is load order: later-loaded rules win same-specificity ties.

## Retheme with tokens

One change to a token repaints every surface that uses it. The ones that change a look the most:

| Token                                                    | Controls                                          |
| -------------------------------------------------------- | ------------------------------------------------- |
| `--color-brand`                                          | Brand marks and the default tab icon color        |
| `--color-focus`                                          | Keyboard focus rings                              |
| `--color-bg`                                             | Page and card background                          |
| `--color-surface`                                        | The subtle fill: table headers, code and notes    |
| `--color-ink`, `--color-muted`, `--color-line`           | Primary text, secondary text and hairline borders |
| `--color-cta-bg`, `--color-cta-ink`, `--color-cta-hover` | The primary action button                         |
| `--font-sans`, `--font-mono`                             | UI and code fonts                                 |
| `--radius`, `--radius-sm`, `--radius-pill`               | Corner radii                                      |
| `--text-*`, `--space-*`                                  | Type scale and spacing ramp                       |

There is no theme system in the SDK and no dark mode by default: the app uses one palette whatever the visitor's system setting. To add a variant, redeclare the tokens under a selector you own, such as a class you toggle on `<html>`, and render your own control.

## The hooks your CSS can rely on

- **`.fs-*` class names** on the managed components (`.fs-app`, `.fs-btn`, `.fs-card`, `.fs-table`, `.fs-plans`, `.fs-docs-*` and so on) are a stable contract. Their names change only with a note in the SDK changelog; for example, 0.47.0 renamed the organization switcher's `app-orgswitch*` classes to `fs-org-switch*`.
- **`data-slot` and state attributes** on every part: `data-slot="<feature>-<part>"` plus its state as `data-*` attributes. Style state with attribute selectors instead of tracking it yourself (see [Defaults, parts and flow hooks](./parts-and-flows.md)).
- **`className`** on every component and part, to hang your own class names on them.
- **`--fs-bar-pct`**, set inline on usage bars to the live percentage, and **`--fs-color-brand`**, which the SDK reads to color the default tab icon.

Shared recipes worth keeping consistent: buttons come in three tiers (primary `.fs-btn--primary`, secondary `.fs-btn--outline`, text `.fs-linkbtn`), and loading states are shapes (`.fs-skeleton` and its variants), never text.

## What is safe to change

- Restyle anything: tokens, `.fs-*` rules, page styles, fonts, layout.
- Rearrange a surface with its parts, or build your own markup on its flow hook; the flow keeps permissions, plan access and confirmations the same.
- Do not change behavior through CSS. Hiding a control with `display: none` removes it from customers, and your business may require it, such as a way to cancel, the key list or the usage view (see [What your customer app must include](./parts-and-flows.md#what-your-customer-app-must-include)).
- Every control needs real styles, not the browser's default button look: set its background, border and font. Check it at phone and desktop widths.

## Check it

Run the app locally with `farthershore frontend dev`, then verify the result in a preview with a test persona before releasing (see [Preview environments](https://docs.farthershore.com/cookbook/preview-environment.md)).
