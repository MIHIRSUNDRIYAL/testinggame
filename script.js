// ================== BASIC PAGE SETUP ==================




const yearEl = document.getElementById("year");
const yearFooterEl = document.getElementById("year-footer");
const now = new Date();
if (yearEl) yearEl.textContent = now.getFullYear();
if (yearFooterEl) yearFooterEl.textContent = now.getFullYear();




const pageWrapper = document.querySelector(".page-wrapper");




// ================== MODAL MANAGEMENT ==================




const modalFlappy = document.getElementById("modal-flappy");
const modalMines = document.getElementById("modal-mines");
const modalTable = document.getElementById("modal-table");
const modalPacman = document.getElementById("modal-pacman");
const modalTetris = document.getElementById("modal-tetris");




let flappyVisible = false;
let minesVisible = false;
let tableVisible = false;
let pacmanVisible = false;
let tetrisVisible = false;




function blurPage(on) {
    if (!pageWrapper) return;
  
    if (on) {
      pageWrapper.classList.add("blurred");
      document.body.classList.add("modal-open");   // lock scroll
    } else {
      pageWrapper.classList.remove("blurred");
      document.body.classList.remove("modal-open"); // unlock scroll
    }
  }
  




function anyModalOpen() {
  return (
    flappyVisible ||
    minesVisible ||
    tableVisible ||
    pacmanVisible ||
    tetrisVisible
  );
}




function openModal(modalName) {
  if (modalName === "flappy" && modalFlappy) {
    modalFlappy.classList.remove("hidden");
    flappyVisible = true;
    fb_resetGame();
  }
  if (modalName === "mines" && modalMines) {
    modalMines.classList.remove("hidden");
    minesVisible = true;
    ms_makeBoard();
  }
  if (modalName === "table" && modalTable) {
    modalTable.classList.remove("hidden");
    tableVisible = true;
    // table tennis runs continuously; just reset scores
    tt_resetGame();
  }
  if (modalName === "pacman" && modalPacman) {
    modalPacman.classList.remove("hidden");
    pacmanVisible = true;
    pm_resetGame();
    if (pm_monsterTimer) {
      clearInterval(pm_monsterTimer);
    }
    pm_monsterTimer = setInterval(() => {
      if (!pacmanVisible || pm_gameOver) return;
      pm_moveMonster();
    }, 500);
  }
  if (modalName === "tetris" && modalTetris) {
    modalTetris.classList.remove("hidden");
    tetrisVisible = true;
    tz_resetGame();
    tz_startLoop();
  }




  blurPage(true);
}




function closeModal(modalName) {
  if (modalName === "flappy" && modalFlappy) {
    modalFlappy.classList.add("hidden");
    flappyVisible = false;
    fb_setRunning(false);
  }
  if (modalName === "mines" && modalMines) {
    modalMines.classList.add("hidden");
    minesVisible = false;
  }
  if (modalName === "table" && modalTable) {
    modalTable.classList.add("hidden");
    tableVisible = false;
  }
  if (modalName === "pacman" && modalPacman) {
    modalPacman.classList.add("hidden");
    pacmanVisible = false;
    if (pm_monsterTimer) {
      clearInterval(pm_monsterTimer);
      pm_monsterTimer = null;
    }
  }
  if (modalName === "tetris" && modalTetris) {
    modalTetris.classList.add("hidden");
    tetrisVisible = false;
    tz_stopLoop();
  }




  if (!anyModalOpen()) {
    blurPage(false);
  }
}




function closeAllModals() {
  closeModal("flappy");
  closeModal("mines");
  closeModal("table");
  closeModal("pacman");
  closeModal("tetris");
}




// Open from cards / buttons
document.querySelectorAll("[data-game]").forEach((el) => {
  el.addEventListener("click", () => {
    const game = el.getAttribute("data-game");
    if (
      [
        "flappy",
        "mines",
        "table",
        "pacman",
        "tetris",
      ].includes(game)
    ) {
      openModal(game);
    }
  });
});




// Close from backdrop / close button
document.querySelectorAll("[data-close]").forEach((el) => {
  el.addEventListener("click", () => {
    const m = el.getAttribute("data-close");
    closeModal(m);
  });
});




// ESC closes current modal(s)
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && anyModalOpen()) {
    closeAllModals();
  }
});




// ================== FLAPPY RETRO ==================




const fb_container = document.getElementById("fb-game-container");
const fb_bird = document.getElementById("fb-bird");
const fb_scoreEl = document.getElementById("fb-score");
const fb_messageEl = document.getElementById("fb-message");




let fb_birdY = 0;
let fb_velocity = 0;
let fb_gravity = 0.5;
let fb_lift = -8;
let fb_running = false;
let fb_gameOver = false;
let fb_pipes = [];
let fb_lastTime = 0;
let fb_pipeTimerMs = 0;
let fb_score = 0;




function fb_setRunning(running) {
  fb_running = running;
}




