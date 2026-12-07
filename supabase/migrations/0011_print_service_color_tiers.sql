alter table print_service_rates
  add column if not exists light_color_single integer not null default 0
    check (light_color_single >= 0),
  add column if not exists light_color_duplex integer not null default 0
    check (light_color_duplex >= 0),
  add column if not exists medium_color_single integer not null default 0
    check (medium_color_single >= 0),
  add column if not exists medium_color_duplex integer not null default 0
    check (medium_color_duplex >= 0),
  add column if not exists full_color_single integer not null default 0
    check (full_color_single >= 0),
  add column if not exists full_color_duplex integer not null default 0
    check (full_color_duplex >= 0);

-- Keep existing color prices unchanged until admins set separate tier rates.
update print_service_rates
set light_color_single = color_single,
    medium_color_single = color_single,
    full_color_single = color_single,
    light_color_duplex = color_duplex,
    medium_color_duplex = color_duplex,
    full_color_duplex = color_duplex
where light_color_single = 0
  and medium_color_single = 0
  and full_color_single = 0
  and light_color_duplex = 0
  and medium_color_duplex = 0
  and full_color_duplex = 0;
