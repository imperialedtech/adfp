-- Sample catalogue from the reference design. Prices are illustrative, pending LOTUS (items L3, I2).
-- Safe to re-run: devices are upserted; prices are only inserted when a device has none.

insert into public.devices (id, category, category_label, name, short_description, flag, flag_color, tint_color, image_key, specs, good_for, retail, sort_order)
values ('aelia', 'laptop', 'Laptop', 'Rev Aelia 14″', 'A full-size 14″ laptop for teaching, office work and study.', 'Most chosen', '#C8102E', '#FFEDE3', 'aelia', '[{"label":"Screen","value":"14.0″ HD (1366 × 768)"},{"label":"Processor","value":"Intel Celeron N4020 (up to 2.8GHz)"},{"label":"Memory","value":"4GB LPDDR4"},{"label":"Storage","value":"128GB eMMC + M.2 SSD slot"},{"label":"Battery","value":"29.6Wh, up to 8 hours"},{"label":"Webcam","value":"2MP Full HD"},{"label":"Operating system","value":"Windows 11 Home"},{"label":"Wi-Fi and Bluetooth","value":"Dual-band Wi-Fi · Bluetooth 4.2"},{"label":"Ports","value":"2× USB 3.2, USB-C, mini HDMI, audio, microSD"},{"label":"Keyboard","value":"Splash-resistant"},{"label":"Weight","value":"1.3 kg"}]'::jsonb, '{"Teaching","Office work","Studying"}', true, 10)
on conflict (id) do update set category = excluded.category, category_label = excluded.category_label, name = excluded.name,
  short_description = excluded.short_description, flag = excluded.flag, flag_color = excluded.flag_color, tint_color = excluded.tint_color,
  image_key = excluded.image_key, specs = excluded.specs, good_for = excluded.good_for, retail = excluded.retail, sort_order = excluded.sort_order;

insert into public.device_prices (device_id, price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)
select 'aelia', 340000, 400000, 16981, false, 'in_stock', null
where not exists (select 1 from public.device_prices where device_id = 'aelia');

insert into public.devices (id, category, category_label, name, short_description, flag, flag_color, tint_color, image_key, specs, good_for, retail, sort_order)
values ('orion', 'laptop', 'Laptop', 'Rev Orion 12″', 'Light and compact at under 1 kg, easy to carry all day.', 'Lowest monthly', '#22128C', '#E6F2FB', 'orion', '[{"label":"Screen","value":"11.6″ HD (1366 × 768)"},{"label":"Processor","value":"Intel Celeron N4020 (up to 2.8GHz)"},{"label":"Memory","value":"4GB LPDDR4"},{"label":"Storage","value":"128GB eMMC + M.2 SSD slot"},{"label":"Battery","value":"29.6Wh, up to 8 hours"},{"label":"Webcam","value":"2MP Full HD"},{"label":"Operating system","value":"Windows 11 Home"},{"label":"Wi-Fi and Bluetooth","value":"Dual-band Wi-Fi · Bluetooth 4.2"},{"label":"Ports","value":"2× USB 3.2, USB-C, mini HDMI, audio, microSD"},{"label":"Keyboard","value":"Splash-resistant"},{"label":"Weight","value":"0.98 kg"}]'::jsonb, '{"Studying","Office work","Creating content"}', true, 20)
on conflict (id) do update set category = excluded.category, category_label = excluded.category_label, name = excluded.name,
  short_description = excluded.short_description, flag = excluded.flag, flag_color = excluded.flag_color, tint_color = excluded.tint_color,
  image_key = excluded.image_key, specs = excluded.specs, good_for = excluded.good_for, retail = excluded.retail, sort_order = excluded.sort_order;

insert into public.device_prices (device_id, price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)
select 'orion', 290000, 350000, 14858, false, 'in_stock', null
where not exists (select 1 from public.device_prices where device_id = 'orion');

insert into public.devices (id, category, category_label, name, short_description, flag, flag_color, tint_color, image_key, specs, good_for, retail, sort_order)
values ('h6033e', 'phone', 'Smartphone', 'MobiWire H6033e', 'A 4G Android 16 smartphone with dual SIM, eSIM and a removable battery.', 'New', '#9F1239', '#FDE8EC', 'phone1', '[{"label":"Screen","value":"5.99″ 2.5D IPS, HD"},{"label":"Processor","value":"UNISOC SC9863, octa-core"},{"label":"Memory","value":"3GB RAM"},{"label":"Storage","value":"64GB"},{"label":"Cameras","value":"5MP autofocus rear, 2MP front"},{"label":"Battery","value":"3,000mAh, removable"},{"label":"Network","value":"4G (Cat. 4)"},{"label":"SIM","value":"Dual SIM + eSIM"},{"label":"Operating system","value":"Android 16"},{"label":"Charging port","value":"USB Type-C"},{"label":"Dust protection","value":"IP5x"},{"label":"Extras","value":"Torch light"}]'::jsonb, '{"Staying connected","Running a shop","Creating content"}', false, 30)
on conflict (id) do update set category = excluded.category, category_label = excluded.category_label, name = excluded.name,
  short_description = excluded.short_description, flag = excluded.flag, flag_color = excluded.flag_color, tint_color = excluded.tint_color,
  image_key = excluded.image_key, specs = excluded.specs, good_for = excluded.good_for, retail = excluded.retail, sort_order = excluded.sort_order;

