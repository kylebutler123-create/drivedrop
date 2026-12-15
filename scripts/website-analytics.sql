-- Server-only tables for the production marketplace. Run once as the
-- database owner before releasing the matching analytics route.
create schema mam_metrics;
revoke all on schema mam_metrics from public, anon, authenticated, service_role;
create table mam_metrics.reporting (
 singleton boolean primary key default true check (singleton),
 started_at timestamptz not null default now()
);
insert into mam_metrics.reporting default values;
create table mam_metrics.events (
 day date not null default ((now() at time zone 'Europe/London')::date),
 hour smallint not null default extract(hour from now() at time zone 'Europe/London') check (hour between 0 and 23),
 view_key uuid not null,
 visitor char(64) not null,
 event text not null check (event in ('page','seen','click')),
 page varchar(40) not null,
 source varchar(20) not null,
 device varchar(10) not null,
 slot varchar(16) not null default '',
 brand varchar(48) not null default '',
 check ((event='page' and slot='' and brand='') or (event<>'page' and slot<>'' and brand<>'')),
 primary key (view_key,event,slot,brand)
);
create index mam_events_day on mam_metrics.events(day);
alter table mam_metrics.events enable row level security;
alter table mam_metrics.reporting enable row level security;
revoke all on all tables in schema mam_metrics from public, anon, authenticated, service_role;