function fb_resetGame(showIntro = true) {
  if (!fb_container || !fb_bird) return;
  const rect = fb_container.getBoundingClientRect();
  fb_birdY = rect.height / 2;
  fb_velocity = 0;


  fb_pipes.forEach((p) => {
    if (p.topEl.parentNode) p.topEl.parentNode.removeChild(p.topEl);
    if (p.bottomEl.parentNode) p.bottomEl.parentNode.removeChild(p.bottomEl);
  });
  fb_pipes = [];
  fb_pipeTimerMs = 0;
  fb_score = 0;
  fb_gameOver = false;


  if (fb_scoreEl) fb_scoreEl.textContent = "0";


  if (fb_messageEl) {
    fb_messageEl.textContent = showIntro
      ? "Click or press Space to start. Don’t hit the pipes or the ground."
      : "";
  }


  fb_setRunning(false);
}




function fb_spawnPipe() {
  if (!fb_container) return;
  const rect = fb_container.getBoundingClientRect();
  const gap = 150; // bigger gaps
  const minTop = 40;
  const maxTop = rect.height - gap - 40;
  const topHeight = minTop + Math.random() * (maxTop - minTop);
  const bottomY = topHeight + gap;




  const topEl = document.createElement("div");
  topEl.className = "fb-pipe top";
  topEl.style.left = rect.width + "px";
  topEl.style.top = "0px";
  topEl.style.height = topHeight + "px";




  const bottomEl = document.createElement("div");
  bottomEl.className = "fb-pipe bottom";
  bottomEl.style.left = rect.width + "px";
  bottomEl.style.top = bottomY + "px";
  bottomEl.style.height = rect.height - bottomY + "px";




  fb_container.appendChild(topEl);
  fb_container.appendChild(bottomEl);




  fb_pipes.push({ x: rect.width, topEl, bottomEl, passed: false });
}




function fb_update(dt) {
  if (!flappyVisible || !fb_container || !fb_bird) return;
  const rect = fb_container.getBoundingClientRect();




  if (!fb_running || fb_gameOver) return;




  fb_velocity += fb_gravity * dt;
  fb_birdY += fb_velocity * dt;




  // ground / ceiling
  const birdHeight = fb_bird.offsetHeight || 18;
  if (fb_birdY < birdHeight / 2) {
    fb_birdY = birdHeight / 2;
    fb_velocity = 0;
  }
  if (fb_birdY > rect.height - birdHeight / 2) {
    fb_birdY = rect.height - birdHeight / 2;
    fb_gameOver = true;
    if (fb_messageEl) fb_messageEl.textContent = "Game Over – Click or Space to restart";
    return;
  }




  fb_bird.style.top = fb_birdY + "px";




  // pipes
  fb_pipeTimerMs += dt * 16.67;
  if (fb_pipeTimerMs > 1400) {
    fb_spawnPipe();
    fb_pipeTimerMs = 0;
  }




  const birdX = fb_bird.offsetLeft + fb_bird.offsetWidth / 2;
  const birdY = fb_birdY;
  const birdR = birdHeight / 2;




  fb_pipes.forEach((pipe) => {
    pipe.x -= 3 * dt;
    pipe.topEl.style.left = pipe.x + "px";
    pipe.bottomEl.style.left = pipe.x + "px";




    const pipeWidth = pipe.topEl.offsetWidth;
    const pipeLeft = pipe.x;
    const pipeRight = pipe.x + pipeWidth;
    const topBottom = pipe.topEl.offsetHeight;
    const bottomTop = parseFloat(pipe.bottomEl.style.top);




    // Score
    if (!pipe.passed && pipeRight < birdX) {
      pipe.passed = true;
      fb_score++;
      if (fb_scoreEl) fb_scoreEl.textContent = String(fb_score);
    }




    // Collision
    const inX = birdX + birdR > pipeLeft && birdX - birdR < pipeRight;
    const hitTop = birdY - birdR < topBottom;
    const hitBottom = birdY + birdR > bottomTop;
    if (inX && (hitTop || hitBottom)) {
      fb_gameOver = true;
      if (fb_messageEl) fb_messageEl.textContent = "Game Over – Click or Space to restart";
    }
  });




  fb_pipes = fb_pipes.filter((p) => p.x + p.topEl.offsetWidth > 0);
}




function fb_loop(timestamp) {
  const dt = (timestamp - fb_lastTime) / 16.67;
  fb_lastTime = timestamp;




  if (flappyVisible) {
    fb_update(dt);
  }




  requestAnimationFrame(fb_loop);
}
requestAnimationFrame(fb_loop);




function fb_flap() {
  if (!flappyVisible) return;


  // If game is over, reset WITHOUT intro message and immediately start
  if (fb_gameOver) {
    fb_resetGame(false);       // no "press Space to start" text
    fb_setRunning(true);
    fb_velocity = fb_lift;
    return;
  }


  // First start from idle
  if (!fb_running) {
    fb_setRunning(true);
    if (fb_messageEl) fb_messageEl.textContent = "";
  }


  // Normal flap
  fb_velocity = fb_lift;
}






if (fb_container) {
  fb_container.addEventListener("click", () => {
    fb_flap();
  });
}




document.addEventListener("keydown", (e) => {
  if (!flappyVisible) return;
  if (e.code === "Space") {
    e.preventDefault();
    fb_flap();
  }
});




// ================== MINESWEEPER ==================