insert into public.device_prices (device_id, price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)
select 'h6033e', 0, null, 6000, true, 'coming_soon', 'Available to order'
where not exists (select 1 from public.device_prices where device_id = 'h6033e');

insert into public.devices (id, category, category_label, name, short_description, flag, flag_color, tint_color, image_key, specs, good_for, retail, sort_order)
values ('tab4g', 'tablet', 'Tablet', 'Rev Tab 4G 10″', 'A 10″ tablet with built-in 4G for your T2 SIM.', 'Works anywhere', '#0E7C7E', '#E3F6F4', 'tab', '[{"label":"Screen","value":"10.1″"},{"label":"Processor","value":"Octa-core ARM"},{"label":"Memory","value":"4GB"},{"label":"Storage","value":"64GB"},{"label":"Network","value":"4G LTE"},{"label":"Operating system","value":"Android 13 + Google Play"}]'::jsonb, '{"Teaching","Running a shop"}', true, 40)
on conflict (id) do update set category = excluded.category, category_label = excluded.category_label, name = excluded.name,
  short_description = excluded.short_description, flag = excluded.flag, flag_color = excluded.flag_color, tint_color = excluded.tint_color,
  image_key = excluded.image_key, specs = excluded.specs, good_for = excluded.good_for, retail = excluded.retail, sort_order = excluded.sort_order;

insert into public.device_prices (device_id, price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)
select 'tab4g', 0, null, 0, false, 'coming_soon', null
where not exists (select 1 from public.device_prices where device_id = 'tab4g');

insert into public.devices (id, category, category_label, name, short_description, flag, flag_color, tint_color, image_key, specs, good_for, retail, sort_order)
values ('tab', 'tablet', 'Tablet', 'Rev Tab 10″', 'A sturdy Wi-Fi tablet for lessons, reading and video calls.', 'For classrooms', '#2F6B1F', '#E9F6E5', 'tab', '[{"label":"Screen","value":"10.1″ IPS (1280 × 800)"},{"label":"Processor","value":"Quad-core 1.8GHz"},{"label":"Memory","value":"3GB"},{"label":"Storage","value":"32GB + microSD up to 256GB"},{"label":"Battery","value":"5,000mAh, up to 10 hours"},{"label":"Cameras","value":"5MP rear, 2MP front"},{"label":"Operating system","value":"Android 13 + Google Play"},{"label":"Weight","value":"480 g"}]'::jsonb, '{"Teaching","Studying"}', true, 50)
on conflict (id) do update set category = excluded.category, category_label = excluded.category_label, name = excluded.name,
  short_description = excluded.short_description, flag = excluded.flag, flag_color = excluded.flag_color, tint_color = excluded.tint_color,
  image_key = excluded.image_key, specs = excluded.specs, good_for = excluded.good_for, retail = excluded.retail, sort_order = excluded.sort_order;

insert into public.device_prices (device_id, price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)
select 'tab', 0, null, 0, false, 'coming_soon', null
where not exists (select 1 from public.device_prices where device_id = 'tab');

insert into public.devices (id, category, category_label, name, short_description, flag, flag_color, tint_color, image_key, specs, good_for, retail, sort_order)
values ('db5', 'business', 'Mini PC', 'Rev DB19C i5', 'A powerful desktop that fits in your palm. Add any screen.', 'For business', '#9A5B00', '#FFF1D6', 'mini', '[{"label":"Processor","value":"Intel Core i5-12450H"},{"label":"Memory","value":"16GB"},{"label":"Storage","value":"512GB SSD"},{"label":"Graphics","value":"Intel UHD"},{"label":"Operating system","value":"Windows 11 Pro"}]'::jsonb, '{"Running a shop","Office work"}', true, 60)
on conflict (id) do update set category = excluded.category, category_label = excluded.category_label, name = excluded.name,
  short_description = excluded.short_description, flag = excluded.flag, flag_color = excluded.flag_color, tint_color = excluded.tint_color,
  image_key = excluded.image_key, specs = excluded.specs, good_for = excluded.good_for, retail = excluded.retail, sort_order = excluded.sort_order;

insert into public.device_prices (device_id, price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)
select 'db5', 0, null, 0, false, 'coming_soon', null
where not exists (select 1 from public.device_prices where device_id = 'db5');

