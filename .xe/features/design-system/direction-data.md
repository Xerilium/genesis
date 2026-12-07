# Genesis — Data & tables

## Philosophy

Present complex information with precision, clarity, and intentional density.

- Data takes precedence over decoration.
- Use spacing, alignment, and typography to establish hierarchy.
- Use containers only for independently composable regions.
- Semantic color communicates meaning, not decoration.
- Intelligence treatments indicate intelligent activity or contribution, not data importance.

## Tables

Tables are containerless by default.

- 0px structural radius.
- Subtle horizontal row dividers.
- No vertical gridlines or outer borders unless functionally necessary.
- Consistent column alignment and spacing.
- Restrained header styling.
- Transparent resting row backgrounds.
- Support sorting, selection, filtering, and batch actions.
- Use functional icons and borderless row actions.
- Overflow actions use an icon-only ellipsis.

### Density

| Density     | Row height |
| ----------- | ---------: |
| Compact     |       32px |
| Standard    |       40px |
| Comfortable |       48px |

Density changes dimensions and spacing, not visual styling.

### Row states

| State         | Treatment                                       |
| ------------- | ----------------------------------------------- |
| Resting       | Transparent background                          |
| Hover         | Subtle neutral background tint                  |
| Active        | Deeper background tint                          |
| Selected      | Restrained accent tint with selection indicator |
| Focus-visible | Solid, additive focus ring                      |
| Disabled      | Desaturated background and subdued foreground   |

- Selection, hover, and focus remain independent.
- Avoid primary-action gradients on selected rows.
- Apply focus to the actual interactive row or cell.
- Avoid individual row containers and rounded row boundaries.

## Column types

| Type       | Presentation                                     |
| ---------- | ------------------------------------------------ |
| Text       | Geist Sans, left-aligned                         |
| Numeric    | Geist Mono, right-aligned, tabular numerals      |
| Identifier | Geist Mono, left-aligned                         |
| Date/time  | Geist Mono, consistent formatting                |
| Status     | Semantic icon followed by standard text          |
| Progress   | Compact progress bar with optional numeric value |
| Identity   | Avatar with name where useful                    |
| Actions    | Borderless commands or overflow                  |

Maintain consistent alignment within each column.

## Status

Table statuses always use the quiet Feedback treatment.

- Semantic icon on the left.
- Standard foreground text.
- Semantic color applied to the icon.
- No pills, background fills, borders, or illumination.
- No interaction states unless the status is explicitly actionable.
- Never communicate status through color alone.

## Commands

Table-level operations belong to the page or section command bar.

Examples:

- New
- Refresh
- Columns
- Export
- Delete
- More

Apply the existing Commands specification.

- Borderless tertiary actions.
- Icon + text by default.
- Icon-only where space is constrained.
- Group through spacing and proximity.
- Context-sensitive batch commands when rows are selected.
- Do not introduce a separate bordered table toolbar.

## Search and filtering

Use an Azure portal-inspired filtering pattern.

Position search and filters above the affected table.

### Search

- Standard search input.
- Leading search icon.
- Clear action when populated.
- Follow Inputs & selection styling.

### Filter bar

- Applied filters appear as editable, removable pills.
- Each pill communicates the field and applied value or condition.
- Selecting the pill opens its filter editor.
- A trailing close icon removes the filter.
- "+ Add filter" appears after the applied filters.
- "Clear all" appears as a tertiary action when filters are applied.
- No filter count or redundant "Filters" label.
- Wrap filters onto additional lines when necessary.

### Filter appearance

| Element        | Treatment                  |
| -------------- | -------------------------- |
| Applied filter | Subtle accent-tinted fill  |
| Add filter     | Neutral outlined pill      |
| Clear all      | Borderless tertiary action |

Applied filters and Add filter share the same height, radius, typography, and spacing.

Pill geometry is an intentional exception to the standard radius system for filter controls.

Do not extend pill styling to status indicators or ordinary actions.

## Sorting

- Sortable column headers use functional sort indicators.
- Active sorting communicates direction.
- Inactive sort indicators remain visually quiet.
- Preserve consistent header alignment.
- Support accessible keyboard interaction.