const ms_boardEl = document.getElementById("ms-board");
const ms_rowsInput = document.getElementById("ms-rows");
const ms_colsInput = document.getElementById("ms-cols");
const ms_minesInput = document.getElementById("ms-mines");
const ms_newBtn = document.getElementById("ms-newBtn");
const ms_resetBtn = document.getElementById("ms-resetBtn");
const ms_statsEl = document.getElementById("ms-stats");
const ms_messageEl = document.getElementById("ms-message");




let ms_rows = 10,
  ms_cols = 10,
  ms_mines = 15;
let ms_grid = [];
let ms_gameOver = false;
let ms_flags = 0;
let ms_revealedCount = 0;




function ms_clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}




function ms_makeBoard() {
  if (!ms_boardEl) return;




  ms_rows = ms_clamp(parseInt(ms_rowsInput.value) || 10, 5, 14);
  ms_cols = ms_clamp(parseInt(ms_colsInput.value) || 10, 5, 14);
  ms_mines = ms_clamp(
    parseInt(ms_minesInput.value) || 15,
    1,
    ms_rows * ms_cols - 1
  );




  ms_boardEl.style.gridTemplateColumns = `repeat(${ms_cols}, 32px)`;
  ms_boardEl.innerHTML = "";
  ms_grid = new Array(ms_rows * ms_cols)
    .fill(null)
    .map(() => ({
      mine: false,
      revealed: false,
      flag: false,
      adj: 0,
      el: null,
    }));




  ms_gameOver = false;
  ms_flags = 0;
  ms_revealedCount = 0;
  if (ms_statsEl)
    ms_statsEl.textContent = `Mines: ${ms_mines} | Flags: ${ms_flags}`;
  if (ms_messageEl)
    ms_messageEl.textContent =
      "Right-click to place a red flag. Left-click to reveal. Reveal a mine and you lose.";




  for (let r = 0; r < ms_rows; r++) {
    for (let c = 0; c < ms_cols; c++) {
      const idx = r * ms_cols + c;
      const cell = document.createElement("div");
      cell.className = "ms-cell unrevealed";
      cell.dataset.index = String(idx);




      cell.addEventListener("click", () => {
        if (!minesVisible || ms_gameOver) return;
        ms_reveal(idx);
      });
      cell.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (!minesVisible || ms_gameOver) return;
        ms_flag(idx);
      });




      ms_boardEl.appendChild(cell);
      ms_grid[idx].el = cell;
    }
  }




  // place mines
  let placed = 0;
  while (placed < ms_mines) {
    const i = Math.floor(Math.random() * ms_grid.length);
    if (!ms_grid[i].mine) {
      ms_grid[i].mine = true;
      placed++;
    }
  }




  // adjacency
  for (let r = 0; r < ms_rows; r++) {
    for (let c = 0; c < ms_cols; c++) {
      const idx = r * ms_cols + c;
      if (ms_grid[idx].mine) continue;
      let a = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const rr = r + dr;
          const cc = c + dc;
          if (
            rr >= 0 &&
            rr < ms_rows &&
            cc >= 0 &&
            cc < ms_cols &&
            ms_grid[rr * ms_cols + cc].mine
          )
            a++;
        }
      }
      ms_grid[idx].adj = a;
    }
  }
}




function ms_reveal(i) {
  const c = ms_grid[i];
  if (!c || c.revealed || c.flag) return;
  c.revealed = true;
  ms_revealedCount++;
  const el = c.el;
  el.classList.remove("unrevealed");
  el.classList.add("revealed");




  if (c.mine) {
    el.classList.add("mine");
    el.textContent = "💣";
    ms_end(false);
    return;
  }




  if (c.adj > 0) {
    el.textContent = c.adj;
    el.classList.add("number-" + c.adj);
  } else {
    const r = Math.floor(i / ms_cols);
    const cc = i % ms_cols;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const rr = r + dr;
        const cc2 = cc + dc;
        if (rr >= 0 && rr < ms_rows && cc2 >= 0 && cc2 < ms_cols) {
          ms_reveal(rr * ms_cols + cc2);
        }
      }
    }
  }
  ms_checkWin();
}




function ms_flag(i) {
  const c = ms_grid[i];
  if (!c || c.revealed) return;
  c.flag = !c.flag;
  const el = c.el;
  if (c.flag) {
    el.classList.add("flag");
    el.textContent = "🚩";
    ms_flags++;
  } else {
    el.classList.remove("flag");
    el.textContent = "";
    ms_flags--;
  }
  if (ms_statsEl)
    ms_statsEl.textContent = `Mines: ${ms_mines} | Flags: ${ms_flags}`;
  ms_checkWin();
}




function ms_end(win) {
  ms_gameOver = true;
  for (const c of ms_grid) {
    if (c.mine) {
      c.el.classList.add("mine");
      if (!c.el.textContent) c.el.textContent = "💣";
    }
  }
  if (ms_messageEl)
    ms_messageEl.textContent = win
      ? "You win!"
      : "You hit a mine — game over.";
}




function ms_checkWin() {
  if (ms_revealedCount === ms_rows * ms_cols - ms_mines) {
    ms_end(true);
    return;
  }
  let correct = 0;
  let flagTotal = 0;
  for (const c of ms_grid) {
    if (c.flag) {
      flagTotal++;
      if (c.mine) correct++;
    }
  }
  if (flagTotal === ms_mines && correct === ms_mines) ms_end(true);
}




