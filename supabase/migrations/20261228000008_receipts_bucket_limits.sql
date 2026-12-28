-- Enforce limits at the bucket level (the upload policy only checks the file extension).
-- Students' images are compressed to about 0.5 MB in the browser, so 5 MB is generous.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
where id = 'receipts';