## Pagination

Apply the Navigation specification.

- Borderless navigation controls.
- Restrained current-page treatment.
- Geist Mono for page numbers and item counts.
- Disabled previous and next controls when unavailable.
- Position pagination below the affected data.

## KPIs and metrics

Metrics are containerless by default.

- Geist Sans for labels.
- Lightweight Geist Mono for primary values.
- Tabular numerals.
- Clear units and comparison periods.
- Compact trend indicators where useful.
- Semantic color based on whether a change is beneficial or adverse, not simply whether it increases or decreases.

Introduce containers only when metrics represent independently composable or movable regions.

Do not use intelligence illumination to highlight an important metric unless intelligence is actively contributing to it.

## Data visualization

Use Fluent UI v9 charting (`@fluentui/react-charts`) as the engineering foundation.

Supported visualization families include:

- Line charts
- Area charts
- Vertical and horizontal bar charts
- Stacked bar charts
- Donut charts
- Sparklines
- Gauge charts
- Heatmaps

### Visual treatment

- Saturated Genesis colors for data series.
- Subdued axes, gridlines, and supporting labels.
- Geist Sans for descriptive labels.
- Geist Mono for numerical values.
- Minimal chart framing.
- Clear legends and meaningful tooltips.
- Consistent series colors across related visualizations.
- Gradients where supported and appropriate.
- No decorative glow by default.
- No unnecessary three-dimensional effects.

Gradient fills are optional enhancements, not requirements.

Use Fluent UI's supported customization mechanisms before introducing custom visualization components.

Exact gradient, interpolation, and styling capabilities require component-level implementation verification.

### Chart selection

| Visualization | Purpose                           |
| ------------- | --------------------------------- |
| Line          | Trends over time                  |
| Area          | Volume and magnitude over time    |
| Bar           | Comparisons between categories    |
| Stacked bar   | Composition and category totals   |
| Donut         | Part-to-whole relationships       |
| Sparkline     | Compact trends                    |
| Gauge         | Progress against a defined target |
| Heatmap       | Patterns across two dimensions    |

Choose visualizations based on the information being communicated, not their aesthetic appeal.

## Technical information

Use Geist Mono for:

- Identifiers
- Metrics
- Timestamps
- Durations
- Measurements
- Telemetry
- Code
- Terminal output

Preserve meaningful whitespace, alignment, and precision.

## Intelligence

Intelligence layers onto data experiences without replacing their underlying structure.

Use contextual intelligence for relevant recommendations, generated insights, and proposed changes.

Reserve hero intelligence for primary intelligent workflows.

- No intelligence treatment on ordinary metrics or table rows.
- No gradient borders simply to emphasize important data.
- Use Flux only during active intelligent operations.
- Preserve semantic status, selection, and focus treatments.

## Loading, empty states, and errors

Apply the Feedback specification.

- Skeletons preserve table and chart geometry.
- Empty states distinguish missing content from unmatched filters.
- Preserve existing data during refresh where possible.
- Errors communicate scope, impact, and recovery options.
- Avoid replacing an entire data region when only part of it fails.

## Accessibility

- WCAG 2.2 AA across both themes and all applicable states.
- Standard text: Minimum 4.5:1 contrast.
- Essential non-text indicators: Minimum 3:1 contrast.
- Never communicate data or status through color alone.
- Provide accessible table headers and sorting information.
- Preserve predictable keyboard navigation.
- Provide accessible chart descriptions and underlying data where appropriate.
- Validate gradients, selection treatments, and semantic colors.
- Respect reduced-motion preferences.

## Composition

- Containerless by default.
- Use the established 4px spacing grid.
- Separate independent regions through spacing and proximity.
- Keep commands, filters, and affected data logically grouped.
- Avoid excessive borders, separators, and nested containers.
- Preserve consistent alignment across tables, metrics, and charts.

## Validation status

Row heights, filter dimensions, chart customization capabilities, and exact color values remain subject to implementation validation.

The written specification takes precedence over generated mockups, including filter placement, table borders, metric containers, and intelligence illumination.