if (ms_newBtn) ms_newBtn.addEventListener("click", ms_makeBoard);
if (ms_resetBtn)
  ms_resetBtn.addEventListener("click", () => {
    if (!ms_grid.length) return;
    ms_gameOver = false;
    ms_flags = 0;
    ms_revealedCount = 0;
    for (const c of ms_grid) {
      c.revealed = false;
      c.flag = false;
      c.el.className = "ms-cell unrevealed";
      c.el.textContent = "";
    }
    if (ms_statsEl)
      ms_statsEl.textContent = `Mines: ${ms_mines} | Flags: ${ms_flags}`;
    if (ms_messageEl)
      ms_messageEl.textContent =
        "Right-click to place a red flag. Left-click to reveal. Reveal a mine and you lose.";
  });




// Make sure the board exists at least once initially
if (ms_boardEl) ms_makeBoard();




// ================== 2D TABLE TENNIS ==================




const tt_canvas = document.getElementById("tt-game-canvas");
const tt_ctx = tt_canvas ? tt_canvas.getContext("2d") : null;
const tt_p1ScoreEl = document.getElementById("tt-p1-score");
const tt_p2ScoreEl = document.getElementById("tt-p2-score");
const tt_restartBtn = document.getElementById("tt-restart");




let tt_p1Score = 0;
let tt_p2Score = 0;




const TT_PADDLE_WIDTH = 12;
const TT_PADDLE_HEIGHT = 80;




let tt_paddle1 = { x: 20, y: 0, speed: 5 };
let tt_paddle2 = { x: 0, y: 0, speed: 5 };




const TT_FLOOR_Y = 330;




let tt_ball = {
  x: 0,
  y: 0,
  radius: 10,
  vx: 4,
  vy: -6,
  gravity: 0.2,
  bounce: 0.92,
};




let tt_hasBounced = false;
let tt_keys = {};




function tt_resetBall() {
  if (!tt_canvas) return;
  tt_ball.x = tt_canvas.width / 2;
  tt_ball.y = 200;
  tt_ball.vx = Math.random() > 0.5 ? 4 : -4;
  tt_ball.vy = -6;
  tt_hasBounced = false;
}




function tt_resetGame() {
  tt_p1Score = 0;
  tt_p2Score = 0;
  if (tt_p1ScoreEl) tt_p1ScoreEl.textContent = "0";
  if (tt_p2ScoreEl) tt_p2ScoreEl.textContent = "0";
  tt_resetBall();
  if (tt_canvas) {
    tt_paddle1.y = tt_canvas.height / 2 - TT_PADDLE_HEIGHT / 2;
    tt_paddle2.y = tt_canvas.height / 2 - TT_PADDLE_HEIGHT / 2;
    tt_paddle2.x = tt_canvas.width - 32;
  }
}




document.addEventListener("keydown", (e) => {
  tt_keys[e.key] = true;
});




document.addEventListener("keyup", (e) => {
  tt_keys[e.key] = false;
});




if (tt_restartBtn) {
  tt_restartBtn.addEventListener("click", () => {
    tt_resetGame();
  });
}




function tt_movePaddles() {
    if (!tt_canvas) return;
  
    // Move paddles based on keys
    if (tt_keys["w"] || tt_keys["W"]) tt_paddle1.y -= tt_paddle1.speed;
    if (tt_keys["s"] || tt_keys["S"]) tt_paddle1.y += tt_paddle1.speed;
    if (tt_keys["ArrowUp"]) tt_paddle2.y -= tt_paddle2.speed;
    if (tt_keys["ArrowDown"]) tt_paddle2.y += tt_paddle2.speed;
  
    // Clamp so paddles don’t go below the table line
    const maxPaddleY = TT_FLOOR_Y - TT_PADDLE_HEIGHT;
  
    tt_paddle1.y = Math.max(0, Math.min(maxPaddleY, tt_paddle1.y));
    tt_paddle2.y = Math.max(0, Math.min(maxPaddleY, tt_paddle2.y));
  }
  




function tt_update() {
  if (!tableVisible || !tt_canvas) return;




  tt_movePaddles();




  tt_ball.x += tt_ball.vx;
  tt_ball.y += tt_ball.vy;
  tt_ball.vy += tt_ball.gravity;




  // Table bounce
  if (tt_ball.y + tt_ball.radius >= TT_FLOOR_Y) {
    tt_ball.y = TT_FLOOR_Y - tt_ball.radius;
    let bounce = Math.abs(tt_ball.vy) * tt_ball.bounce;
    if (bounce < 6) bounce = 6;
    tt_ball.vy = -bounce;
    tt_hasBounced = true;
  }




  // Left / right walls -> scoring
  if (tt_ball.x - tt_ball.radius < 0) {
    tt_p2Score++;
    if (tt_p2ScoreEl) tt_p2ScoreEl.textContent = String(tt_p2Score);
    tt_resetBall();
  }




  if (tt_ball.x + tt_ball.radius > tt_canvas.width) {
    tt_p1Score++;
    if (tt_p1ScoreEl) tt_p1ScoreEl.textContent = String(tt_p1Score);
    tt_resetBall();
  }




  // Ceiling
  if (tt_ball.y - tt_ball.radius < 0) {
    tt_ball.y = tt_ball.radius;
    tt_ball.vy *= -1;
  }




  // Paddle collisions
  function paddleHit(p) {
    return (
      tt_ball.x - tt_ball.radius < p.x + TT_PADDLE_WIDTH &&
      tt_ball.x + tt_ball.radius > p.x &&
      tt_ball.y > p.y &&
      tt_ball.y < p.y + TT_PADDLE_HEIGHT
    );
  }




  if (paddleHit(tt_paddle1)) {
    if (!tt_hasBounced) {
      tt_p2Score++;
      if (tt_p2ScoreEl) tt_p2ScoreEl.textContent = String(tt_p2Score);
      tt_resetBall();
      return;
    }
    tt_ball.vx = Math.abs(tt_ball.vx) + 0.5;
    tt_hasBounced = false;
  }




  if (paddleHit(tt_paddle2)) {
    if (!tt_hasBounced) {
      tt_p1Score++;
      if (tt_p1ScoreEl) tt_p1ScoreEl.textContent = String(tt_p1Score);
      tt_resetBall();
      return;
    }
    tt_ball.vx = -Math.abs(tt_ball.vx) - 0.5;
    tt_hasBounced = false;
  }
}




