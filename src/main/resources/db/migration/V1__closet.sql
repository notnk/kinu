create table profile(id int primary key, info text not null);
create table garment(id uuid primary key, added timestamptz default now(), info text not null, original bytea not null, preview bytea not null, mime text not null);
