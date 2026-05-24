# Syncad

Syncad is a preview-stage hardware review product for comparing CAD changes and exploring mechatronic pull-request workflows. The Flask service stores demo data locally, computes CAD differences on demand, and powers both a legacy CAD lab and a newer Next.js preview frontend.

## Features

- Upload `.stl`, `.step`, `.obj`, and `.iges` files.
- Converts supported meshes to STL and stores normalized revisions locally.
- Decimates uploaded meshes to 100,000 faces when possible.
- Generates 512x512 thumbnails for each revision.
- Compares two revisions with centroid alignment.
- Uses boolean CAD diff by default when geometry allows it and falls back to point-to-surface distance classification when needed.
- Exports three PLY overlays:
  - gray unchanged geometry
  - green added material
  - red removed material
- Caches compare results in memory.
- Uses local folders and `revisions.json`; no external database.

## Project Structure

```text
app.py
requirements.txt
Procfile
README.md
static/
  index.html
  app.js
  style.css
  diff/
  thumbs/
templates/
utils/
data/
  uploads/
  revisions/
  revisions.json
```

The app auto-creates `data/uploads`, `data/revisions`, `data/revisions.json`, `static/assets/diff`, and `static/assets/thumbs` on startup.

## Local Run

```bash
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

On Windows PowerShell:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Open:

```text
http://127.0.0.1:5000
```

## Gunicorn

```bash
PORT=5000 gunicorn app:app --bind 0.0.0.0:$PORT
```

## Public Preview Deploy

The current shareable preview is intentionally demo-only:

- seeded sample repository and revisions
- public read access
- mutation endpoints disabled with `PREVIEW_MODE=true`
- no durability promise for local uploads or review history

Use the Next.js frontend as the primary shared experience and keep the Flask CAD lab as a secondary fallback.

### Backend

Use the included `render.yaml` or `Procfile`:

```text
web: gunicorn app:app --bind 0.0.0.0:$PORT
```

Deploy the Flask backend to any Python platform that supports local disk writes and a `PORT` environment variable. For ephemeral platforms, generated files reset when the instance filesystem resets.

Recommended environment variables:

```text
PREVIEW_MODE=true
MAX_UPLOAD_MB=25
FRONTEND_ORIGIN=https://your-frontend-domain.example
```

### Frontend

Deploy `frontend/` to Vercel.

Set:

```text
NEXT_PUBLIC_API_BASE_URL=https://your-backend-domain.example
```

Recommended shared routes:

- frontend home: `/`
- MPR preview: `/mpr/<repo-id>/<pr-id>`
- legacy CAD lab: backend `/demo`

### Render baseline

1. Push this repo to GitHub.
2. Create a Render Web Service from the repo.
3. Use the detected `render.yaml`, or set:
   - Build command: `pip install -r requirements.txt`
   - Start command: `gunicorn app:app --bind 0.0.0.0:$PORT`
4. Set the environment variables above.
5. Use the backend URL as `NEXT_PUBLIC_API_BASE_URL` in Vercel.

## API

### POST `/api/upload`

Multipart form data:

- `file`: CAD file, required
- `tag`: optional label

Returns the stored revision metadata.

### GET `/api/revisions`

Returns all revisions sorted newest first.

### POST `/api/compare`

JSON body:

```json
{
  "id1": "revision-id-a",
  "id2": "revision-id-b"
}
```

### GET `/api/health`

Returns readiness information for preview deployment checks.

Returns:

```json
{
  "id1": "revision-id-a",
  "id2": "revision-id-b",
  "method": "boolean",
  "confidence": "high",
  "warning": null,
  "metrics": {
    "added_volume": 0.79,
    "removed_volume": 0.32
  },
  "urls": {
    "unchanged": "/static/assets/diff/example_unchanged.ply",
    "added": "/static/assets/diff/example_added.ply",
    "removed": "/static/assets/diff/example_removed.ply"
  }
}
```
