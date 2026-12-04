# webdev-server

Node.js HTTP Web server for the Kambaz application, including the Quizzes API
for the CS5610 final project. The client lives in
[webdev-client](https://github.com/Devarshi07/webdev-client/tree/project).

```
npm install
npm run dev
```

The server listens on http://localhost:4000.

## Environment

Copy `.env.example` to `.env` and adjust:

| Variable | Meaning |
| --- | --- |
| `SERVER_ENV` | `development` locally. Anything else turns on secure cross-site session cookies. |
| `CLIENT_URL` | Origin allowed by CORS, e.g. `http://localhost:3000` or the Vercel URL |
| `SESSION_SECRET` | Secret used to sign session cookies |
| `DATABASE_CONNECTION_STRING` | MongoDB connection string (local or Atlas) |

## Quizzes API

All quiz routes need a signed-in user (session cookie). Routes that change a
quiz need a `FACULTY` user. Students only get published quizzes, without the
correct answers or the access code.

| Method | Route | What it does |
| --- | --- | --- |
| GET | `/api/courses/:cid/quizzes` | Quizzes in a course (with `points` and `questionCount`) |
| POST | `/api/courses/:cid/quizzes` | Create a quiz with default settings |
| GET | `/api/quizzes/:qid` | One quiz |
| PUT | `/api/quizzes/:qid` | Update a quiz, its questions, or `published` |
| DELETE | `/api/quizzes/:qid` | Delete a quiz and its attempts |
| POST | `/api/quizzes/:qid/copy` | Copy a quiz into `{ courseId }` (copy starts unpublished) |
| POST | `/api/quizzes/:qid/access` | Check `{ accessCode }`, returns `{ valid }` |
| GET | `/api/quizzes/:qid/attempts` | Current user's `{ attemptsUsed, maxAttempts, latest }` |
| POST | `/api/quizzes/:qid/attempts` | Submit `{ answers, accessCode }`. The server grades it. Students' attempts are saved; Faculty previews are not. |
| GET | `/api/courses/:cid/quizzes/attempts` | Current user's latest score for each quiz in a course |
| GET | `/api/quizzes/:qid/submissions` | Faculty only: every student in the course with all of their attempts and answers |

Collections: `quizzes` (questions are stored inside each quiz) and
`quizAttempts` (one document per submitted student attempt).
