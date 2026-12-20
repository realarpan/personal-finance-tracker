alter table public.transactions add column if not exists receipt_path text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('fintrack-receipts','fintrack-receipts',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp','application/pdf'];
drop policy if exists "Users upload own FinTrack receipts" on storage.objects;
create policy "Users upload own FinTrack receipts" on storage.objects for insert to authenticated with check(bucket_id='fintrack-receipts' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Users read own FinTrack receipts" on storage.objects;
create policy "Users read own FinTrack receipts" on storage.objects for select to authenticated using(bucket_id='fintrack-receipts' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Users delete own FinTrack receipts" on storage.objects;
create policy "Users delete own FinTrack receipts" on storage.objects for delete to authenticated using(bucket_id='fintrack-receipts' and (storage.foldername(name))[1]=auth.uid()::text);