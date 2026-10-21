-- ========== Roles ==========
create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- ========== Panitia ==========
create table public.panitia (
  id uuid primary key default gen_random_uuid(),
  no int not null unique,
  username text not null unique,
  nama text not null,
  is_admin boolean not null default false,
  user_id uuid unique,
  must_change_password boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.panitia to authenticated;
grant all on public.panitia to service_role;
alter table public.panitia enable row level security;

create or replace function public.is_panitia(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.panitia where user_id = _user_id)
$$;

create or replace function public.current_panitia_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.panitia where user_id = auth.uid()
$$;

create policy "Panitia read panitia" on public.panitia for select to authenticated using (public.is_panitia(auth.uid()));

create or replace function public.clear_must_change_password()
returns void language sql security definer set search_path = public as $$
  update public.panitia set must_change_password = false where user_id = auth.uid();
$$;

-- ========== Kelompok ==========
create table public.kelompok (
  id text primary key,
  nama text not null,
  urutan int not null,
  saldo_awal int not null default 9000,
  qr_token uuid not null unique default gen_random_uuid()
);
grant select on public.kelompok to authenticated;
grant all on public.kelompok to service_role;
alter table public.kelompok enable row level security;
create policy "Panitia read kelompok" on public.kelompok for select to authenticated using (public.is_panitia(auth.uid()));

-- ========== Peserta ==========
create table public.peserta (
  id uuid primary key default gen_random_uuid(),
  no int not null unique,
  nama text not null,
  kelas text not null,
  sekbid int not null,
  kelompok_id text not null references public.kelompok(id)
);
grant select on public.peserta to authenticated;
grant all on public.peserta to service_role;
alter table public.peserta enable row level security;
create policy "Panitia read peserta" on public.peserta for select to authenticated using (public.is_panitia(auth.uid()));

-- ========== Barang ==========
create table public.barang (
  id text primary key,
  nama text not null,
  harga int not null check (harga > 0),
  satuan text not null check (satuan in ('pcs','kelompok','orang')),
  urutan int not null
);
grant select on public.barang to authenticated;
grant all on public.barang to service_role;
alter table public.barang enable row level security;
create policy "Panitia read barang" on public.barang for select to authenticated using (public.is_panitia(auth.uid()));

-- ========== Penilaian Individu ==========
create table public.penilaian_individu (
  id uuid primary key default gen_random_uuid(),
  peserta_id uuid not null references public.peserta(id) on delete cascade,
  hari smallint not null check (hari between 1 and 5),
  aspek text not null check (aspek in ('perilaku','kerapihan','keaktifan','kelengkapan')),
  nilai smallint not null check (nilai between 1 and 10),
  penilai_id uuid not null references public.panitia(id) on delete cascade,
  updated_at timestamptz not null default now(),
  unique (peserta_id, hari, aspek, penilai_id)
);
grant select, insert, update, delete on public.penilaian_individu to authenticated;
grant all on public.penilaian_individu to service_role;
alter table public.penilaian_individu enable row level security;
create policy "Panitia read nilai individu" on public.penilaian_individu for select to authenticated using (public.is_panitia(auth.uid()));
create policy "Panitia insert own nilai individu" on public.penilaian_individu for insert to authenticated with check (penilai_id = public.current_panitia_id());
create policy "Panitia update own nilai individu" on public.penilaian_individu for update to authenticated using (penilai_id = public.current_panitia_id()) with check (penilai_id = public.current_panitia_id());
create policy "Panitia delete own nilai individu" on public.penilaian_individu for delete to authenticated using (penilai_id = public.current_panitia_id());

-- ========== Penilaian Kelompok ==========
create table public.penilaian_kelompok (
  id uuid primary key default gen_random_uuid(),
  kelompok_id text not null references public.kelompok(id) on delete cascade,
  aspek text not null check (aspek in ('kelengkapan','kerapihan','kreativitas','kekompakan')),
  nilai smallint not null check (nilai between 1 and 10),
  penilai_id uuid not null references public.panitia(id) on delete cascade,
  updated_at timestamptz not null default now(),
  unique (kelompok_id, aspek, penilai_id)
);
grant select, insert, update, delete on public.penilaian_kelompok to authenticated;
grant all on public.penilaian_kelompok to service_role;
alter table public.penilaian_kelompok enable row level security;
create policy "Panitia read nilai kelompok" on public.penilaian_kelompok for select to authenticated using (public.is_panitia(auth.uid()));
create policy "Panitia insert own nilai kelompok" on public.penilaian_kelompok for insert to authenticated with check (penilai_id = public.current_panitia_id());
create policy "Panitia update own nilai kelompok" on public.penilaian_kelompok for update to authenticated using (penilai_id = public.current_panitia_id()) with check (penilai_id = public.current_panitia_id());
create policy "Panitia delete own nilai kelompok" on public.penilaian_kelompok for delete to authenticated using (penilai_id = public.current_panitia_id());

-- ========== Transaksi ==========
create table public.transaksi (
  id uuid primary key default gen_random_uuid(),
  kelompok_id text not null references public.kelompok(id),
  jenis text not null check (jenis in ('belanja','reward_aktif','reward_debat','refund','batal_reward')),
  jumlah int not null,
  keterangan text,
  peserta_id uuid references public.peserta(id),
  ref_id uuid references public.transaksi(id),
  dibatalkan boolean not null default false,
  dibuat_oleh uuid references public.panitia(id),
  created_at timestamptz not null default now()
);
grant select on public.transaksi to authenticated;
grant all on public.transaksi to service_role;
alter table public.transaksi enable row level security;
create policy "Panitia read transaksi" on public.transaksi for select to authenticated using (public.is_panitia(auth.uid()));

create table public.transaksi_item (
  id uuid primary key default gen_random_uuid(),
  transaksi_id uuid not null references public.transaksi(id) on delete cascade,
  barang_id text not null references public.barang(id),
  nama_barang text not null,
  harga int not null,
  qty int not null check (qty > 0),
  subtotal int not null
);
grant select on public.transaksi_item to authenticated;
grant all on public.transaksi_item to service_role;
alter table public.transaksi_item enable row level security;
create policy "Panitia read transaksi item" on public.transaksi_item for select to authenticated using (public.is_panitia(auth.uid()));

-- Saldo view
create view public.kelompok_saldo with (security_invoker = true) as
  select k.id, k.nama, k.urutan, k.saldo_awal,
    k.saldo_awal + coalesce((select sum(t.jumlah) from public.transaksi t where t.kelompok_id = k.id), 0)::int as saldo
  from public.kelompok k;
grant select on public.kelompok_saldo to authenticated;

create or replace function public._saldo(_kelompok_id text)
returns int language sql stable security definer set search_path = public as $$
  select (k.saldo_awal + coalesce((select sum(t.jumlah) from public.transaksi t where t.kelompok_id = k.id), 0))::int
  from public.kelompok k where k.id = _kelompok_id
$$;
revoke execute on function public._saldo(text) from public, anon, authenticated;

-- Belanja
create or replace function public.buat_belanja(p_kelompok_id text, p_items jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_panitia uuid := public.current_panitia_id();
  v_total int := 0;
  v_saldo int;
  v_tx uuid;
  v_item jsonb;
  v_barang public.barang;
  v_qty int;
  v_desc text := '';
begin
  if v_panitia is null then raise exception 'Akses ditolak'; end if;
  perform 1 from public.kelompok where id = p_kelompok_id for update;
  if not found then raise exception 'Kelompok tidak ditemukan'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Keranjang kosong'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_barang from public.barang where id = v_item->>'barang_id';
    if not found then raise exception 'Barang tidak ditemukan'; end if;
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 100 then raise exception 'Jumlah barang tidak valid'; end if;
    v_total := v_total + v_barang.harga * v_qty;
  end loop;

  v_saldo := public._saldo(p_kelompok_id);
  if v_saldo < v_total then
    raise exception 'Saldo tidak cukup (saldo % GC, total % GC)', v_saldo, v_total;
  end if;

  insert into public.transaksi (kelompok_id, jenis, jumlah, keterangan, dibuat_oleh)
  values (p_kelompok_id, 'belanja', -v_total, null, v_panitia) returning id into v_tx;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_barang from public.barang where id = v_item->>'barang_id';
    v_qty := (v_item->>'qty')::int;
    insert into public.transaksi_item (transaksi_id, barang_id, nama_barang, harga, qty, subtotal)
    values (v_tx, v_barang.id, v_barang.nama, v_barang.harga, v_qty, v_barang.harga * v_qty);
    v_desc := v_desc || case when v_desc = '' then '' else ', ' end || v_barang.nama || ' x' || v_qty;
  end loop;
  update public.transaksi set keterangan = v_desc where id = v_tx;
  return v_tx;
end $$;
revoke execute on function public.buat_belanja(text, jsonb) from public, anon;
grant execute on function public.buat_belanja(text, jsonb) to authenticated;

-- Reward
create or replace function public.beri_reward(p_jenis text, p_kelompok_id text, p_peserta_id uuid, p_keterangan text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_panitia uuid := public.current_panitia_id();
  v_kelompok text;
  v_jumlah int;
  v_tx uuid;
begin
  if v_panitia is null then raise exception 'Akses ditolak'; end if;
  if p_jenis = 'reward_aktif' then
    select kelompok_id into v_kelompok from public.peserta where id = p_peserta_id;
    if v_kelompok is null then raise exception 'Peserta tidak ditemukan'; end if;
    v_jumlah := 30;
  elsif p_jenis = 'reward_debat' then
    select id into v_kelompok from public.kelompok where id = p_kelompok_id;
    if v_kelompok is null then raise exception 'Kelompok tidak ditemukan'; end if;
    v_jumlah := 100;
    p_peserta_id := null;
  else
    raise exception 'Jenis reward tidak valid';
  end if;
  insert into public.transaksi (kelompok_id, jenis, jumlah, keterangan, peserta_id, dibuat_oleh)
  values (v_kelompok, p_jenis, v_jumlah, nullif(trim(coalesce(p_keterangan, '')), ''), p_peserta_id, v_panitia)
  returning id into v_tx;
  return v_tx;
end $$;
revoke execute on function public.beri_reward(text, text, uuid, text) from public, anon;
grant execute on function public.beri_reward(text, text, uuid, text) to authenticated;

-- Refund / batal
create or replace function public.batalkan_transaksi(p_id uuid, p_alasan text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_panitia uuid := public.current_panitia_id();
  v_tx public.transaksi;
  v_new uuid;
  v_jenis text;
begin
  if v_panitia is null then raise exception 'Akses ditolak'; end if;
  select * into v_tx from public.transaksi where id = p_id for update;
  if not found then raise exception 'Transaksi tidak ditemukan'; end if;
  if v_tx.dibatalkan then raise exception 'Transaksi sudah dibatalkan'; end if;
  if v_tx.jenis not in ('belanja','reward_aktif','reward_debat') then raise exception 'Transaksi ini tidak bisa dibatalkan'; end if;
  perform 1 from public.kelompok where id = v_tx.kelompok_id for update;
  if v_tx.jenis <> 'belanja' and public._saldo(v_tx.kelompok_id) + (-v_tx.jumlah) < 0 then
    raise exception 'Saldo kelompok tidak cukup untuk membatalkan reward';
  end if;
  v_jenis := case when v_tx.jenis = 'belanja' then 'refund' else 'batal_reward' end;
  insert into public.transaksi (kelompok_id, jenis, jumlah, keterangan, peserta_id, ref_id, dibuat_oleh)
  values (v_tx.kelompok_id, v_jenis, -v_tx.jumlah, nullif(trim(coalesce(p_alasan, '')), ''), v_tx.peserta_id, v_tx.id, v_panitia)
  returning id into v_new;
  update public.transaksi set dibatalkan = true where id = v_tx.id;
  return v_new;
end $$;
revoke execute on function public.batalkan_transaksi(uuid, text) from public, anon;
grant execute on function public.batalkan_transaksi(uuid, text) to authenticated;

-- Realtime
alter publication supabase_realtime add table public.penilaian_individu;
alter publication supabase_realtime add table public.penilaian_kelompok;
alter publication supabase_realtime add table public.transaksi;

-- ========== Seed ==========
insert into public.kelompok (id, nama, urutan) values
  ('pertanian','Pertanian',1),('peternakan','Peternakan',2),('perikanan','Perikanan',3),('perhutanan','Perhutanan',4);

insert into public.barang (id, nama, harga, satuan, urutan) values
  ('kipas','Kipas',500,'pcs',1),
  ('makan','Makan 1 kali',700,'kelompok',2),
  ('tempat_tidur','Tempat Tidur',1000,'kelompok',3),
  ('buku','Buku',30,'kelompok',4),
  ('pulpen','Pulpen',10,'kelompok',5),
  ('semua_kegiatan','Semua Kegiatan',1500,'kelompok',6),
  ('asuransi','Asuransi',350,'orang',7),
  ('snack','Snack',80,'pcs',8);

insert into public.panitia (no, username, nama, is_admin) values
  (1,'raka.aditya','Raka Aditya',true),
  (2,'siti.aminah','Siti Aminah',false),
  (3,'deni.kurniawan','Deni Kurniawan',false),
  (4,'ayu.maharani','Ayu Maharani',false),
  (5,'reza.rahadian','Reza Rahadian',false),
  (6,'chelsea.olivia','Chelsea Olivia',false),
  (7,'raditya.dika','Raditya Dika',false),
  (8,'maudy.ayunda','Maudy Ayunda',false),
  (9,'iko.uwais','Iko Uwais',false),
  (10,'raisa.andriana','Raisa Andriana',false),
  (11,'baskara.putra','Baskara Putra',false),
  (12,'isyana.sarasvati','Isyana Sarasvati',false),
  (13,'deddy.setiawan','Deddy Setiawan',true),
  (14,'najwa.shihab','Najwa Shihab',true);

insert into public.peserta (no, nama, kelas, sekbid, kelompok_id) values
  (1,'Aisha Aulia Zahra','X.6',9,'pertanian'),
  (2,'Anaya Rizal Fazari','X.8',3,'pertanian'),
  (3,'Athifa Adny Fiorenza','X.2',1,'pertanian'),
  (4,'Aura Zahra Zahira','X.8',7,'pertanian'),
  (5,'Chintami Rindyani Ranoenisti','X.10',6,'pertanian'),
  (6,'Dini Nurul Aqmarina','X.6',3,'pertanian'),
  (7,'Fachri Ibrahim Adha Al Wahyudin','X.2',5,'pertanian'),
  (8,'Fakhri Andara Putra Astina','X.10',2,'peternakan'),
  (9,'Farras Aulia Azzahra','X.5',10,'peternakan'),
  (10,'Febryan Manuel Sidabariba','X.12',7,'peternakan'),
  (11,'Geizha Maharani','X.8',5,'peternakan'),
  (12,'Gresyela Tiur Simanjuntak','X.7',6,'peternakan'),
  (13,'Humaira Raysha Fitria','X.9',6,'peternakan'),
  (14,'Indira Purnama Putri','X.4',4,'peternakan'),
  (15,'Inka Fadillah','X.8',8,'perikanan'),
  (16,'Karin Pitaloka','X.9',5,'perikanan'),
  (17,'Lovy Jelita Aurella','X.11',5,'perikanan'),
  (18,'Lucky Pratiwi','X.4',9,'perikanan'),
  (19,'Lulu Luthfiyyah','X.6',9,'perikanan'),
  (20,'Maharani Cahya Aulia Ayuningtyas','X.1',1,'perikanan'),
  (21,'Muhammad Arrasyid','X.6',2,'perikanan'),
  (22,'Navira Alvanissa','X.10',4,'perhutanan'),
  (23,'Nayla Amira','X.5',4,'perhutanan'),
  (24,'Nazwa Naysilla','X.7',3,'perhutanan'),
  (25,'Saghtya Kayla Dwitantya Putri Irawan','X.8',10,'perhutanan'),
  (26,'Schatzi Aulia','X.1',3,'perhutanan'),
  (27,'Syahla Safitri','X.3',2,'perhutanan'),
  (28,'Widia Fitriani Suryadi','X.2',2,'perhutanan');
