/* ============================================================
   ONLINE DIGITAL MADRASA – QUIZ ENGINE
   ============================================================ */

// ---------- SUBJECT REGISTRY ----------
const SUBJECTS = [
  { id: 'fiqh',    name: 'Fiqh',    icon: '🕌', desc: 'Ahkaam, Nisqara, Zakat, Sawm & more' },
  { id: 'tajweed', name: 'Tajweed', icon: '📖', desc: 'Makharij, Ghunna, Shamsiyya & Qamariyya' },
  { id: 'duroos',  name: 'Duroos',  icon: '🌟', desc: 'Ikhlas, Taqwa, Qabru, Family Ties' },
  { id: 'lisan',   name: 'Lisan',   icon: '🗣️', desc: 'Arabic Vocabulary, Grammar & Quran' },
  { id: 'tareekh', name: 'Tareekh', icon: '🏛️', desc: 'Badr, Uhud, Fathu Makkah & Wada' }
];

// ---------- STATE ----------
let currentSubject = null;
let currentQuestions = [];
let currentIndex = 0;
let score = 0;
let answered = false;
let timerInterval = null;
let secondsElapsed = 0;

// ---------- DOM SHORTCUTS ----------
const $ = (id) => document.getElementById(id);
const screens = {
  home:   $('home-screen'),
  quiz:   $('quiz-screen'),
  result: $('result-screen')
};

// ---------- INIT ----------
document.addEventListener('DOMContentLoaded', init);

function init() {
  renderSubjectCards();
  updateHomeStats();
  bindEvents();
}

function bindEvents() {
  $('back-btn').addEventListener('click', () => confirmExit());
  $('next-btn').addEventListener('click', goNext);
  $('skip-btn').addEventListener('click', skipQuestion);
  $('retry-btn').addEventListener('click', () => startQuiz(currentSubject));
  $('home-btn').addEventListener('click', () => showScreen('home'));
}

// ---------- HOME ----------
function renderSubjectCards() {
  const container = $('subject-cards');
  container.innerHTML = '';

  SUBJECTS.forEach(sub => {
    const bank = getBank(sub.id);
    const count = bank ? bank.length : 0;
    const card = document.createElement('div');
    card.className = 'subject-card';
    card.innerHTML = `
      <span class="icon">${sub.icon}</span>
      <h3>${sub.name}</h3>
      <p>${sub.desc}</p>
      <div class="card-footer">
        <span class="badge">${count} Questions</span>
        <span>Start →</span>
      </div>
    `;
    card.addEventListener('click', () => startQuiz(sub.id));
    container.appendChild(card);
  });
}

function updateHomeStats() {
  let total = 0;
  SUBJECTS.forEach(s => {
    const b = getBank(s.id);
    if (b) total += b.length;
  });
  $('total-subjects').textContent = SUBJECTS.length;
  $('total-questions').textContent = total;

  const best = localStorage.getItem('madrasa_best_score');
  $('best-score').textContent = best ? best + '%' : '–';
}

// ---------- QUESTION BANK LOADER ----------
function getBank(subjectId) {
  // Each data file defines: window.QUESTION_BANKS = window.QUESTION_BANKS || {};
  // and populates QUESTION_BANKS[subjectId] = [...]
  if (window.QUESTION_BANKS && window.QUESTION_BANKS[subjectId]) {
    return window.QUESTION_BANKS[subjectId];
  }
  return [];
}

// ---------- QUIZ FLOW ----------
function startQuiz(subjectId) {
  currentSubject = subjectId;
  const bank = getBank(subjectId);

  if (!bank || bank.length === 0) {
    alert('No questions available for this subject yet.');
    return;
  }

  // Shuffle questions
  currentQuestions = shuffle([...bank]);
  currentIndex = 0;
  score = 0;
  answered = false;
  secondsElapsed = 0;

  $('quiz-subject-name').textContent = SUBJECTS.find(s => s.id === subjectId).name;
  showScreen('quiz');
  startTimer();
  renderQuestion();
}

