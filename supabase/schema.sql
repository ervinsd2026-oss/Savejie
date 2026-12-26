-- Savējie: initial Supabase schema
-- Run this in Supabase SQL Editor after creating the project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default '',
  avatar_url text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[a-zA-Z0-9_.]{3,24}$')
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by authenticated users"
  on public.profiles for select to authenticated using (true);
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Friend requests are private to the sender and recipient.
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  unique(sender_id, recipient_id),
  check (sender_id <> recipient_id)
);
alter table public.friend_requests enable row level security;
create policy "Participants can view friend requests"
  on public.friend_requests for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);
create policy "Users can send friend requests"
  on public.friend_requests for insert to authenticated
  with check (auth.uid() = sender_id);
create policy "Recipients can respond to friend requests"
  on public.friend_requests for update to authenticated
  using (auth.uid() = recipient_id) with check (auth.uid() = recipient_id);

-- Conversations and membership groundwork for private and group chats.
create or replace function public.is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $
  select exists (
    select 1 from public.conversation_members
    where conversation_id = target_conversation_id and user_id = auth.uid()
  );
$;

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  title text,
  is_group boolean not null default false,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

create policy "Members can view conversations"
  on public.conversations for select to authenticated
  using (public.is_conversation_member(id));
create policy "Users can create conversations"
  on public.conversations for insert to authenticated
  with check (auth.uid() = created_by);
create policy "Members can view membership"
  on public.conversation_members for select to authenticated
  using (public.is_conversation_member(conversation_id));
create policy "Conversation creator can add members"
  on public.conversation_members for insert to authenticated
  with check (exists (select 1 from public.conversations c where c.id = conversation_id and c.created_by = auth.uid()) or auth.uid() = user_id);
create policy "Members can read messages"
  on public.messages for select to authenticated
  using (exists (select 1 from public.conversation_members m where m.conversation_id = conversation_id and m.user_id = auth.uid()));
create policy "Members can send messages as themselves"
  on public.messages for insert to authenticated
  with check (auth.uid() = sender_id and exists (select 1 from public.conversation_members m where m.conversation_id = conversation_id and m.user_id = auth.uid()));
