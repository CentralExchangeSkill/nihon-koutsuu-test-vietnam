const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxMrrYcHl1g3qUoK8_0FDMhnjDbeuHc4NZZ-PgTzSSzp4bVgibjEzsVt8PP1QwspUVv/exec";

const startScreen = document.getElementById("startScreen");
const quizScreen = document.getElementById("quizScreen");
const resultScreen = document.getElementById("resultScreen");

const userNameInput = document.getElementById("userName");
const startBtn = document.getElementById("startBtn");

const progressText = document.getElementById("progressText");
const userLabel = document.getElementById("userLabel");
const questionImage = document.getElementById("questionImage");
const questionTextJa = document.getElementById("questionTextJa");
const questionTextEn = document.getElementById("questionTextEn");
const questionTextIna = document.getElementById("questionTextIna");
const trueBtn = document.getElementById("trueBtn");
const falseBtn = document.getElementById("falseBtn");

const resultName = document.getElementById("resultName");
const scoreText = document.getElementById("scoreText");
const passStatus = document.getElementById("passStatus");
const resultDetail = document.getElementById("resultDetail");
const submitStatus = document.getElementById("submitStatus");
const restartBtn = document.getElementById("restartBtn");

const testModeButtons = document.querySelectorAll(".test-mode-btn");
const testModeError = document.getElementById("testModeError");

let selectedTestMode = "";
let currentQuestionSource = [];
let allQuestions = [];
let selectedQuestions = [];
let currentIndex = 0;
let score = 0;
let userName = "";
let userAnswers = [];