function renderQuestion() {
  answered = false;
  $('next-btn').disabled = true;
  $('next-btn').textContent = 'Next →';
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';

  const q = currentQuestions[currentIndex];

  // Progress
  $('quiz-progress').textContent = `${currentIndex + 1} / ${currentQuestions.length}`;
  const pct = ((currentIndex) / currentQuestions.length) * 100;
  $('progress-fill').style.width = pct + '%';

  // Topic badge
  $('topic-badge').textContent = q.topic || 'General';

  // Question text
  $('question-text').textContent = q.question;

  // Options
  const optsContainer = $('options');
  optsContainer.innerHTML = '';
  const letters = ['A', 'B', 'C', 'D', 'E'];

  q.options.forEach((opt, i) => {
    const div = document.createElement('div');
    div.className = 'option';
    div.innerHTML = `
      <span class="opt-letter">${letters[i]}</span>
      <span class="opt-text">${opt}</span>
    `;
    div.addEventListener('click', () => selectOption(i, div));
    optsContainer.appendChild(div);
  });
}

function selectOption(index, el) {
  if (answered) return;
  answered = true;

  const q = currentQuestions[currentIndex];
  const correctIndex = q.answer;
  const allOptions = document.querySelectorAll('.option');

  allOptions.forEach((o, i) => {
    o.classList.add('disabled');
    if (i === correctIndex) o.classList.add('correct');
    if (i === index && i !== correctIndex) o.classList.add('wrong');
  });

  const feedback = $('feedback');
  if (index === correctIndex) {
    score++;
    feedback.textContent = '✅ Correct!';
    feedback.className = 'feedback ok';
  } else {
    feedback.textContent = `❌ Wrong. Correct answer: ${q.options[correctIndex]}`;
    feedback.className = 'feedback bad';
  }

  $('next-btn').disabled = false;
}

function goNext() {
  if (!answered) return;

  currentIndex++;
  if (currentIndex >= currentQuestions.length) {
    finishQuiz();
  } else {
    renderQuestion();
  }
}

function skipQuestion() {
  if (!answered) {
    answered = true;
    document.querySelectorAll('.option').forEach(o => o.classList.add('disabled'));
  }
  goNext();
}

function confirmExit() {
  if (confirm('Leave the quiz? Your progress will be lost.')) {
    stopTimer();
    showScreen('home');
  }
}

// ---------- RESULT ----------
function finishQuiz() {
  stopTimer();

  const total = currentQuestions.length;
  const pct = Math.round((score / total) * 100);

  $('result-percent').textContent = pct + '%';
  $('r-correct').textContent = score;
  $('r-wrong').textContent = total - score;
  $('r-total').textContent = total;

  // Conic gradient ring
  const ring = $('result-circle');
  const deg = (pct / 100) * 360;
  ring.style.background = `conic-gradient(var(--primary) ${deg}deg, #e2ebe8 ${deg}deg)`;

  // Message
  let msg = '';
  if (pct === 100) msg = '🌟 Perfect score! MashaAllah!';
  else if (pct >= 80) msg = '🎉 Excellent work! Keep it up!';
  else if (pct >= 60) msg = '👍 Good effort. Review and try again.';
  else if (pct >= 40) msg = '📚 Keep studying. You can do better!';
  else msg = '💪 Don\'t give up. Practice makes perfect!';
  $('result-message').textContent = msg;

  // Save best score
  const key = 'madrasa_best_' + currentSubject;
  const prev = parseInt(localStorage.getItem(key) || '0', 10);
  if (pct > prev) localStorage.setItem(key, pct);

  const overallBest = parseInt(localStorage.getItem('madrasa_best_score') || '0', 10);
  if (pct > overallBest) localStorage.setItem('madrasa_best_score', pct);

  showScreen('result');
}

// ---------- TIMER ----------
function startTimer() {
  stopTimer();
  secondsElapsed = 0;
  $('quiz-timer').textContent = '00:00';
  timerInterval = setInterval(() => {
    secondsElapsed++;
    const m = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
    const s = String(secondsElapsed % 60).padStart(2, '0');
    $('quiz-timer').textContent = `${m}:${s}`;
  }, 1000);
}
function stopTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}

// ---------- HELPERS ----------
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