function tt_render() {
  if (!tt_canvas || !tt_ctx) return;
  tt_ctx.clearRect(0, 0, tt_canvas.width, tt_canvas.height);




  // Court background
  tt_ctx.fillStyle = "#020617";
  tt_ctx.fillRect(0, 0, tt_canvas.width, tt_canvas.height);




  // Table line
  tt_ctx.fillStyle = "#ffffff";
  tt_ctx.fillRect(0, TT_FLOOR_Y + 2, tt_canvas.width, 4);
  tt_ctx.fillRect(tt_canvas.width / 2 - 2, TT_FLOOR_Y - 80, 4, 80);




  // Paddles
  tt_ctx.fillStyle = "#22c55e";
  tt_ctx.fillRect(tt_paddle1.x, tt_paddle1.y, TT_PADDLE_WIDTH, TT_PADDLE_HEIGHT);
  tt_ctx.fillRect(tt_paddle2.x, tt_paddle2.y, TT_PADDLE_WIDTH, TT_PADDLE_HEIGHT);




  // Ball
  tt_ctx.fillStyle = "#ef4444";
  tt_ctx.beginPath();
  tt_ctx.arc(tt_ball.x, tt_ball.y, tt_ball.radius, 0, Math.PI * 2);
  tt_ctx.fill();
}




function tt_loop() {
  if (tableVisible) {
    tt_update();
    tt_render();
  }
  requestAnimationFrame(tt_loop);
}
requestAnimationFrame(tt_loop);




if (tt_canvas) {
  tt_resetGame();
}




// ================== MINI PAC-MAN ==================




const pm_boardEl =
  document.getElementById("pm-game-board") ||
  document.getElementById("pm-board");
const pm_scoreEl = document.getElementById("pm-score");
const pm_restartBtn = document.getElementById("pm-restart");
const pm_messageEl = document.querySelector(".pm-hint"); // <— HUD style message




const PM_ROWS = 15;
const PM_COLS = 20;




let pm_score = 0;
let pm_pacman = { row: 7, col: 10 };
let pm_monster = { row: 1, col: 1 };
let pm_cells = [];
let pm_gameOver = false;
let pm_monsterTimer = null;




// layout: 0 = dot / empty, 1 = wall
const pm_layout = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,0,1],
  [1,0,1,0,1,0,1,0,0,0,0,0,1,0,1,0,1,0,0,1],
  [1,0,1,0,1,0,1,0,1,1,1,0,1,0,1,0,1,0,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,0,1,0,1,0,1,1,1,0,1,0,1,0,1,0,0,1],
  [1,0,1,0,1,0,0,0,0,0,0,0,0,0,1,0,1,0,0,1],
  [1,0,1,0,1,0,1,0,1,1,1,0,1,0,1,0,1,0,0,1],
  [1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1,0,1],
  [1,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1],
  [1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,0,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];




function pm_createBoard() {
  if (!pm_boardEl) return;
  pm_boardEl.innerHTML = "";
  pm_cells = [];




  // Ensure grid styling even if CSS uses #pm-board
  pm_boardEl.style.display = "grid";
  pm_boardEl.style.gridTemplateColumns = "repeat(20, 20px)";
  pm_boardEl.style.gridTemplateRows = "repeat(15, 20px)";
  pm_boardEl.style.gap = "2px";




  for (let r = 0; r < PM_ROWS; r++) {
    pm_cells[r] = [];
    for (let c = 0; c < PM_COLS; c++) {
      const div = document.createElement("div");
      div.classList.add("pm-cell");
      if (pm_layout[r][c] === 1) {
        div.classList.add("pm-wall");
      } else {
        div.classList.add("pm-dot");
      }
      pm_boardEl.appendChild(div);
      pm_cells[r][c] = div;
    }
  }




  pm_drawPacman();
  pm_drawMonster();
}




function pm_drawPacman() {
  const cell = pm_cells[pm_pacman.row][pm_pacman.col];
  cell.classList.remove("pm-dot");
  cell.classList.add("pm-pacman");
}




function pm_clearPacman() {
  const cell = pm_cells[pm_pacman.row][pm_pacman.col];
  cell.classList.remove("pm-pacman");
}




