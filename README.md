# GenCinematics

A minimal movie review API for browsing films and submitting reviews.

## Run locally

```bash
npm install
npm test
npm start
```

## Endpoints

- `GET /health` returns API health status
- `GET /movies` lists available movies with review totals and average ratings
- `GET /movies/:id` returns movie details and review entries
- `POST /movies/:id/reviews` accepts JSON with `reviewer`, `rating`, and `comment`