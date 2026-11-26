-- مخطط أولي لقاعدة بيانات «عباقرة العربية».
-- لا تضعي مفاتيح سرية في ملفات الموقع. يلزم تنفيذ الدوال الخلفية (Edge Functions)
-- join-team, submit-answer, submit-podcast, admin-dashboard قبل تشغيل النظام الحقيقي.

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  team_name text not null,
  group_name text not null,
  class_name text not null,
  leader text not null,
  members text not null,
  join_code_hash text not null,
  team_token_hash text not null,
  score integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  title text not null,
  prompt text not null,
  task_type text not null check (task_type in ('text','choice','audio','ordering')),
  hint text,
  answer_key jsonb not null default '{}'::jsonb,
  points integer not null default 0,
  sort_order integer not null
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  task_id text not null references public.tasks(id),
  answer_text text not null,
  is_correct boolean not null default false,
  explanation text,
  submitted_at timestamptz not null default now(),
  unique(team_id, task_id)
);

create table if not exists public.podcasts (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null unique references public.teams(id) on delete cascade,
  storage_path text not null,
  submitted_at timestamptz not null default now(),
  rubric_score integer,
  teacher_notes text
);

alter table public.teams enable row level security;
alter table public.tasks enable row level security;
alter table public.answers enable row level security;
alter table public.podcasts enable row level security;

-- لا تفتحوا الجداول مباشرة للزوار. الوصول يكون من خلال Edge Functions
-- تتحقق من رمز الفريق، وتمنع إعادة إرسال الإجابة، ولا تعيد answer_key للطلاب.
-- حساب الإدارة وحده يحصل على قراءة النتائج والتصحيح.
