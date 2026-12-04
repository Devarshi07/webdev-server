import QuizzesDao from "./dao";
import QuizAttemptsDao from "../QuizAttempts/dao";
import { dateProblem, forStudent, isFaculty, withSummary } from "./grading";
export default function QuizRoutes(app) {
  const dao = QuizzesDao();
  const attemptsDao = QuizAttemptsDao();
  const requireUser = (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return null;
    }
    return currentUser;
  };
  const requireFaculty = (req, res) => {
    const currentUser = requireUser(req, res);
    if (!currentUser) return null;
    if (!isFaculty(currentUser)) {
      res.status(403).json({ message: "Only faculty can change quizzes" });
      return null;
    }
    return currentUser;
  };
  const findQuizzesForCourse = async (req, res) => {
    const currentUser = requireUser(req, res);
    if (!currentUser) return;
    const quizzes = await dao.findQuizzesForCourse(req.params.cid);
    if (isFaculty(currentUser)) {
      res.json(quizzes.map(withSummary));
      return;
    }
    res.json(quizzes.filter((quiz) => quiz.published).map(forStudent));
  };
  const createQuizForCourse = async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const quiz = await dao.createQuiz({ ...req.body, course: req.params.cid });
    res.json(withSummary(quiz.toObject()));
  };
  const findQuizById = async (req, res) => {
    const currentUser = requireUser(req, res);
    if (!currentUser) return;
    const quiz = await dao.findQuizById(req.params.qid);
    if (!quiz || (!isFaculty(currentUser) && !quiz.published)) {
      res.sendStatus(404);
      return;
    }
    res.json(isFaculty(currentUser) ? withSummary(quiz) : forStudent(quiz));
  };
  const updateQuiz = async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const { _id, __v, course, points, questionCount, ...quizUpdates } =
      req.body;
    const existing = await dao.findQuizById(req.params.qid);
    if (!existing) {
      res.sendStatus(404);
      return;
    }
    const problem = dateProblem({ ...existing, ...quizUpdates });
    if (problem) {
      res.status(400).json({ message: problem });
      return;
    }
    await dao.updateQuiz(req.params.qid, quizUpdates);
    const quiz = await dao.findQuizById(req.params.qid);
    res.json(withSummary(quiz));
  };
  const deleteQuiz = async (req, res) => {
    if (!requireFaculty(req, res)) return;
    await attemptsDao.deleteAttemptsForQuiz(req.params.qid);
    const status = await dao.deleteQuiz(req.params.qid);
    res.send(status);
  };
  const copyQuiz = async (req, res) => {
    if (!requireFaculty(req, res)) return;
    const copy = await dao.copyQuiz(req.params.qid, req.body.courseId);
    if (!copy) {
      res.sendStatus(404);
      return;
    }
    res.json(withSummary(copy.toObject()));
  };
  const checkAccessCode = async (req, res) => {
    if (!requireUser(req, res)) return;
    const quiz = await dao.findQuizById(req.params.qid);
    if (!quiz) {
      res.sendStatus(404);
      return;
    }
    res.json({
      valid: !quiz.accessCode || quiz.accessCode === req.body.accessCode,
    });
  };
  app.get("/api/courses/:cid/quizzes", findQuizzesForCourse);
  app.post("/api/courses/:cid/quizzes", createQuizForCourse);
  app.get("/api/quizzes/:qid", findQuizById);
  app.put("/api/quizzes/:qid", updateQuiz);
  app.delete("/api/quizzes/:qid", deleteQuiz);
  app.post("/api/quizzes/:qid/copy", copyQuiz);
  app.post("/api/quizzes/:qid/access", checkAccessCode);
}
