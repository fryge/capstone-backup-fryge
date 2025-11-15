## Goal

Make the "Segment Energy Consumption Heatgrid" title and subtitle visually match "Route Distance Distribution" (and other charts) by using the same CardHeader/CardTitle/CardDescription components and spacing.

## Changes

1. Update SegmentEnergyHeatgrid component

* Add optional prop `showHeader?: boolean` (default: true)

* Wrap current `<h3>`/`<p>` header block in a conditional; render it only when `showHeader` is true

1. Update RouteAnalysisPanel heatgrid card

* Add `<CardHeader>` with:

  * `<CardTitle>Segment Energy Consumption Heatgrid</CardTitle>`

  * `<CardDescription>How road type and steepness interact to affect energy consumption across {analyticsData.segment_characteristics.length.toLocaleString()} segments</CardDescription>`

* Change `<CardContent className="pt-6">` to plain `<CardContent>` to match spacing of "Route Distance Distribution"

* Pass `showHeader={false}` to `<SegmentEnergyHeatgrid>` to avoid duplicate headers

## Verification

* Open Route Analysis page and visually compare the heatgrid card header and subtitle with "Route Distance Distribution"

* Confirm spacing and typography now match (same font sizes/weights/margins)

* Ensure existing click-to-highlight and legend behavior remains intact