function pm_drawMonster() {
  pm_cells[pm_monster.row][pm_monster.col].classList.add("pm-monster");
}




function pm_clearMonster() {
  pm_cells[pm_monster.row][pm_monster.col].classList.remove("pm-monster");
}




function pm_checkCollision() {
  if (pm_pacman.row === pm_monster.row && pm_pacman.col === pm_monster.col) {
    pm_gameOver = true;
    if (pm_messageEl) {
      pm_messageEl.textContent =
        "Game Over – the monster caught Pac-Man. Press Restart to play again.";
    }
  }
}




function pm_checkWin() {
  if (!pm_boardEl || pm_gameOver) return;
  const remainingDot = pm_boardEl.querySelector(".pm-dot");
  if (!remainingDot) {
    pm_gameOver = true;
    if (pm_messageEl) {
      pm_messageEl.textContent = "You win! Press Restart to play again.";
    }
  }
}




function pm_movePacman(e) {
  if (!pacmanVisible || pm_gameOver) return;




  let newRow = pm_pacman.row;
  let newCol = pm_pacman.col;




  if (e.key === "ArrowUp") newRow--;
  else if (e.key === "ArrowDown") newRow++;
  else if (e.key === "ArrowLeft") newCol--;
  else if (e.key === "ArrowRight") newCol++;
  else return;




  if (pm_layout[newRow][newCol] !== 1) {
    pm_clearPacman();
    pm_pacman.row = newRow;
    pm_pacman.col = newCol;




    const cell = pm_cells[newRow][newCol];
    if (cell.classList.contains("pm-dot")) {
      cell.classList.remove("pm-dot");
      pm_score++;
      if (pm_scoreEl) pm_scoreEl.textContent = String(pm_score);
    }




    pm_drawPacman();
    pm_checkCollision();
    if (!pm_gameOver) {
      pm_checkWin();
    }
  }
}




function pm_moveMonster() {
  if (pm_gameOver || !pm_cells.length) return;




  pm_clearMonster();
  let dr = pm_pacman.row - pm_monster.row;
  let dc = pm_pacman.col - pm_monster.col;
  let newRow = pm_monster.row;
  let newCol = pm_monster.col;




  if (Math.abs(dr) > Math.abs(dc)) {
    if (dr > 0 && pm_layout[pm_monster.row + 1][pm_monster.col] !== 1) {
      newRow++;
    } else if (dr < 0 && pm_layout[pm_monster.row - 1][pm_monster.col] !== 1) {
      newRow--;
    } else if (dc > 0 && pm_layout[pm_monster.row][pm_monster.col + 1] !== 1) {
      newCol++;
    } else if (dc < 0 && pm_layout[pm_monster.row][pm_monster.col - 1] !== 1) {
      newCol--;
    }
  } else {
    if (dc > 0 && pm_layout[pm_monster.row][pm_monster.col + 1] !== 1) {
      newCol++;
    } else if (dc < 0 && pm_layout[pm_monster.row][pm_monster.col - 1] !== 1) {
      newCol--;
    } else if (dr > 0 && pm_layout[pm_monster.row + 1][pm_monster.col] !== 1) {
      newRow++;
    } else if (dr < 0 && pm_layout[pm_monster.row - 1][pm_monster.col] !== 1) {
      newRow--;
    }
  }




  pm_monster.row = newRow;
  pm_monster.col = newCol;
  pm_drawMonster();
  pm_checkCollision();
}




function pm_resetGame() {
  pm_score = 0;
  if (pm_scoreEl) pm_scoreEl.textContent = "0";
  pm_pacman = { row: 7, col: 10 };
  pm_monster = { row: 1, col: 1 };
  pm_gameOver = false;
  if (pm_messageEl) {
    pm_messageEl.textContent =
      "Use the arrow keys to move Pac-Man. Eat all the dots and avoid the red monster.";
  }
  pm_createBoard();
}




document.addEventListener("keydown", pm_movePacman);




if (pm_restartBtn) {
  pm_restartBtn.addEventListener("click", () => {
    pm_resetGame();
  });
}




// initialise once so it's ready when modal opens
if (pm_boardEl) {
  pm_resetGame();
}




// ================== MINI TETRIS ==================




const tz_boardEl = document.getElementById("tz-board");
const tz_scoreEl = document.getElementById("tz-score");
const tz_restartBtn = document.getElementById("tz-restart");
const tz_messageEl = document.querySelector(".tz-hint");




const TZ_ROWS = 20;
const TZ_COLS = 10;




let tz_cells = [];
let tz_score = 0;
let tz_gameInterval = null;
let tz_currentTetromino = null;
let tz_currentPosition = 0;
let tz_currentRotation = 0;
let tz_gameOver = false;




