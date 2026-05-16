# Deploy FitSTEM To Render

## Important security step

Because the Supabase service-role key was shared during setup, rotate it in Supabase before deploying publicly.

Use the new service-role key only in Render environment variables. Never put it in the HTML, JavaScript, or GitHub.

## Files already prepared

- `package.json`
- `run_tracker_server.js`
- `render.yaml`
- `.gitignore`
- `manifest.webmanifest`
- `sw.js`
- `icons/`

## Option A: Deploy with Render Blueprint

1. Push this project to GitHub.
2. Open Render.
3. Choose **New +**.
4. Choose **Blueprint**.
5. Connect your GitHub repo.
6. Render reads `render.yaml`.
7. When prompted for `SUPABASE_SERVICE_ROLE_KEY`, paste your new service-role key.
8. Create/deploy the service.

## Option B: Deploy as Web Service

1. Push this project to GitHub.
2. Open Render.
3. Choose **New +**.
4. Choose **Web Service**.
5. Connect your GitHub repo.
6. Use these settings:

```text
Runtime: Node
Build Command: npm install
Start Command: npm start
```

7. Add these environment variables:

```env
SUPABASE_URL=https://keqybfnrdgeinlhntzid.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-new-service-role-key
FITNESS_USER_ID=nikhil
HOST=0.0.0.0
```

Do not set `PORT`; Render provides it automatically.

## After deploy

Open:

```text
https://your-render-url.onrender.com/api/health
```

You want:

```json
{
  "supabaseConfigured": true
}
```

Then open:

```text
https://your-render-url.onrender.com/
```

On Android Chrome, use **Add to Home screen** to install it like an app.
