create table if not exists services(id int primary key, name text not null);
create table if not exists providers(id int primary key, name text not null, quota int not null default 10,
 used int not null default 0 check (used between 0 and 10), period text not null default '',
 active boolean not null default true, subscribed boolean not null default false);
create table if not exists provider_services(provider_id int references providers, service_id int references services, primary key(provider_id,service_id));
create table if not exists rules(service_id int primary key references services, mandatory int[] not null, pool int[] not null, last_pick int not null default 0);
create table if not exists leads(id serial primary key, name text not null, mobile text not null, city text not null,
 service_id int not null references services, description text not null, status text not null default 'pending',
 reason text, created_at timestamptz not null default now(), unique(mobile,service_id));
create table if not exists assignments(lead_id int references leads, provider_id int references providers,
 notify_status text not null default 'pending', notify_error text, created_at timestamptz not null default now(), primary key(lead_id,provider_id));
create table if not exists payments(id uuid primary key default gen_random_uuid(), provider_id int not null references providers,
 status text not null default 'pending', created_at timestamptz not null default now());
create table if not exists payment_events(event_id text primary key, payment_id uuid not null references payments, status text not null, created_at timestamptz not null default now());

insert into services(id,name) values
(1,'Service 1: House Shifting'),(2,'Service 2: Office Shifting'),(3,'Service 3: Vehicle Transport')
on conflict(id) do update set name=excluded.name;
insert into providers(id,name) values
(1,'Provider 1: SafeMove Packers'),(2,'Provider 2: QuickShift Movers'),(3,'Provider 3: CityCarry Logistics'),
(4,'Provider 4: HomeLine Relocation'),(5,'Provider 5: OfficeEase Movers'),(6,'Provider 6: DeskShift Services'),
(7,'Provider 7: MetroHaul Transport'),(8,'Provider 8: SwiftLoad Carriers')
on conflict(id) do update set name=excluded.name;
insert into provider_services select i, case when i<=4 then 1 else 2 end from generate_series(1,8) i on conflict do nothing;
insert into provider_services select i,3 from generate_series(1,8) i on conflict do nothing;
insert into rules values (1,'{1}','{2,3,4}',0),(2,'{5}','{6,7,8}',0),(3,'{1,4}','{2,3,5,6,7,8}',0) on conflict do nothing;