// Tetromino shapes (using 1D offsets)
const tz_tetrominoes = [
  // I
  [
    [1, TZ_COLS + 1, 2 * TZ_COLS + 1, 3 * TZ_COLS + 1],
    [TZ_COLS, TZ_COLS + 1, TZ_COLS + 2, TZ_COLS + 3],
  ],
  // O
  [[0, 1, TZ_COLS, TZ_COLS + 1]],
  // T
  [
    [1, TZ_COLS, TZ_COLS + 1, TZ_COLS + 2],
    [1, TZ_COLS + 1, TZ_COLS + 2, 2 * TZ_COLS + 1],
    [TZ_COLS, TZ_COLS + 1, TZ_COLS + 2, 2 * TZ_COLS + 1],
    [1, TZ_COLS, TZ_COLS + 1, 2 * TZ_COLS + 1],
  ],
  // L
  [
    [0, TZ_COLS, 2 * TZ_COLS, 2 * TZ_COLS + 1],
    [TZ_COLS, TZ_COLS + 1, TZ_COLS + 2, 2 * TZ_COLS],
    [0, 1, TZ_COLS + 1, 2 * TZ_COLS + 1],
    [TZ_COLS + 2, 2 * TZ_COLS, 2 * TZ_COLS + 1, 2 * TZ_COLS + 2],
  ],
  // J
  [
    [1, 1 + TZ_COLS, 1 + 2 * TZ_COLS, 0 + 2 * TZ_COLS],
    [TZ_COLS, TZ_COLS + 1, TZ_COLS + 2, 2 * TZ_COLS + 2],
    [0, 1, 1 + TZ_COLS, 1 + 2 * TZ_COLS],
    [TZ_COLS, 2 * TZ_COLS, 2 * TZ_COLS + 1, 2 * TZ_COLS + 2],
  ],
  // S
  [
    [1, 2, TZ_COLS, TZ_COLS + 1],
    [0, TZ_COLS, TZ_COLS + 1, 2 * TZ_COLS + 1],
  ],
  // Z
  [
    [0, 1, TZ_COLS + 1, TZ_COLS + 2],
    [1, TZ_COLS, TZ_COLS + 1, 2 * TZ_COLS],
  ],
];




function tz_createGrid() {
  if (!tz_boardEl) return;
  tz_boardEl.innerHTML = "";
  tz_cells = [];
  for (let r = 0; r < TZ_ROWS; r++) {
    tz_cells[r] = [];
    for (let c = 0; c < TZ_COLS; c++) {
      const div = document.createElement("div");
      div.classList.add("tz-cell");
      tz_boardEl.appendChild(div);
      tz_cells[r][c] = div;
    }
  }
}




function tz_drawTetromino() {
  if (!tz_cells.length || !tz_currentTetromino) return;
  tz_currentTetromino[tz_currentRotation].forEach((index) => {
    const pos = tz_currentPosition + index;
    const row = Math.floor(pos / TZ_COLS);
    const col = pos % TZ_COLS;
    if (tz_cells[row] && tz_cells[row][col]) {
      const cell = tz_cells[row][col];
      cell.classList.add("tz-active");
      cell.classList.add("tz-block");
    }
  });
}




function tz_undrawTetromino() {
  if (!tz_cells.length || !tz_currentTetromino) return;
  tz_currentTetromino[tz_currentRotation].forEach((index) => {
    const pos = tz_currentPosition + index;
    const row = Math.floor(pos / TZ_COLS);
    const col = pos % TZ_COLS;
    if (tz_cells[row] && tz_cells[row][col]) {
      const cell = tz_cells[row][col];
      cell.classList.remove("tz-active");
      cell.classList.remove("tz-block");
    }
  });
}




function tz_moveDown() {
  if (!tetrisVisible || tz_gameOver) return;
  tz_undrawTetromino();
  tz_currentPosition += TZ_COLS;
  tz_drawTetromino();
  tz_freeze();
}




function tz_freeze() {
  if (!tz_cells.length || !tz_currentTetromino) return;




  let isFrozen = tz_currentTetromino[tz_currentRotation].some((index) => {
    const pos = tz_currentPosition + index;
    const row = Math.floor(pos / TZ_COLS);
    const col = pos % TZ_COLS;




    if (row + 1 >= TZ_ROWS) return true;




    const belowRow = row + 1;
    const belowCol = col;
    const belowCell = tz_cells[belowRow] && tz_cells[belowRow][belowCol];
    return (
      belowCell &&
      belowCell.classList.contains("tz-block") &&
      !belowCell.classList.contains("tz-active")
    );
  });




  if (isFrozen) {
    // lock in place
    tz_currentTetromino[tz_currentRotation].forEach((index) => {
      const pos = tz_currentPosition + index;
      const row = Math.floor(pos / TZ_COLS);
      const col = pos % TZ_COLS;
      if (tz_cells[row] && tz_cells[row][col]) {
        const cell = tz_cells[row][col];
        cell.classList.add("tz-block");
        cell.classList.remove("tz-active");
      }
    });




    tz_checkRows();
    tz_newTetromino();
  }
}




function tz_moveLeft() {
  if (!tetrisVisible || tz_gameOver || !tz_currentTetromino) return;
  tz_undrawTetromino();
  const isAtLeftEdge = tz_currentTetromino[tz_currentRotation].some(
    (index) => (tz_currentPosition + index) % TZ_COLS === 0
  );
  if (!isAtLeftEdge) {
    const nextPos = tz_currentPosition - 1;
    // collision with blocks
    const blocked = tz_currentTetromino[tz_currentRotation].some((index) => {
      const pos = nextPos + index;
      const row = Math.floor(pos / TZ_COLS);
      const col = pos % TZ_COLS;
      const cell = tz_cells[row] && tz_cells[row][col];
      return (
        cell &&
        cell.classList.contains("tz-block") &&
        !cell.classList.contains("tz-active")
      );
    });
    if (!blocked) tz_currentPosition = nextPos;
  }
  tz_drawTetromino();
}




