# Kazakhstan fleet verification — 2 December 2026

## Current API integration — 17 December 2026

The frontend now loads its fleet from the FastAPI service. Its demo seed contains 12 vehicles and assigns the same Unsplash image URL to every record. The frontend DTO mapper replaces that exact seed URL with a matching local licensed reference for each seeded model, including Nissan X-Trail. Custom image URLs pass through unchanged. This fix affects frontend display only and does not update backend records.

The 24-vehicle local demo catalog below documents the earlier frontend version. It is not the source of the current API catalog, which contains the 12 backend-seeded vehicles.

## Delivered catalog

The frontend now starts with 24 distinct vehicles: 6 Economy, 6 Comfort, 8 SUV and 4 Premium. Every model has explicit configuration data, an individual English description and a local licensed photograph of the matching model, generation and body style. The Chevrolet Onix uses the regional 1.2-litre turbo configuration. Source photography illustrates the generation; paint, market specification and trim can differ from the selected demo configuration.

Original IDs 1–12 and their daily rates are retained. Seven-seat choices include the Land Cruiser 300, Santa Fe and Sorento. A saved v1 fleet is refreshed without changing booking metadata, local prices, discounts or availability; renamed/custom vehicles and previous deletions are preserved. Subsequent v2 edits are not reset on reload.

The catalog, detail pages, recommendations, booking summaries and admin fleet share the same model photographs. Home categories use the corresponding fleet records. The shared interior is no longer appended, and single-image detail pages do not show redundant thumbnails. Photo selection in the vehicle editor is restricted to licensed references matching the selected brand, model and demo year.

See [vehicle / generation / source mapping](ASSETS.md) and [public photo credits](../public/photo-credits.html) for authors, licences and image transformations. The public attribution page is linked from the application footer. Frontend behavior remains a local demo with fictional KZT rates. Backend files and behavior were not changed.

## Executed checks

Commands ran under Node.js 26.14.0 with the repository's npm scripts. Browser tests ran in installed Google Chrome.

| Check               | Result                                    |
| ------------------- | ----------------------------------------- |
| `npm run lint`      | Passed                                    |
| `npm run typecheck` | Passed                                    |
| `npm run test`      | 31 passed across 3 files                  |
| `npm run build`     | Passed                                    |
| `npm run test:e2e`  | 6 passed; final complete run 57.7 seconds |
| `git diff --check`  | Passed                                    |

The tests cover existing ID/rate stability, category coverage, distinct local image files and attribution, matching photo selection, seven-seat recommendations within a total budget, storage upgrades and preserved booking references. Browser scenarios cover booking/cancellation, overlap prevention, recommendations, catalog filters and reloads, mobile navigation, administration, reference images and the public credits page. An attempted model change cannot save the previous model's photo.

The responsive E2E scenario checks nine routes at 375, 390, 768, 1024, 1440 and 1920 px. Separate real Chrome screenshots were captured and visually inspected for the home page, catalog, vehicle details, booking and administration at all six widths. In those 30 captures, document width matched viewport width and every rendered image decoded successfully. The category section and vehicle editor were additionally inspected at 375 and 1440 px.

## Screenshot evidence

The contact sheets below contain resized real browser captures, not rendered mockups. They retain the underlying photographs' original licences; image attribution is linked above.

- [Desktop and mobile catalog / detail comparison](review/fleet/desktop-mobile.jpg)
- [Catalog at all six widths](review/fleet/catalog-widths.jpg)
- [Vehicle details at all six widths](review/fleet/details-widths.jpg)
- [Home page at all six widths](review/fleet/home-widths.jpg)
- [Booking at all six widths](review/fleet/booking-widths.jpg)
- [Administration at all six widths](review/fleet/admin-widths.jpg)
- [Category images on desktop](review/fleet/categories-1440.jpg) and [mobile](review/fleet/categories-375.jpg)
- [Vehicle editor on mobile](review/fleet/editor-375.jpg)
