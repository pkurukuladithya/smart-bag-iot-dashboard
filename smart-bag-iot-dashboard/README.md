# LittleGurd Smart Bag IoT Dashboard

React dashboard for monitoring smart bag telemetry sent by the Python desktop simulator through Supabase.

## 1. Supabase setup

Run `../migrations.sql` in the Supabase SQL Editor before using the simulator. It creates/updates:

- `bags`
- `telemetry`
- `device_status`
- Row Level Security policies for the dashboard
- Authenticated simulator write policies
- The `device_status.bag_id` unique index required for upsert

## 2. Dashboard env

Create `.env` from `.env.example`:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

## 3. Run dashboard

```bash
npm install
npm run dev
```

Open the Vite URL, sign in, create/select a bag, then copy its Bag ID.

## 4. Run simulator

From `../smart-bag-simulator`:

```bash
pip install -r requirements.txt
python simulator_gui.py
```

Paste the dashboard Bag ID into the simulator, click `Turn ON`, then click `Send Once` or `Start Auto Send`.
