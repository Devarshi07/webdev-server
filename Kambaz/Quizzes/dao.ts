import model from "./model";
import { v4 as uuidv4 } from "uuid";
export default function QuizzesDao() {
  function findQuizzesForCourse(courseId) {
    return model.find({ course: courseId }).lean();
  }
  function findQuizById(quizId) {
    return model.findById(quizId).lean();
  }
  function createQuiz(quiz) {
    const newQuiz = { ...quiz, _id: uuidv4() };
    return model.create(newQuiz);
  }
  function deleteQuiz(quizId) {
    return model.deleteOne({ _id: quizId });
  }
  function updateQuiz(quizId, quizUpdates) {
    return model.updateOne({ _id: quizId }, { $set: quizUpdates });
  }
  async function copyQuiz(quizId, courseId) {
    const quiz = await model.findById(quizId).lean();
    if (!quiz) return null;
    const { _id, __v, ...rest } = quiz;
    return model.create({
      ...rest,
      _id: uuidv4(),
      course: courseId,
      published: false,
      questions: (quiz.questions ?? []).map((question) => ({
        ...question,
        _id: uuidv4(),
        choices: (question.choices ?? []).map((choice) => ({
          ...choice,
          _id: uuidv4(),
        })),
      })),
    });
  }
  return {
    findQuizzesForCourse, findQuizById, createQuiz,
    deleteQuiz, updateQuiz, copyQuiz,
  };
}
