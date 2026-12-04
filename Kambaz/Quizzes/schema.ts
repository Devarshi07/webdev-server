import mongoose from "mongoose";
const choiceSchema = new mongoose.Schema({
  _id: String,
  text: { type: String, default: "" },
  correct: { type: Boolean, default: false },
});
const questionSchema = new mongoose.Schema({
  _id: String,
  type: {
    type: String,
    enum: ["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_IN_BLANK"],
    default: "MULTIPLE_CHOICE",
  },
  title: { type: String, default: "New Question" },
  points: { type: Number, default: 1 },
  question: { type: String, default: "" },
  choices: { type: [choiceSchema], default: [] },
  correctAnswer: { type: Boolean, default: true },
  possibleAnswers: { type: [String], default: [] },
});
const quizSchema = new mongoose.Schema({
  _id: String,
  course: { type: String, ref: "CourseModel" },
  title: { type: String, default: "Unnamed Quiz" },
  description: { type: String, default: "" },
  quizType: {
    type: String,
    enum: ["GRADED_QUIZ", "PRACTICE_QUIZ", "GRADED_SURVEY", "UNGRADED_SURVEY"],
    default: "GRADED_QUIZ",
  },
  assignmentGroup: {
    type: String,
    enum: ["QUIZZES", "EXAMS", "ASSIGNMENTS", "PROJECT"],
    default: "QUIZZES",
  },
  shuffleAnswers: { type: Boolean, default: true },
  timeLimit: { type: Number, default: 20 },
  multipleAttempts: { type: Boolean, default: false },
  howManyAttempts: { type: Number, default: 1 },
  showCorrectAnswers: {
    type: String,
    enum: ["IMMEDIATELY", "AFTER_DUE_DATE", "NEVER"],
    default: "IMMEDIATELY",
  },
  accessCode: { type: String, default: "" },
  oneQuestionAtATime: { type: Boolean, default: true },
  webcamRequired: { type: Boolean, default: false },
  lockQuestionsAfterAnswering: { type: Boolean, default: false },
  dueDate: { type: Date, default: null },
  availableDate: { type: Date, default: null },
  untilDate: { type: Date, default: null },
  published: { type: Boolean, default: false },
  questions: { type: [questionSchema], default: [] },
},
{ collection: "quizzes" });
export default quizSchema;
