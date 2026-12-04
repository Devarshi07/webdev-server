export const isFaculty = (user) => Boolean(user) && user.role === "FACULTY";

export const totalPoints = (quiz) =>
  (quiz.questions ?? []).reduce(
    (sum, question) => sum + (Number(question.points) || 0),
    0,
  );

export const withSummary = (quiz) => ({
  ...quiz,
  points: totalPoints(quiz),
  questionCount: (quiz.questions ?? []).length,
});

// Students get the quiz without the correct answers or the access code.
export const forStudent = (quiz) => {
  const { accessCode, questions = [], ...rest } = withSummary(quiz);
  return {
    ...rest,
    accessCodeRequired: Boolean(accessCode),
    questions: questions.map(
      ({ correctAnswer, possibleAnswers, choices = [], ...question }) => ({
        ...question,
        choices: choices.map(({ correct, ...choice }) => choice),
      }),
    ),
  };
};

export const maxAttempts = (quiz) =>
  quiz.multipleAttempts ? Math.max(1, Number(quiz.howManyAttempts) || 1) : 1;

// Returns what is wrong with the order of the quiz dates, or "" if nothing.
export const dateProblem = (quiz) => {
  const due = quiz.dueDate ? new Date(quiz.dueDate) : null;
  const from = quiz.availableDate ? new Date(quiz.availableDate) : null;
  const until = quiz.untilDate ? new Date(quiz.untilDate) : null;
  if (from && until && from >= until) {
    return "Available from must be before Until.";
  }
  if (due && from && due < from) {
    return "The Due date can't be before Available from.";
  }
  if (due && until && due > until) {
    return "The Due date can't be after Until.";
  }
  return "";
};

export const availability = (quiz, now = new Date()) => {
  if (quiz.availableDate && now < new Date(quiz.availableDate)) {
    return "NOT_AVAILABLE_YET";
  }
  if (quiz.untilDate && now > new Date(quiz.untilDate)) return "CLOSED";
  return "AVAILABLE";
};

const normalize = (text) => String(text).trim().toLowerCase();

export const gradeAnswer = (question, answer) => {
  if (answer === undefined || answer === null || answer === "") return false;
  if (question.type === "TRUE_FALSE") return answer === question.correctAnswer;
  if (question.type === "FILL_IN_BLANK") {
    return (question.possibleAnswers ?? []).some(
      (possible) => normalize(possible) === normalize(answer),
    );
  }
  return (question.choices ?? []).some(
    (choice) => choice.correct && choice._id === answer,
  );
};

export const gradeAttempt = (quiz, answers = {}) => {
  const graded = (quiz.questions ?? []).map((question) => {
    const answer = answers[question._id] ?? null;
    const correct = gradeAnswer(question, answer);
    return {
      question: question._id,
      answer,
      correct,
      pointsEarned: correct ? Number(question.points) || 0 : 0,
    };
  });
  return {
    answers: graded,
    score: graded.reduce((sum, answer) => sum + answer.pointsEarned, 0),
    totalPoints: totalPoints(quiz),
  };
};

const correctAnswerFor = (question) => {
  if (question.type === "TRUE_FALSE") return question.correctAnswer;
  if (question.type === "FILL_IN_BLANK") return question.possibleAnswers ?? [];
  return (question.choices ?? []).find((choice) => choice.correct)?._id ?? null;
};

export const canSeeCorrectAnswers = (quiz, user, now = new Date()) => {
  if (isFaculty(user)) return true;
  if (quiz.showCorrectAnswers === "IMMEDIATELY") return true;
  if (quiz.showCorrectAnswers === "AFTER_DUE_DATE") {
    return Boolean(quiz.dueDate) && now > new Date(quiz.dueDate);
  }
  return false;
};

export const withCorrectAnswers = (attempt, quiz, reveal) => ({
  ...attempt,
  showCorrectAnswers: reveal,
  correctAnswers: reveal
    ? Object.fromEntries(
        (quiz.questions ?? []).map((question) => [
          question._id,
          correctAnswerFor(question),
        ]),
      )
    : {},
});
