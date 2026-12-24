# Photos needed

`photos-needed.csv` lists every part that needs a photo, by manufacturer and part number, with the file name the photo should have.

- **File name:** the part's ID (`part_id`, the database slug) plus the image extension, for example `drake-c7dz-3082-ri.jpg`. Keep the extension of the image you upload.
- **Where photos go:** upload them to the Vercel Blob store linked to the site. Only the photo's URL is stored in Neon, in the `photo` column.
- **Only correct photos:** add a photo only after checking that it shows that exact part. Many current part photos show a different product.
- **When a photo is added:** fill in `photo_url` with its Blob URL and change `status` to `found`.
- **Adding parts:** add a row for each new part, with its slug as `part_id` and `file_name`. Every `file_name` must be unique.
- **Status values:**
  - `needed`: the part is in the database and has no correct photo.
  - `needed (not loaded yet)`: the part is researched but not in the database yet.
  - `hold: needs unique ID`: skip for now. Six researched Ridetech parts have no part number and share the slug `ridetech`.
  - `found`: a correct photo has been uploaded.
- **Kits:** the 8 kits already have correct photos, saved under their kit slugs, so they are not listed.