async function loadJsonFile(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to load ${path}`);
  }
  return await response.json();
}

function getTestConfig(mode) {
  const configs = {
    random10: {
      file: "./data/allquestion.json",
      questionCount: 10,
      passingScore: 9,
      random: true,
      label: "10 Pertanyaan Acak"
    },
    random50: {
      file: "./data/allquestion.json",
      questionCount: 50,
      passingScore: 45,
      random: true,
      label: "50 Pertanyaan Acak"
    },
    test1: {
      file: "./data/50q_1.json",
      questionCount: 50,
      passingScore: 45,
      random: false,
      label: "Tes 1. 50 Pertanyaan."
    },
    test2: {
      file: "./data/50q_2.json",
      questionCount: 50,
      passingScore: 45,
      random: false,
      label: "Tes 2. 50 Pertanyaan."
    },
    test3: {
      file: "./data/50q_3.json",
      questionCount: 50,
      passingScore: 45,
      random: false,
      label: "Tes 3. 50 Pertanyaan."
    },
    test4: {
      file: "./data/50q_4.json",
      questionCount: 50,
      passingScore: 45,
      random: false,
      label: "Tes 4. 50 Pertanyaan."
    },
    test5: {
      file: "./data/50q_5.json",
      questionCount: 50,
      passingScore: 45,
      random: false,
      label: "Tes 5. 50 Pertanyaan."
    }
  };

  return configs[mode] || null;
}

function shuffleArray(array) {
  const copied = [...array];
  for (let i = copied.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copied[i], copied[j]] = [copied[j], copied[i]];
  }
  return copied;
}

async function startQuiz() {
  userName = userNameInput.value.trim();

  if (!userName) {
    alert("Isi dulu nama anda.");
    return;
  }

  if (!selectedTestMode) {
    testModeError.classList.remove("hidden");
    return;
  }

  try {
    const config = getTestConfig(selectedTestMode);

    if (!config) {
      alert("Terdapat kesalahan saat pilih mode.");
      return;
    }

    currentQuestionSource = await loadJsonFile(config.file);

    if (currentQuestionSource.length < config.questionCount) {
      alert(`Database harus berisi minimal ${config.questionCount} pertanyaan.`);
      return;
    }

    selectedQuestions = shuffleArray(currentQuestionSource).slice(0, config.questionCount);

    currentIndex = 0;
    score = 0;
    userAnswers = [];

    startScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");
    quizScreen.classList.remove("hidden");

    renderQuestion();
  } catch (error) {
    alert("Gagal mengambil data.");
    console.error(error);
  }
}

function renderQuestion() {
  const q = selectedQuestions[currentIndex];

  progressText.textContent = `Pertanyaan ${currentIndex + 1} / ${selectedQuestions.length}`;
  userLabel.textContent = `Nama: ${userName}`;

  if (q.image && q.image !== "assets/signs/nopict.png") {
    questionImage.src = q.image;
    questionImage.classList.remove("hidden");
  } else {
    questionImage.classList.add("hidden");
  }
  
  questionTextJa.textContent = q.question_ja || "";
  questionTextEn.textContent = q.question_en || "";
  questionTextIna.textContent = q.question_ina || "";
}

function handleAnswer(userAnswer) {
  const currentQuestion = selectedQuestions[currentIndex];
  const isCorrect = userAnswer === currentQuestion.answer;

  if (isCorrect) score++;

    userAnswers.push({
      questionId: currentQuestion.id,
      questionJa: currentQuestion.question_ja,
      questionEn: currentQuestion.question_en,
      questionIna: currentQuestion.question_ina,
      image: currentQuestion.image,
      correctAnswer: currentQuestion.answer,
      correctExplanationJa: currentQuestion.correct_explanation_ja,
      correctExplanationEn: currentQuestion.correct_explanation_en,
      correctExplanationIna: currentQuestion.correct_explanation_ina,
      userAnswer: userAnswer,
      isCorrect: isCorrect
    });

  currentIndex++;

  if (currentIndex < selectedQuestions.length) {
    renderQuestion();
  } else {
    showResult();
  }
}

async function sendResultToGoogleSheet() {
  const wrongAnswersOnlyJa = userAnswers
    .filter(item => !item.isCorrect)
    .map(item => ({
      questionId: item.questionId,
      questionJa: item.questionJa || "",
      correctAnswer: item.correctAnswer,
      userAnswer: item.userAnswer,
      correctExplanationJa: item.correctExplanationJa || ""
    }));

  const currentConfig = getTestConfig(selectedTestMode);
  const passingScore = currentConfig ? currentConfig.passingScore : 0;

  const payload = {
    name: userName,
    testMode: currentConfig ? currentConfig.label : selectedTestMode,

    // Saat ini belum ada soal extra
    regularPoints: score,
    extraPoints: 0,
    totalPoints: score,

    passOrFailure: score >= passingScore
      ? "合格 (Lulus)"
      : "不合格 (Gagal)",

    wrongAnswers: wrongAnswersOnlyJa,
    extraAnswers: []
  };

  try {
    submitStatus.textContent = "Sedang menyimpan...";
    submitStatus.className =
      "text-center text-sm mb-4 text-slate-500";

    const response = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.success) {
      submitStatus.textContent = "Berhasil disimpan.";
      submitStatus.className =
        "text-center text-sm mb-4 text-green-600";
    } else {
      submitStatus.textContent =
        "Gagal disimpan: " + result.message;

      submitStatus.className =
        "text-center text-sm mb-4 text-red-600";
    }
  } catch (error) {
    submitStatus.textContent = "Terdapat error.";
    submitStatus.className =
      "text-center text-sm mb-4 text-red-600";

    console.error("Gagal mengirim hasil:", error);
  }
}

function showResult() {
  quizScreen.classList.add("hidden");
  resultScreen.classList.remove("hidden");

  resultName.textContent = `Nama: ${userName}`;
  scoreText.textContent = `${score} / ${selectedQuestions.length}`;

  const passingScore = getPassingScoreByMode(selectedTestMode);
  const currentConfig = getTestConfig(selectedTestMode);

  if (score >= passingScore) {
    passStatus.textContent = `合格 (Lulus) || Skor Minimal: ${passingScore}/${selectedQuestions.length}`;
    passStatus.className = "text-center text-2xl font-bold mb-6 text-green-600";
  } else {
    passStatus.textContent = `不合格 (Gagal) || Skor Minimal: ${passingScore}/${selectedQuestions.length}`;
    passStatus.className = "text-center text-2xl font-bold mb-6 text-red-600";
  }

  resultDetail.innerHTML = userAnswers.map((item, index) => {
  return `
    <div class="border border-slate-200 rounded-xl p-4 bg-slate-50">
      <p class="font-semibold text-slate-800 mb-3">Pertanyaan ${index + 1}</p>

      ${item.image && item.image !== "assets/signs/nopict.png" ? `
        <img
          src="${item.image}"
          alt="Gambar ${index + 1}"
          class="w-full max-h-56 object-contain bg-white rounded-xl border border-slate-200 mb-4"
        />
      ` : ""}

      <div class="space-y-2 mb-3">
        <p class="text-slate-800 font-semibold">${item.questionJa || ""}</p>
        <p class="text-slate-600">${item.questionEn || ""}</p>
        <p class="text-slate-700">${item.questionIna || ""}</p>
      </div>

      <p class="${item.isCorrect ? 'text-green-600' : 'text-red-600'} font-medium mb-1">
        Jawaban Anda: ${item.userAnswer ? "True" : "False"}
      </p>

      <p class="text-slate-700 font-medium mb-3">
        Jawaban Benar: ${item.correctAnswer ? "True" : "False"}
      </p>

      <div class="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
        <p class="text-slate-800 font-medium">${item.correctExplanationJa || ""}</p>
        <p class="text-slate-600 text-sm">${item.correctExplanationEn || ""}</p>
        <p class="text-slate-700 text-sm">${item.correctExplanationIna || ""}</p>
      </div>
    </div>
  `;
}).join(""); 

  sendResultToGoogleSheet();
}

startBtn.addEventListener("click", startQuiz);
trueBtn.addEventListener("click", () => handleAnswer(true));
falseBtn.addEventListener("click", () => handleAnswer(false));

restartBtn.addEventListener("click", () => {
  resultScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
  userNameInput.value = "";
  submitStatus.textContent = "";
  passStatus.textContent = "";
  selectedTestMode = "";
  testModeError.classList.add("hidden");
  testModeButtons.forEach(btn => btn.classList.remove("active"));
});

(function init() {
  console.log("App initialized.");
})();

testModeButtons.forEach(button => {
  button.addEventListener("click", () => {
    testModeButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");

    selectedTestMode = button.dataset.mode;
    testModeError.classList.add("hidden");
  });
});

function getPassingScoreByMode(mode) {
  const config = getTestConfig(mode);
  return config ? config.passingScore : 0;
}