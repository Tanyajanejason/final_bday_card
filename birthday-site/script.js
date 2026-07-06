// ==========================================================
// CONFIG: section order (loading removed, bday added as sec 2)
// ==========================================================
const SECTION_ORDER = ['gift', 'bday', 'collage', 'quiz', 'letter', 'bye'];

// ==========================================================
// CORE NAVIGATION
// goToSection() is the single source of truth for switching
// fullscreen "pages". All buttons call this via data-goto.
// ==========================================================
function goToSection(name) {
  const sections = document.querySelectorAll('.section');
  sections.forEach((sec) => {
    sec.classList.toggle('section--active', sec.dataset.section === name);
  });

  updateNavDots(name);

  // Trigger section-specific side effects
  handleSectionEnter(name);
}

function updateNavDots(activeName) {
  document.querySelectorAll('.nav-dots__dot').forEach((dot) => {
    dot.classList.toggle('is-active', dot.dataset.goto === activeName);
  });
}

// ==========================================================
// WIRE UP ALL [data-goto] BUTTONS
// ==========================================================
function bindNavButtons() {
  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => goToSection(btn.dataset.goto));
  });
}

// ==========================================================
// SECTION 1: GIFT BOX — confetti burst then go to bday reveal
// ==========================================================
const BURST_COLORS = ['#f8cdd2', '#f4d6b9', '#fbe79f', '#dccdec', '#b8def0', '#c9dcb3', '#f4a6b3'];

function launchBurst() {
  const stage = document.getElementById('burstStage');
  stage.innerHTML = '';

  const SHAPES = ['rect', 'circle', 'strip'];
  const count  = 180; // dense enough to cover the full screen

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'burst-piece';

    // Spread across the full viewport width, start above the screen
    piece.style.left = `${Math.random() * 100}%`;
    // Stagger start heights so pieces fill the screen top-to-bottom
    piece.style.top  = `${-5 - Math.random() * 30}%`;

    // Color
    piece.style.background = BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)];

    // Shape variety
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    if (shape === 'circle') {
      const s = `${7 + Math.random() * 9}px`;
      piece.style.width        = s;
      piece.style.height       = s;
      piece.style.borderRadius = '50%';
    } else if (shape === 'strip') {
      piece.style.width        = `${3 + Math.random() * 4}px`;
      piece.style.height       = `${18 + Math.random() * 14}px`;
      piece.style.borderRadius = '2px';
    } else {
      piece.style.width        = `${9 + Math.random() * 10}px`;
      piece.style.height       = `${9 + Math.random() * 10}px`;
      piece.style.borderRadius = '3px';
    }

    // Stagger delays across a wider window so later pieces cover
    // the bottom of the screen as the section is still visible
    piece.style.animationDelay    = `${Math.random() * 0.6}s`;
    piece.style.animationDuration = `${1.4 + Math.random() * 1.4}s`;

    stage.appendChild(piece);
  }
}

function bindGiftBox() {
  const giftBox = document.getElementById('giftBox');
  giftBox.addEventListener('click', () => {
    if (giftBox.classList.contains('clicked')) return;
    giftBox.classList.add('clicked');
    launchBurst();
    // Delay transition so confetti is fully visible before moving on
    setTimeout(() => goToSection('bday'), 700);
  });
}

// ==========================================================
// SECTION 2: BIRTHDAY REVEAL — re-trigger pop animations
// each time the section becomes active (handles replay too)
// ==========================================================
function restartBdayAnimations() {
  // Force-reflow trick: remove the class, let browser breathe, re-add it.
  // This re-triggers the CSS @keyframes on .bday-layer elements.
  document.querySelectorAll('#section-bday .bday-layer').forEach((layer) => {
    layer.classList.remove('bday-layer--animate');
    // eslint-disable-next-line no-unused-expressions
    layer.offsetWidth; // trigger reflow
    layer.classList.add('bday-layer--animate');
  });
}

// ==========================================================
// SECTION 4: PRANK YES/NO QUIZ
// ──────────────────────────────────────────────────────────
// The "No" button listens for mousemove/touch proximity and
// slides away smoothly using CSS transform (no layout shift).
// After MAX_ESCAPES attempts the finale panel replaces it.
// ==========================================================

const MAX_ESCAPES = 7;

const ESCAPE_MESSAGES = [
  "oopsies",
  "Nice try",
  "Seriously?",
  "not happening bestie",
  "Stop chasing me 😭",
  "oopsies",
  "Stop chasing me 😭",
];

