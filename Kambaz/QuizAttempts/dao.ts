import model from "./model";
import { v4 as uuidv4 } from "uuid";
export default function QuizAttemptsDao() {
  function countAttempts(quizId, userId) {
    return model.countDocuments({ quiz: quizId, user: userId });
  }
  function findLatestAttempt(quizId, userId) {
    return model
      .findOne({ quiz: quizId, user: userId })
      .sort({ attemptNumber: -1 })
      .lean();
  }
  async function findLatestAttemptsForCourse(courseId, userId) {
    const attempts = await model
      .find({ course: courseId, user: userId })
      .sort({ attemptNumber: -1 })
      .lean();
    const latest = new Map();
    for (const attempt of attempts) {
      if (!latest.has(attempt.quiz)) latest.set(attempt.quiz, attempt);
    }
    return [...latest.values()];
  }
  function findAttemptsForQuiz(quizId) {
    return model.find({ quiz: quizId }).sort({ attemptNumber: 1 }).lean();
  }
  function createAttempt(attempt) {
    return model.create({ ...attempt, _id: uuidv4() });
  }
  function deleteAttemptsForQuiz(quizId) {
    return model.deleteMany({ quiz: quizId });
  }
  return {
    countAttempts, findLatestAttempt, findLatestAttemptsForCourse,
    findAttemptsForQuiz, createAttempt, deleteAttemptsForQuiz,
  };
}