function tz_moveRight() {
  if (!tetrisVisible || tz_gameOver || !tz_currentTetromino) return;
  tz_undrawTetromino();
  const isAtRightEdge = tz_currentTetromino[tz_currentRotation].some(
    (index) => (tz_currentPosition + index) % TZ_COLS === TZ_COLS - 1
  );
  if (!isAtRightEdge) {
    const nextPos = tz_currentPosition + 1;
    const blocked = tz_currentTetromino[tz_currentRotation].some((index) => {
      const pos = nextPos + index;
      const row = Math.floor(pos / TZ_COLS);
      const col = pos % TZ_COLS;
      const cell = tz_cells[row] && tz_cells[row][col];
      return (
        cell &&
        cell.classList.contains("tz-block") &&
        !cell.classList.contains("tz-active")
      );
    });
    if (!blocked) tz_currentPosition = nextPos;
  }
  tz_drawTetromino();
}




function tz_rotate() {
  if (!tetrisVisible || tz_gameOver || !tz_currentTetromino) return;
  tz_undrawTetromino();
  let nextRotation = tz_currentRotation + 1;
  if (nextRotation >= tz_currentTetromino.length) nextRotation = 0;




  // Basic rotation collision check
  const blocked = tz_currentTetromino[nextRotation].some((index) => {
    const pos = tz_currentPosition + index;
    const row = Math.floor(pos / TZ_COLS);
    const col = pos % TZ_COLS;
    if (row < 0 || row >= TZ_ROWS || col < 0 || col >= TZ_COLS) return true;
    const cell = tz_cells[row] && tz_cells[row][col];
    return (
      cell &&
      cell.classList.contains("tz-block") &&
      !cell.classList.contains("tz-active")
    );
  });




  if (!blocked) {
    tz_currentRotation = nextRotation;
  }
  tz_drawTetromino();
}




function tz_checkRows() {
  if (!tz_cells.length) return;




  for (let r = 0; r < TZ_ROWS; r++) {
    const full = tz_cells[r].every((cell) =>
      cell.classList.contains("tz-block")
    );
    if (full) {
      tz_score += 10;
      if (tz_scoreEl) tz_scoreEl.textContent = String(tz_score);




      // clear this row
      tz_cells[r].forEach((cell) => {
        cell.classList.remove("tz-block");
        cell.classList.remove("tz-active");
      });




      // drop rows above
      for (let row = r; row > 0; row--) {
        for (let c = 0; c < TZ_COLS; c++) {
          const cur = tz_cells[row][c];
          const above = tz_cells[row - 1][c];
          if (above.classList.contains("tz-block")) {
            cur.classList.add("tz-block");
          } else {
            cur.classList.remove("tz-block");
          }
          cur.classList.remove("tz-active");
        }
      }
    }
  }
}




function tz_newTetromino() {
  if (!tz_cells.length) return;
  const rand = Math.floor(Math.random() * tz_tetrominoes.length);
  tz_currentTetromino = tz_tetrominoes[rand];
  tz_currentRotation = 0;
  tz_currentPosition = 3;




  // Game over check
  const blockedOnSpawn = tz_currentTetromino[tz_currentRotation].some(
    (index) => {
      const pos = tz_currentPosition + index;
      const row = Math.floor(pos / TZ_COLS);
      const col = pos % TZ_COLS;
      const cell = tz_cells[row] && tz_cells[row][col];
      return cell && cell.classList.contains("tz-block");
    }
  );




  if (blockedOnSpawn) {
    tz_gameOver = true;
    if (tz_messageEl) {
      tz_messageEl.textContent =
        "Game Over – no more space. Press Restart to play again.";
    }
    return;
  }




  tz_drawTetromino();
}




function tz_resetGame() {
  if (!tz_boardEl) return;
  tz_score = 0;
  tz_gameOver = false;
  if (tz_scoreEl) tz_scoreEl.textContent = "0";
  if (tz_messageEl) {
    tz_messageEl.textContent =
      "Use the arrow keys to move and rotate pieces. Fill full rows to clear them.";
  }
  tz_createGrid();
  tz_newTetromino();
}




function tz_startLoop() {
  if (tz_gameInterval) {
    clearInterval(tz_gameInterval);
  }
  tz_gameInterval = setInterval(() => {
    if (!tetrisVisible || tz_gameOver) return;
    tz_moveDown();
  }, 500);
}




function tz_stopLoop() {
  if (tz_gameInterval) {
    clearInterval(tz_gameInterval);
    tz_gameInterval = null;
  }
}




if (tz_restartBtn) {
  tz_restartBtn.addEventListener("click", () => {
    tz_resetGame();
  });
}




document.addEventListener("keydown", (e) => {
  if (!tetrisVisible || tz_gameOver) return;
  if (!tz_boardEl) return;




  if (e.key === "ArrowLeft") {
    e.preventDefault();
    tz_moveLeft();
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    tz_moveRight();
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    tz_moveDown();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    tz_rotate();
  }
});




// initialise board structure once
if (tz_boardEl) {
  tz_createGrid();
}






