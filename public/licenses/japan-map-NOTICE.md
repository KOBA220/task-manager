# Japan prefecture map data

## Application files

- `japanPrefecturePaths.js`: 47 prefectures, indexed by two-digit JIS code (`01`–`47`); 40,232 bytes. No package or runtime network dependency.
- `nihonmap.LICENSE.txt`: upstream MIT license; retain this notice when distributing the adapted data/source.
- `NOTICE.md`: provenance and modifications.

The application should use its existing prefecture master to obtain Japanese labels and regions. Each prefecture's `d` contains every included island belonging to it, so one interactive SVG path and one accessible button state suffice per prefecture.

```js
import {
  JAPAN_MAP_VIEWBOX,
  JAPAN_MAP_INSETS,
  JAPAN_PREFECTURE_PATHS,
} from './japanPrefecturePaths';
```

- `JAPAN_MAP_VIEWBOX`: `220 -20 800 910`.
- `JAPAN_PREFECTURE_PATHS`: `[{ id: '01', d: 'M…Z', labelX: 846, labelY: 111 }, …]`. Label anchors fall inside the principal land polygon; names/counts are supplied by the app.
- `JAPAN_MAP_INSETS`: `[{ id, x, y, width, height, label }, …]`. Draw optional dashed rectangular boundaries and title labels from these positions. No SVG transform is required: all inset translations are baked into path data.

## Sources

Adapted from **miruky/nihonmap**:

- Repository: https://github.com/miruky/nihonmap
- Pinned revision: `bd83ce0ad86fe63fac4206b9852d3b28409423b6`
- Input: `src/lib/data/prefectures.ts`
- License: MIT, Copyright (c) 2026 miruky. Full license retained in `nihonmap.LICENSE.txt`.
- License URL: https://github.com/miruky/nihonmap/blob/bd83ce0ad86fe63fac4206b9852d3b28409423b6/LICENSE

The underlying geometry is **Natural Earth 1:10m Admin 1** in the public domain. Natural Earth allows modification and commercial redistribution without requiring permission or attribution.

- Source: https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/
- Terms: https://www.naturalearthdata.com/about/terms-of-use/

## Modifications

1. Converted the upstream integer polygon coordinates to static SVG paths. Prefecture names and regions are intentionally omitted here to avoid duplicating the application's prefecture master.
2. Corrected the upstream classification of six Amami island polygons from Okinawa (`47`) to Kagoshima (`46`). These are the original Okinawa ring indices 7–12: Okinoerabu, Tokunoshima, Kakeroma, Kikai, Amami Oshima, and Yoron. Kagoshima Prefecture identifies the Amami islands as part of its Oshima jurisdiction:
   - https://www.pref.kagoshima.jp/aq01/chiiki/oshima/index.html
   - https://www.pref.kagoshima.jp/aq01/chiiki/oshima/chiiki/zeniki/gaikyou/documents/127876_20260423151335-1.pdf
3. Translated the southern Nansei islands into an upper-left inset, keeping their relative locations and scale. This includes the corrected Amami islands (Kagoshima) and Okinawa.
4. Translated the remote Ogasawara/Volcano islands (Tokyo) into a separate labeled inset, also at the same scale. Tokyo's main area and Izu islands remain in their original positions.
5. Calculated label positions within each prefecture's largest polygon.

This is simplified geography for task navigation, not a map for surveying or legal boundary determination. The upstream simplification omits small offshore islands; do not describe it as an exhaustive coastline dataset.

## Interaction recommendations

- Associate each path with the Japanese prefecture name and task count via `aria-label` and a `<title>`.
- For interactive paths, provide `role="button"`, `tabIndex={0}`, `aria-pressed`, Enter/Space activation, and a visible focus outline.
- Show task counts in a parallel prefecture list so color and small paths are not the sole means of navigation.
- Use fill and stroke to distinguish assignment, selection, and keyboard focus; keep the legend visible.

## Verification

The generator checks 47 unique sequential JIS codes, nonempty closed path geometry, and the expected island-ring counts after the Amami correction. The preview `map-review.svg` / `map-review.png` shows the actual generated geometry and label placement. `build-map-data.py` is the reproducible conversion script using the pinned `prefectures-raw.json` input; these build/review files are not required at runtime.