function bindQuiz() {
  const stage    = document.getElementById('quizStage');
  const noBtn    = document.getElementById('quizNo');
  const yesBtn   = document.getElementById('quizYes');
  const message  = document.getElementById('quizMessage');
  const finale   = document.getElementById('quizFinale');

  let escapes    = 0;
  let escaped    = false; // debounce flag per proximity event

  // ── Position the No button via transform so it stays in flow ──
  // We track a virtual (tx, ty) offset from its natural centre.
  let tx = 0, ty = 0;

  function setNoPosition(x, y) {
    tx = x; ty = y;
    noBtn.style.transform = `translate(${x}px, ${y}px)`;
  }

  function showMessage(idx) {
    message.textContent = ESCAPE_MESSAGES[Math.min(idx, ESCAPE_MESSAGES.length - 1)];
    message.classList.remove('quiz-message--pop');
    // Force reflow to restart animation
    void message.offsetWidth;
    message.classList.add('quiz-message--pop');
  }

  function triggerEscape(cursorX, cursorY) {
    if (escaped) return;
    escaped = true;

    escapes++;

    if (escapes >= MAX_ESCAPES) {
      // ── Finale: hide buttons, show final panel ──
      showFinale();
      return;
    }

    showMessage(escapes - 1);

    // ── Calculate flee direction: opposite of cursor ──
    const rect   = noBtn.getBoundingClientRect();
    const btnCX  = rect.left + rect.width  / 2;
    const btnCY  = rect.top  + rect.height / 2;

    // Vector from cursor to button centre (flee direction)
    const dx = btnCX - cursorX;
    const dy = btnCY - cursorY;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    // Flee distance — larger = more dramatic escape across the stage
    const flee = 220;
    let newTx = tx + (dx / dist) * flee;
    let newTy = ty + (dy / dist) * flee;

    // Clamp so No stays inside stage bounds
    const stageRect = stage.getBoundingClientRect();
    const maxX = (stageRect.width  - rect.width)  / 2;
    const maxY = (stageRect.height - rect.height) / 2;
    newTx = Math.max(-maxX, Math.min(maxX, newTx));
    newTy = Math.max(-maxY, Math.min(maxY, newTy));

    // If No would land on top of Yes (roughly the centre column),
    // nudge it horizontally to the opposite side instead
    const yesRect = yesBtn.getBoundingClientRect();
    const stageLeft = stageRect.left;
    const noNewCX = stageRect.left + stageRect.width / 2 + newTx;
    const yesLeft  = yesRect.left - stageLeft;
    const yesRight = yesRect.right - stageLeft;
    const noNewLeft = stageRect.width / 2 + newTx - rect.width / 2;
    const noNewRight = noNewLeft + rect.width;
    // Overlap check: push No left or right if it overlaps Yes horizontally
    if (noNewLeft < yesRight && noNewRight > yesLeft) {
      // push to whichever side has more room
      const roomLeft  = yesLeft - rect.width;
      const roomRight = yesRight;
      if (Math.abs(roomLeft) < Math.abs(stageRect.width - roomRight)) {
        newTx = roomLeft - stageRect.width / 2 + rect.width / 2;
      } else {
        newTx = roomRight - stageRect.width / 2 + rect.width / 2;
      }
      newTx = Math.max(-maxX, Math.min(maxX, newTx));
    }

    // Smooth via CSS transition (added/removed around the move)
    noBtn.style.transition = 'transform 0.35s cubic-bezier(0.25, 1.4, 0.5, 1)';
    setNoPosition(newTx, newTy);

    // Reset debounce after animation settles
    setTimeout(() => {
      escaped = false;
      noBtn.style.transition = 'transform 0.15s ease';
    }, 400);
  }

  function showFinale() {
    // Animate the buttons out
    stage.style.transition   = 'opacity 0.4s ease, transform 0.4s ease';
    stage.style.opacity      = '0';
    stage.style.transform    = 'scale(0.85)';
    message.style.transition = 'opacity 0.3s ease';
    message.style.opacity    = '0';

    setTimeout(() => {
      stage.hidden  = true;
      message.hidden = true;
      finale.hidden = false;
      // Pop the finale in
      finale.classList.add('quiz-finale--visible');
    }, 420);
  }

  // ── Proximity detection on mousemove ──
  // Trigger when cursor is within TRIGGER_RADIUS px of button centre
  const TRIGGER_RADIUS = 120; // wider trigger = No escapes before you even reach it

  stage.addEventListener('mousemove', (e) => {
    if (escapes >= MAX_ESCAPES) return;
    const rect  = noBtn.getBoundingClientRect();
    const btnCX = rect.left + rect.width  / 2;
    const btnCY = rect.top  + rect.height / 2;
    const dx    = e.clientX - btnCX;
    const dy    = e.clientY - btnCY;
    if (Math.sqrt(dx * dx + dy * dy) < TRIGGER_RADIUS) {
      triggerEscape(e.clientX, e.clientY);
    }
  });

  // ── Touch: flee on touchstart ──
  noBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    triggerEscape(t.clientX, t.clientY);
  }, { passive: false });

  // ── Yes always goes to next page ──
  yesBtn.addEventListener('click', () => goToSection('letter'));

  // ── Finale buttons ──
  finale.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => goToSection(btn.dataset.goto));
  });

  // ── Reset when section is re-entered ──
  window._resetQuiz = function() {
    escapes  = 0;
    escaped  = false;
    tx = 0; ty = 0;
    noBtn.style.transform  = '';
    noBtn.style.transition = '';
    message.textContent    = '\u00a0';
    message.classList.remove('quiz-message--pop');
    message.style.opacity  = '';
    message.hidden         = false;
    stage.hidden           = false;
    stage.style.opacity    = '';
    stage.style.transform  = '';
    finale.hidden          = true;
    finale.classList.remove('quiz-finale--visible');
  };
}

// ==========================================================
// SECTION ENTER HANDLER — central dispatcher for side effects
// ==========================================================
function handleSectionEnter(name) {
  if (name === 'gift') {
    document.getElementById('giftBox').classList.remove('clicked');
    document.getElementById('burstStage').innerHTML = '';
  }
  if (name === 'bday') {
    setTimeout(restartBdayAnimations, 80);
  }
  if (name === 'collage') {
    // Re-trigger every individual element's animation on each visit
    const stage = document.getElementById('collageStage');
    stage.classList.remove('collage--play');
    void stage.offsetWidth; // force reflow so keyframes restart
    stage.classList.add('collage--play');
  }
  if (name === 'quiz') {
    if (typeof window._resetQuiz === 'function') window._resetQuiz();
  }
}

// ==========================================================
// INIT
// ==========================================================
document.addEventListener('DOMContentLoaded', () => {
  bindNavButtons();
  bindGiftBox();
  bindQuiz();
  updateNavDots('gift');
});
