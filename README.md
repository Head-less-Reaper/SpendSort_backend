# SpendSort API

The backend of SpendSort, a personal finance web app. It handles accounts, expenses, income, categories, budgets and spending reports.

- **Live app:** https://spend-sort-front-end.vercel.app
- **Live API:** https://spendsort-backend.onrender.com
- **Frontend code:** [SpendSort-FrontEnd](https://github.com/Head-less-Reaper/SpendSort-FrontEnd)

The API runs on Render's free plan, which sleeps when nobody uses it. The first request after a break can take up to a minute.

## Features

- **Accounts:** sign up, log in, change password, update profile, delete account
- **Emails:** email verification and password reset links, sent through Brevo. Each link works once, for 20 minutes
- **Expenses and income:** add, edit, delete and list entries, with filters and paging
- **CSV export:** expenses by date range and category
- **Categories:** eight defaults, plus each user's own
- **Budgets:** monthly limits, overall or per category
- **Analytics:** monthly summary, spending by category, and trends over time
- **Protection:** hashed passwords, JWT login, input validation and rate limits

An entry can be marked as recurring, but the next one is not created automatically yet.

## Tech stack

Node.js, Express 5, MongoDB with Mongoose 9, JWT, and Brevo for email. Tests use Jest and Supertest with an in-memory MongoDB.

## Run it locally

You need Node.js 20.19 or newer and a MongoDB database.

1. Install the packages:

   ```bash
   npm install
   ```

2. Create a file named `.env` in this folder with the settings below. Never commit it.

3. Start the API:

   ```bash
   npm run dev
   ```

With `PORT` set to `8056`, it runs at http://localhost:8056, which is where the frontend looks for it.

### Settings

| Name | Required | What it is |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `ACCESS_TOKEN` | Yes | Long random secret that signs access tokens |
| `ACCESS_TOKEN_EXPIRY` | Yes | How long an access token lasts, such as `1d` |
| `REFRESH_TOKEN` | Yes | A different long random secret that signs refresh tokens |
| `REFRESH_TOKEN_EXPIRY` | Yes | How long a refresh token lasts, such as `10d` |
| `PORT` | Locally | Use `8056` on your computer. Render sets its own |
| `CLIENT_URL` | When live | Frontend address with no slash at the end. Used for CORS and for the links in emails. Email links use `http://localhost:5173` without it |
| `BREVO_API_KEY` | For emails | Brevo API key |
| `MAIL_FROM` | For emails | Sender address, which must be verified in Brevo |
| `BCRYPT_ROUNDS` | No | Password hashing cost. The default is 12 |

Without the two email settings the API still runs, but verification and password reset emails are not sent.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API and restarts it when you change a file |
| `npm start` | Starts the API, as on Render |
| `npm test` | Runs the tests |

## Endpoints

All paths start with `/api/v1`. Everything outside `/auth` needs a logged-in user, with the access token sent as `Authorization: Bearer <token>` or in the login cookie.

| Path | Methods | Use |
|---|---|---|
| `/auth/register`, `/auth/login`, `/auth/logout` | POST | Sign up, log in, log out |
| `/auth/refresh` | POST | Get a new access token |
| `/auth/verify-email/:token` | GET | Confirm an email address |
| `/auth/resend-email-verification` | POST | Send the verification email again (login needed) |
| `/auth/forgotPassword` | POST | Email a password reset link |
| `/auth/resetForgotPassword/:token` | POST | Set a new password from that link |
| `/auth/change-password` | POST | Change the password (login needed) |
| `/users/me` | GET, PUT, DELETE | View, update or delete the account |
| `/expenses`, `/expenses/:id` | GET, POST, PUT, DELETE | Manage expenses |
| `/expenses/export` | GET | Download expenses as CSV |
| `/expenses/bulk` | DELETE | Delete several expenses |
| `/incomes`, `/incomes/:id` | GET, POST, PUT, DELETE | Manage income |
| `/categories`, `/categories/:id` | GET, POST, PUT, DELETE | Manage categories |
| `/budgets`, `/budgets/:id` | GET, POST, PUT, DELETE | Manage budgets |
| `/analytics/summary`, `/analytics/categories`, `/analytics/trends` | GET | Reports |

For paths listed in pairs, POST uses the first form, and PUT and DELETE use the one with `:id`.

## Deploy on Render

Create a Web Service from this repository with `npm install` as the build command and `npm start` as the start command. Add the settings above under **Environment**, and set `NODE_ENV` to `production`.
