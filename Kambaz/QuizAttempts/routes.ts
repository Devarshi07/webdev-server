import QuizAttemptsDao from "./dao";
import QuizzesDao from "../Quizzes/dao";
import EnrollmentsDao from "../Enrollments/dao";
import UserModel from "../Users/model";
import {
  availability,
  canSeeCorrectAnswers,
  gradeAttempt,
  isFaculty,
  maxAttempts,
  withCorrectAnswers,
} from "../Quizzes/grading";
export default function QuizAttemptRoutes(app) {
  const dao = QuizAttemptsDao();
  const quizzesDao = QuizzesDao();
  const enrollmentsDao = EnrollmentsDao();
  const findMyAttempts = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    const quiz = await quizzesDao.findQuizById(req.params.qid);
    if (!quiz) {
      res.sendStatus(404);
      return;
    }
    const attemptsUsed = await dao.countAttempts(quiz._id, currentUser._id);
    const latest = await dao.findLatestAttempt(quiz._id, currentUser._id);
    res.json({
      attemptsUsed,
      maxAttempts: maxAttempts(quiz),
      latest: latest
        ? withCorrectAnswers(
            latest,
            quiz,
            canSeeCorrectAnswers(quiz, currentUser),
          )
        : null,
    });
  };
  const submitAttempt = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    const quiz = await quizzesDao.findQuizById(req.params.qid);
    if (!quiz) {
      res.sendStatus(404);
      return;
    }
    const { answers = {}, accessCode = "" } = req.body;
    const graded = gradeAttempt(quiz, answers);
    // Faculty previews are graded but never stored.
    if (isFaculty(currentUser)) {
      res.json(
        withCorrectAnswers(
          {
            ...graded,
            quiz: quiz._id,
            user: currentUser._id,
            attemptNumber: 0,
            submittedAt: new Date(),
            preview: true,
          },
          quiz,
          true,
        ),
      );
      return;
    }
    if (!quiz.published) {
      res.sendStatus(404);
      return;
    }
    if (availability(quiz) !== "AVAILABLE") {
      res.status(403).json({ message: "This quiz is not available" });
      return;
    }
    if (quiz.accessCode && quiz.accessCode !== accessCode) {
      res.status(403).json({ message: "Wrong access code" });
      return;
    }
    const attemptsUsed = await dao.countAttempts(quiz._id, currentUser._id);
    if (attemptsUsed >= maxAttempts(quiz)) {
      res.status(403).json({ message: "No attempts left for this quiz" });
      return;
    }
    const attempt = await dao.createAttempt({
      ...graded,
      quiz: quiz._id,
      user: currentUser._id,
      course: quiz.course,
      attemptNumber: attemptsUsed + 1,
      submittedAt: new Date(),
    });
    res.json(
      withCorrectAnswers(
        attempt.toObject(),
        quiz,
        canSeeCorrectAnswers(quiz, currentUser),
      ),
    );
  };
  const findMyLatestAttemptsForCourse = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    const attempts = await dao.findLatestAttemptsForCourse(
      req.params.cid,
      currentUser._id,
    );
    res.json(
      attempts.map(({ quiz, score, totalPoints, attemptNumber, submittedAt }) => ({
        quiz, score, totalPoints, attemptNumber, submittedAt,
      })),
    );
  };
  // Faculty: every student in the course with all of their attempts.
  const findSubmissions = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    if (!isFaculty(currentUser)) {
      res.status(403).json({ message: "Only faculty can see student results" });
      return;
    }
    const quiz = await quizzesDao.findQuizById(req.params.qid);
    if (!quiz) {
      res.sendStatus(404);
      return;
    }
    const attempts = await dao.findAttemptsForQuiz(quiz._id);
    // populate() turns each enrollment's user id into the user document.
    const enrolled: any[] = (
      (await enrollmentsDao.findUsersForCourse(quiz.course)) as any[]
    ).filter((user) => user && user.role === "STUDENT");
    const students = new Map<string, any>(
      enrolled.map((user) => [user._id, user]),
    );
    // Students who submitted but have since left the course still count.
    const missing = [...new Set(attempts.map((a) => a.user))].filter(
      (id) => !students.has(id),
    );
    if (missing.length > 0) {
      const others = await UserModel.find({ _id: { $in: missing } });
      others.forEach((user) => students.set(user._id, user));
    }
    const rows = [...students.values()].map((user) => ({
      user: {
        _id: user._id,
        username: user.username,
        firstName: user.firstName ?? "",
        lastName: user.lastName ?? "",
      },
      attempts: attempts
        .filter((attempt) => attempt.user === user._id)
        .map((attempt) => withCorrectAnswers(attempt, quiz, true)),
    }));
    rows.sort((a, b) =>
      `${a.user.lastName} ${a.user.firstName} ${a.user.username}`.localeCompare(
        `${b.user.lastName} ${b.user.firstName} ${b.user.username}`,
      ),
    );
    res.json(rows);
  };
  app.get("/api/quizzes/:qid/attempts", findMyAttempts);
  app.get("/api/quizzes/:qid/submissions", findSubmissions);
  app.post("/api/quizzes/:qid/attempts", submitAttempt);
  app.get("/api/courses/:cid/quizzes/attempts", findMyLatestAttemptsForCourse);
}
