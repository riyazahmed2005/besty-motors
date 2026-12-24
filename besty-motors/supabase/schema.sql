create table profiles(id uuid primary key references auth.users on delete cascade,name text not null,role text not null check(role in('md','mgr','rec')));
create table params(k text primary key check(k~'^[a-z0-9]+$'),n text not null,t text not null,g text not null,"by" text not null default 'rec',"on" boolean not null default true,sort serial);
create table entries(id text primary key check(id~'^[a-z0-9]+$'),date date unique not null,status text not null default 'submitted' check(status in('submitted','mgr','final')),"by" uuid default auth.uid(),v jsonb not null);
create table mechanics(id text primary key check(id~'^[a-z0-9]+$'),name text not null,level int not null check(level between 1 and 3));
create table settings(key text primary key,val jsonb not null);
create table incentives(month text primary key,data jsonb not null);
create function my_role() returns text language sql stable security definer set search_path=public as $$select role from profiles where id=auth.uid()$$;
create function my_name() returns text language sql stable security definer set search_path=public as $$select name from profiles where id=auth.uid()$$;
create table audit(id bigserial primary key,t timestamptz default now(),u text default my_name(),a text,d text);

alter table profiles enable row level security;
alter table params enable row level security;
alter table entries enable row level security;
alter table mechanics enable row level security;
alter table settings enable row level security;
alter table incentives enable row level security;
alter table audit enable row level security;

create policy r on profiles for select to authenticated using(my_role() is not null);
create policy w on profiles for update to authenticated using(my_role()='md');
create policy r on params for select to authenticated using(my_role() is not null);
create policy w on params for all to authenticated using(my_role()='md') with check(my_role()='md');
create policy r on entries for select to authenticated using(my_role() is not null);
create policy rec_add on entries for insert to authenticated with check(my_role() in('rec','md') and status='submitted');
create policy mgr_edit on entries for update to authenticated using(my_role()='mgr' and status='submitted') with check(my_role()='mgr' and status in('submitted','mgr'));
create policy md_all on entries for all to authenticated using(my_role()='md') with check(my_role()='md');
create policy r on mechanics for select to authenticated using(my_role() in('md','mgr'));
create policy w on mechanics for all to authenticated using(my_role()='md') with check(my_role()='md');
create policy r on settings for select to authenticated using(my_role() in('md','mgr'));
create policy w on settings for all to authenticated using(my_role()='md') with check(my_role()='md');
create policy rw on incentives for all to authenticated using(my_role() in('md','mgr')) with check(my_role() in('md','mgr'));
create policy r on audit for select to authenticated using(my_role()='md');
create policy add on audit for insert to authenticated with check(my_role() is not null and u=my_name());

insert into params(k,n,t,g) values
('inflow','In Flow','c','Vehicles'),
('outflow','Out Flow','c','Vehicles'),
('free','Free','c','Vehicles'),
('paid','Paid','c','Vehicles'),
('quick','Quick','c','Vehicles'),
('accident','Accident','c','Vehicles'),
('scooters','Scooters','c','Vehicles'),
('bikes','Motor Cycles','c','Vehicles'),
('repeat','Repeated job','c','Vehicles'),
('ready','Ready for delivery','c','Vehicles'),
('pending','Total Pending vehicle','c','Vehicles'),
('labour','Labour','a','Revenue'),
('parts','Parts','a','Revenue'),
('counter','Counter Sale','a','Revenue'),
('chainclean','Chain cleaner','c','Add-ons'),
('chainlube','Chain Lube','c','Add-ons'),
('injector','Injector Clean','c','Add-ons'),
('carbon','Carbon Cleaner','c','Add-ons'),
('battery','Battery','c','Add-ons'),
('tyre','Tyre','c','Add-ons'),
('racing','Racing oil','c','Add-ons'),
('amc','AMC','c','Programs'),
('rsa','RSA','c','Programs'),
('review','Google Review','c','Programs');
