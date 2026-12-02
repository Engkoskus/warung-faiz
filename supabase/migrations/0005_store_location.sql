-- WARUNG FAIZ — alamat dan jam buka toko.
insert into store_settings (id, address, operational_hours)
values (
  'default',
  'Jl. jacob ponto No.28, RT.20/RW.6, Sangkanhurip, Kec. Cigandamekar, Kabupaten Kuningan, Jawa Barat 45556',
  'Senin - Minggu pukul 08.00 - 21.00 WIB'
)
on conflict (id) do update set
  address = excluded.address,
  operational_hours = excluded.operational_hours,
  updated_at = now();
