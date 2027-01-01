# Habit Tracker

[![CI](https://github.com/taifjalo/fullstackproject/actions/workflows/ci.yml/badge.svg)](https://github.com/taifjalo/fullstackproject/actions/workflows/ci.yml)

A full-stack web application for building habits: sign up, log in, add habits and attach images to them.
Individual project for the course *Web-sovelluskehitys* (TX00EY23-3009) at Metropolia University of Applied Sciences.

## What it does

- Create an account and log in. Passwords are hashed with bcrypt and sessions use JWT.
- Add habits and see them in the browser.
- Attach an image to a habit. The image goes to AWS S3 and its id is saved in MongoDB.
- Each user can reach only their own account and habits. Apart from sign-up and login, every route requires a valid token.

Changing and deleting a habit are available in the REST API. The profile page shows sample numbers for streaks.

## Tech stack

| Layer | Technology |
|---|---|
| Front end | React 19, Vite, React Router, Axios |
| Back end | Node.js, Express 5 |
| Database | MongoDB |
| Files | AWS S3 |
| Login | JWT, bcrypt |
| Tests and CI | Node.js test runner, GitHub Actions with a MongoDB 7 service |

## Tests

12 API tests cover login, access control and the habit routes. GitHub Actions runs them and builds the front end on every push.

```bash
cd backend
npm ci
npm test        # needs MongoDB, see ATLAS_URI below
```

The access control, the tests and the CI workflow were made with Claude Code.

## Run it locally

```bash
git clone https://github.com/taifjalo/fullstackproject.git
cd fullstackproject/backend && npm install
cd ../frontend && npm install
```

Create the environment file `backend/config.env`. It is not part of the repository.

```
ATLAS_URI=mongodb://127.0.0.1:27017
SECRETKEY=<a long random string>
AWS_ACCESS_KEY=<your key>
AWS_SECRET_KEY=<your secret>
```

Start the back end and the front end in two terminals:

```bash
cd backend && node server     # http://localhost:5000
cd frontend && npm run dev    # http://localhost:5173
```

## Structure

```
backend/
  app.js            Express app and routes
  server.js         starts the server
  middleware/       token check
  routes/           users, habits, images
  test/             API tests
frontend/
  src/pages/        page views
  src/components/   reusable UI components
  src/api.js        calls to the back end
```

## Next steps

- Edit and delete buttons in the user interface
- Real streak calculation from saved completions

## Author

Taif Jalo · [github.com/taifjalo](https://github.com/taifjalo)
