# Syncad Frontend

Target frontend slice for the future Syncad web app.

## Run locally

1. Start the Flask bridge backend from the repo root:
   ```powershell
   python app.py
   ```
2. Install frontend dependencies:
   ```powershell
   cd frontend
   npm install
   ```
3. Start Next.js:
   ```powershell
   npm run dev
   ```

Open `http://127.0.0.1:3000`.

The frontend expects the Flask bridge at `http://127.0.0.1:5000`. Override with `NEXT_PUBLIC_API_BASE_URL` when needed.

## Preview deployment

- Deploy this folder to Vercel.
- Set `NEXT_PUBLIC_API_BASE_URL` to the deployed Flask backend URL.
- The primary preview route is `/mpr/<repo-id>/<pr-id>`.
- The UI is intentionally labeled as a seeded read-only preview until durable auth/storage arrive.
