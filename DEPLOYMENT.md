# Deployment checklist

- [ ] Provision MongoDB (Atlas or managed MongoDB) and allow the backend host to connect.
- [ ] Deploy backend with `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, and admin seed variables.
- [ ] Run `npm run seed:admin` once in the backend environment.
- [ ] Deploy frontend as a static site with `VITE_API_URL=https://<backend-host>/api`.
- [ ] Confirm backend `/api/health` responds and browser CORS allows the frontend origin.
- [ ] Test staff registration, invalid login, role restrictions, stock-limit rejection, request approval, rejection, and refreshed stock counts.
- [ ] Add the real frontend/backend URLs to README and submit the GitHub repository.