insert into public.devices (id, category, category_label, name, short_description, flag, flag_color, tint_color, image_key, specs, good_for, retail, sort_order)
values ('db3', 'business', 'Mini PC', 'Rev DB19C i3', 'An affordable compact desktop for front desks and computer labs.', 'Budget desktop', '#6B2A86', '#F3E8FB', 'mini', '[{"label":"Processor","value":"Intel Core i3-1215U"},{"label":"Memory","value":"8GB"},{"label":"Storage","value":"256GB SSD"},{"label":"Operating system","value":"Windows 11"}]'::jsonb, '{"Office work","Running a shop"}', true, 70)
on conflict (id) do update set category = excluded.category, category_label = excluded.category_label, name = excluded.name,
  short_description = excluded.short_description, flag = excluded.flag, flag_color = excluded.flag_color, tint_color = excluded.tint_color,
  image_key = excluded.image_key, specs = excluded.specs, good_for = excluded.good_for, retail = excluded.retail, sort_order = excluded.sort_order;

insert into public.device_prices (device_id, price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)
select 'db3', 0, null, 0, false, 'coming_soon', null
where not exists (select 1 from public.device_prices where device_id = 'db3');

insert into public.pricing_rules (name, yearly_rate, notes)
select 'Illustrative demo rate', 0.2500, 'Placeholder only. Real rates must come from LOTUS Bank (partner items L3, I2).'
where not exists (select 1 from public.pricing_rules);

-- Sample collection points and registered organisations (from the reference design). Placeholders.
insert into public.locations (kind, name, state, address)
select v.kind, v.name, v.state, v.name
from (values
  ('t2_shop', 'Ikeja City Mall, Lagos', 'Lagos'),
  ('t2_shop', 'Wuse 2, Abuja', 'FCT Abuja'),
  ('t2_shop', 'Ring Road, Ibadan', 'Oyo'),
  ('t2_shop', 'Trans Amadi, Port Harcourt', 'Rivers'),
  ('lotus_branch', 'Victoria Island, Lagos', 'Lagos'),
  ('lotus_branch', 'Central Business District, Abuja', 'FCT Abuja'),
  ('lotus_branch', 'Bodija, Ibadan', 'Oyo'),
  ('lotus_branch', 'Kano Road, Kano', 'Kano')
) as v(kind, name, state)
where not exists (select 1 from public.locations);

insert into public.organisations (reference, name, org_type, contact_name, contact_phone, size_band, repayment_route, status)
values
  ('ORG-7HQ2C', 'Brightfield Academy, Ikeja', 'School or university', 'Mrs. Bisi Lawal', '0803 118 2290', '50 to 250', 'Our own payroll', 'active'),
  ('ORG-2LM8T', 'Greenland Hospital, Ibadan', 'Employer or company', 'Dr. Femi Ajayi', '0805 664 1021', '250 to 1,000', 'An HR or payroll app', 'active'),
  ('ORG-4SN6D', 'Sunrise Manufacturing Ltd, Ota', 'Employer or company', 'Mr. Tunde Bello', '0807 220 3344', '250 to 1,000', 'Our own payroll', 'active'),
  ('ORG-5CL3F', 'Coastal Logistics, Lekki', 'Employer or company', 'Ms. Ada Eze', '0809 330 4455', '50 to 250', 'Our own payroll', 'active'),
  ('ORG-8UC1H', 'Unity College, Abuja', 'School or university', 'Mr. Ibrahim Sani', '0802 110 2233', '50 to 250', 'Our own payroll', 'active'),
  ('ORG-9VX4K', 'Lagos Traders Association', 'Association or union', 'Alhaji Sule Musa', '0802 440 7781', 'Over 1,000', 'Not sure', 'pending')
on conflict (reference) do nothing;

-- Placeholder prices so every device can be ordered while real prices are pending (items L3, I2).
-- Only touches devices still sitting at the zero "coming soon" price; correct them in the partner portal
-- (Devices and prices). Safe to re-run: once a price has been edited it no longer matches.
do $$
declare
  r record;
begin
  for r in
    select * from (values
      ('h6033e', 0, null::int, 6000, true),
      ('tab4g', 180000, 210000, 9000, false),
      ('tab', 120000, 140000, 6000, false),
      ('db5', 450000, 520000, 22500, false),
      ('db3', 300000, 350000, 15000, false)
    ) as v(device_id, price, was, monthly24, fixed)
  loop
    if exists (select 1 from public.device_prices
               where device_id = r.device_id and effective_to is null and stock = 'coming_soon' and price_naira = 0) then
      insert into public.device_prices (device_id, price_naira, was_price_naira, monthly24_naira, fixed_monthly, stock, availability_note)
      values (r.device_id, r.price, r.was, r.monthly24, r.fixed, 'in_stock', null);
    end if;
  end loop;
end $$;

-- The placeholder phone price above is a fixed monthly plan; make it orderable too (it was a quote-only device).
update public.devices set retail = true
where id = 'h6033e'
  and exists (select 1 from public.device_prices where device_id = 'h6033e' and effective_to is null and fixed_monthly and stock = 'in_stock');
