# FitSTEM Backend Setup

The frontend is already connected to these backend routes:

- `GET /api/logs`
- `POST /api/logs`
- `DELETE /api/logs/:date`
- `DELETE /api/logs`

The Supabase service-role key must stay on the backend only. Do not paste it into `Nikhil_Fitness_August_Report.html`.

## 1. Create `.env`

Copy `.env.example` to `.env` and replace the placeholder:

```env
SUPABASE_URL=https://keqybfnrdgeinlhntzid.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
FITNESS_USER_ID=nikhil
PORT=8080
HOST=127.0.0.1
```

## 2. Find the service-role key

In Supabase:

1. Open your project.
2. Go to Project Settings.
3. Open API.
4. Copy the `service_role` key, not the anon key.
5. Paste it into `.env` as `SUPABASE_SERVICE_ROLE_KEY`.

## 3. Start the backend

```bash
node run_tracker_server.js
```

Then open:

```text
http://localhost:8080/Nikhil_Fitness_August_Report.html
```

## 4. Check backend health

Open:

```text
http://localhost:8080/api/health
```

You want:

```json
{
  "supabaseConfigured": true
}
```

## 5. Supabase table

Use this table:

```sql
create table fitness_logs (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  log_date date not null,
  payload jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, log_date)
);
```

The backend uses the service-role key, so RLS will not block it.
