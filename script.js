// ============================================================
//  猪突猛進！バースデーダッシュ  -  script.js
// ============================================================

// ============================================================
//  ① 画像パス定義（ここを変えるだけでファイル名変更に対応）
// ============================================================
const IMG = {
  player: {
    migi:   ['img/fukune1(migi).png',   'img/fukune2(migi).png'],
    hidari: ['img/fukune1(hidari).png', 'img/fukune2(hidari).png'],
    ue:     ['img/fukune1(ue).png',     'img/fukune2(ue).png'],
    shita:  ['img/fukune1(shita).png',  'img/fukune2(shita).png'],
  },
  enemy: {
    teki1: { migi:'img/teki1(migi).png', hidari:'img/teki1(hidari).png', ue:'img/teki1(ue).png', shita:'img/teki1(shita).png' },
    teki2: { migi:'img/teki2(migi).png', hidari:'img/teki2(hidari).png', ue:'img/teki2(ue).png', shita:'img/teki2(shita).png' },
    teki3: { migi:'img/teki3(migi).png', hidari:'img/teki3(hidari).png', ue:'img/teki3(ue).png', shita:'img/teki3(shita).png' },
    teki4: { migi:'img/teki4(migi).png', hidari:'img/teki4(hidari).png', ue:'img/teki4(ue).png', shita:'img/teki4(shita).png' },
  },
  items: [
    'img/item1.png','img/item2.png','img/item3.png','img/item4.png',
    'img/item5.png','img/item6.png','img/item7.png','img/item8.png',
    'img/item9.png','img/item10.png','img/item11.png',
  ],
  power: 'img/keikenti(dai).png',
  dot:   'img/keikenchi.png',
};

// ============================================================
//  ② ゲーム設定定数
// ============================================================
const CELL           = 40;    // 1マスのピクセルサイズ
const COLS           = 17;
const ROWS           = 15;

// タイル/秒 単位の速度（タイルベース移動）
const PLAYER_TILE_SPEED = 7;   // タイル/秒
const ENEMY_TILE_SPEED  = {
  red: 4.5, blue: 3.5, yellow: 4.0, purple: 3.0,
};

const POWER_DURATION  = 8000;  // ms
const DOT_SCORE       = 10;
const ITEM_SCORE      = 100;
const INITIAL_LIVES   = 3;
const ANIM_INTERVAL   = 120;   // ms ごとにフレーム切替

// 方向ベクトルヘルパー
const DIR_VEC = {
  migi:   { dc:  1, dr:  0 },
  hidari: { dc: -1, dr:  0 },
  ue:     { dc:  0, dr: -1 },
  shita:  { dc:  0, dr:  1 },
};

// ============================================================
//  ③ 迷路データ  0=壁 1=ドット 2=通路のみ 3=パワー 5=誕生日アイテム 6=ハートアイテム(item8)
// ============================================================
// prettier-ignore
const MAZE_TEMPLATE = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,0],
  [0,3,0,1,0,0,1,0,0,0,1,0,0,1,0,3,0],
  [0,1,0,1,0,0,1,1,1,1,1,0,0,1,0,1,0],
  [0,1,1,1,1,1,1,0,2,0,1,1,1,1,1,1,0],
  [0,1,0,1,0,2,0,0,0,0,0,1,0,1,0,1,0],
  [0,1,0,1,0,0,1,1,2,1,1,0,0,1,0,1,0],
  [0,1,1,1,1,1,1,0,2,0,1,1,1,1,1,1,0],
  [0,1,0,1,0,0,1,1,1,1,1,0,0,1,0,1,0],
  [0,1,0,1,0,1,0,0,0,0,0,1,0,1,0,1,0],
  [0,1,1,1,1,1,1,0,2,0,1,1,1,1,1,1,0],
  [0,3,0,1,0,0,1,1,1,1,1,0,0,1,0,3,0],
  [0,1,1,1,0,0,1,0,0,0,1,0,0,1,1,1,0],
  [0,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
];

const BIRTHDAY_ITEM_POSITIONS = [
  {r:1,c:4},{r:1,c:8},
  {r:4,c:2},{r:4,c:14},
  {r:7,c:4},{r:7,c:8},{r:7,c:12},
  {r:10,c:14},
  {r:13,c:4},{r:13,c:8},{r:13,c:12},
];

// item8.png を表示するハートアイテム（取るとライフ+1、最大3）
const HEART_ITEM_POSITIONS = [
  {r:1,c:12},
  {r:10,c:2},
];

// ============================================================
//  ④ 画像プリロード
// ============================================================
function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = () => { console.warn('画像なし:', src); resolve(null); };
    img.src = src;
  });
}

async function loadAllImages() {
  const images = {};
  images.player = {};
  for (const [dir, frames] of Object.entries(IMG.player)) {
    images.player[dir] = await Promise.all(frames.map(loadImage));
  }
  images.enemy = {};
  for (const [name, dirs] of Object.entries(IMG.enemy)) {
    images.enemy[name] = {};
    for (const [dir, src] of Object.entries(dirs)) {
      images.enemy[name][dir] = await loadImage(src);
    }
  }
  images.items = await Promise.all(IMG.items.map(loadImage));
  images.power = await loadImage(IMG.power);
  images.dot   = await loadImage(IMG.dot);
  return images;
}

// ============================================================
//  ⑤ ゲーム状態
// ============================================================
let state = 'title';
let score = 0;
let lives = INITIAL_LIVES;
let powerMode  = false;
let powerTimer = 0;
let totalDots = 0, collectedDots = 0;
let totalItems = 0, collectedItems = 0;
let maze = [];
let IMAGES = {};
let lastTime = 0;
let player = null;
let enemies = [];
let inputDir = null;   // バッファされた入力方向
let canvas, ctx;

// ============================================================
//  ⑥ 迷路ユーティリティ
// ============================================================
function isWall(c, r) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
  return maze[r][c] === 0;
}

function canMove(c, r, dir) {
  const { dc, dr } = DIR_VEC[dir];
  return !isWall(c + dc, r + dr);
}

// タイル中央のpx座標
function tileCX(col) { return col * CELL + CELL / 2; }
function tileCY(row) { return row * CELL + CELL / 2; }

function initMaze() {
  maze = MAZE_TEMPLATE.map(row => [...row]);
  for (const pos of BIRTHDAY_ITEM_POSITIONS) {
    if (maze[pos.r][pos.c] !== 0) maze[pos.r][pos.c] = 5;
  }
  for (const pos of HEART_ITEM_POSITIONS) {
    if (maze[pos.r][pos.c] !== 0) maze[pos.r][pos.c] = 6;
  }
  totalDots = 0; totalItems = 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (maze[r][c] === 1) totalDots++;
      if (maze[r][c] === 5 || maze[r][c] === 6) totalItems++;
    }
}

// ============================================================
//  ⑦ プレイヤークラス（タイルベース移動）
// ============================================================
class Player {
  constructor() { this.reset(); }

  reset() {
    this.col = 8; this.row = 7;       // 現在いるタイル
    this.x = tileCX(this.col);
    this.y = tileCY(this.row);
    this.tCol = this.col;             // 移動先タイル
    this.tRow = this.row;
    this.moving   = false;
    this.dir      = null;             // 移動中の方向
    this.dispDir  = 'migi';          // スプライト表示用
    this.nextDir  = null;             // 入力バッファ
    this.frame    = 0;
    this.frameTimer = 0;
    this.invincible = false;
    this.invincibleTimer = 0;
  }

  update(dt) {
    // 無敵タイマー
    if (this.invincible) {
      this.invincibleTimer -= dt;
      if (this.invincibleTimer <= 0) this.invincible = false;
    }

    // 入力バッファを取り込む
    if (inputDir) this.nextDir = inputDir;

    const pxPerMs = PLAYER_TILE_SPEED * CELL / 1000; // px/ms
    const step = pxPerMs * dt;

    if (this.moving) {
      // 目標タイル中心に向かって進む
      const tx = tileCX(this.tCol);
      const ty = tileCY(this.tRow);
      const dx = tx - this.x;
      const dy = ty - this.y;
      const dist = Math.abs(dx) + Math.abs(dy); // 軸移動なのでマンハッタンでOK

      if (dist <= step) {
        // タイル中心に到達
        this.x = tx; this.y = ty;
        this.col = this.tCol; this.row = this.tRow;
        this.moving = false;
        this.collect();
        this._tryStartMove(); // すぐ次のタイルへ
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
      }
    } else {
      this._tryStartMove();
    }

    // アニメーション（移動中のみコマ送り）
    if (this.moving) {
      this.frameTimer += dt;
      if (this.frameTimer >= ANIM_INTERVAL) {
        this.frameTimer = 0;
        this.frame = 1 - this.frame;
      }
    }
  }

  _tryStartMove() {
    // nextDir → dir の順で試す
    if (this.nextDir && canMove(this.col, this.row, this.nextDir)) {
      this.dir = this.nextDir;
      this.dispDir = this.nextDir;
      this.nextDir = null;
    }
    if (this.dir && canMove(this.col, this.row, this.dir)) {
      const { dc, dr } = DIR_VEC[this.dir];
      this.tCol = this.col + dc;
      this.tRow = this.row + dr;
      this.moving = true;
    }
  }

  collect() {
    const cell = maze[this.row][this.col];
    if (cell === 1) {
      maze[this.row][this.col] = 2;
      score += DOT_SCORE;
      collectedDots++;
      updateUI();
    } else if (cell === 3) {
      maze[this.row][this.col] = 2;
      activatePowerMode();
      updateUI();
    } else if (cell === 5) {
      maze[this.row][this.col] = 2;
      score += ITEM_SCORE;
      collectedItems++;
      updateUI();
    } else if (cell === 6) {
      // ハートアイテム(item8)：ライフが2以下なら+1（最大3）
      maze[this.row][this.col] = 2;
      score += ITEM_SCORE;
      collectedItems++;
      if (lives < INITIAL_LIVES) lives++;
      updateUI();
    }
  }

  draw(ctx) {
    const imgs = IMAGES.player[this.dispDir];
    if (!imgs) return;
    const img = imgs[this.frame] || imgs[0];
    if (!img) return;
    if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) return;
    const size = CELL * 1.4;
    ctx.drawImage(img, this.x - size / 2, this.y - size / 2, size, size);
  }
}

// ============================================================
//  ⑧ 敵クラス（タイルベース移動）
// ============================================================
const ENEMY_DEFS = [
  { key:'teki1', color:'red',    speed: ENEMY_TILE_SPEED.red    },
  { key:'teki2', color:'blue',   speed: ENEMY_TILE_SPEED.blue   },
  { key:'teki3', color:'yellow', speed: ENEMY_TILE_SPEED.yellow },
  { key:'teki4', color:'purple', speed: ENEMY_TILE_SPEED.purple },
];

const ENEMY_STARTS = [
  { col:1,  row:1  },
  { col:15, row:1  },
  { col:1,  row:13 },
  { col:15, row:13 },
];

class Enemy {
  constructor(def, start) {
    this.def      = def;
    this.startCol = start.col;
    this.startRow = start.row;
    this.reset();
  }

  reset() {
    this.col = this.startCol;
    this.row = this.startRow;
    this.x   = tileCX(this.col);
    this.y   = tileCY(this.row);
    this.tCol = this.col;
    this.tRow = this.row;
    this.dir    = 'migi';
    this.moving = false;
  }

  update(dt) {
    const spd   = powerMode ? this.def.speed * 0.45 : this.def.speed;
    const step  = spd * CELL / 1000 * dt;

    if (this.moving) {
      const tx = tileCX(this.tCol);
      const ty = tileCY(this.tRow);
      const dx = tx - this.x;
      const dy = ty - this.y;
      const dist = Math.abs(dx) + Math.abs(dy);

      if (dist <= step) {
        this.x = tx; this.y = ty;
        this.col = this.tCol; this.row = this.tRow;
        this.moving = false;
        this._chooseNext();
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
      }
    } else {
      this._chooseNext();
    }
  }

  _chooseNext() {
    const newDir = this._pickDir();
    if (newDir) {
      this.dir = newDir;
      const { dc, dr } = DIR_VEC[this.dir];
      this.tCol = this.col + dc;
      this.tRow = this.row + dr;
      this.moving = true;
    }
  }

  _pickDir() {
    const dirs = Object.keys(DIR_VEC).filter(d => canMove(this.col, this.row, d));
    if (dirs.length === 0) return null;

    // Uターン禁止（選択肢が1つしかない時を除く）
    const opposite = { migi:'hidari', hidari:'migi', ue:'shita', shita:'ue' };
    const noUturn  = dirs.filter(d => d !== opposite[this.dir]);
    const choices  = noUturn.length > 0 ? noUturn : dirs;

    const pc = player ? Math.round((player.x - CELL/2) / CELL) : this.col;
    const pr = player ? Math.round((player.y - CELL/2) / CELL) : this.row;

    switch (this.def.color) {
      case 'red':
        return this._chase(choices, pc, pr);

      case 'blue':
        return choices[Math.floor(Math.random() * choices.length)];

      case 'yellow': {
        // プレイヤーの3タイル先を狙う
        const pd = player ? player.dispDir : 'migi';
        const ac = pc + (DIR_VEC[pd]?.dc ?? 0) * 3;
        const ar = pr + (DIR_VEC[pd]?.dr ?? 0) * 3;
        return this._chase(choices, ac, ar);
      }

      case 'purple': {
        const dist = Math.abs(this.col - pc) + Math.abs(this.row - pr);
        if (dist < 7) return this._chase(choices, pc, pr);
        return choices[Math.floor(Math.random() * choices.length)];
      }

      default:
        return choices[0];
    }
  }

  // マンハッタン距離が最小になる方向を選ぶ
  _chase(choices, tc, tr) {
    let best = null, bestDist = Infinity;
    for (const d of choices) {
      const { dc, dr } = DIR_VEC[d];
      const dist = Math.abs(this.col + dc - tc) + Math.abs(this.row + dr - tr);
      if (dist < bestDist) { bestDist = dist; best = d; }
    }
    return best;
  }

  draw(ctx) {
    const tekiImgs = IMAGES.enemy[this.def.key];
    if (!tekiImgs) return;
    const img = tekiImgs[this.dir];
    if (!img) return;
    const size = CELL * 1.3;

    if (powerMode) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.drawImage(img, this.x - size/2, this.y - size/2, size, size);
      ctx.fillStyle = 'rgba(30,60,255,0.45)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, size/2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.drawImage(img, this.x - size/2, this.y - size/2, size, size);
    }
  }
}

// ============================================================
//  ⑨ 迷路描画
// ============================================================
function drawMaze(ctx) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * CELL, y = r * CELL;
      const cell = maze[r][c];

      if (cell === 0) {
        // 壁: --surface + --border-visible のライン
        ctx.fillStyle = '#111111';
        ctx.fillRect(x, y, CELL, CELL);
        ctx.strokeStyle = '#2a2a2a';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
      } else {
        // 通路: OLED black
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, y, CELL, CELL);

        const cx = x + CELL / 2, cy = y + CELL / 2;

        if (cell === 1) {
          if (IMAGES.dot) {
            const ds = CELL * 0.48;
            ctx.drawImage(IMAGES.dot, cx - ds/2, cy - ds/2, ds, ds);
          } else {
            ctx.fillStyle = '#ffd700';
            ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI*2); ctx.fill();
          }
        } else if (cell === 3) {
          if (IMAGES.power) {
            const ps = CELL * 0.7;
            ctx.drawImage(IMAGES.power, cx - ps/2, cy - ps/2, ps, ps);
          } else {
            ctx.fillStyle = '#ff69b4';
            ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI*2); ctx.fill();
          }
        } else if (cell === 5) {
          const idx = (r * COLS + c) % IMAGES.items.length;
          const img = IMAGES.items[idx];
          if (img) {
            const is = CELL * 0.82;
            ctx.drawImage(img, cx - is/2, cy - is/2, is, is);
          }
        } else if (cell === 6) {
          // ハートアイテム：item8.png（index 7）を使用
          const img = IMAGES.items[7];
          if (img) {
            const is = CELL * 0.82;
            ctx.drawImage(img, cx - is/2, cy - is/2, is, is);
          }
        }
      }
    }
  }
}

// ============================================================
//  ⑩ 当たり判定
// ============================================================
function checkCollisions() {
  if (!player || player.invincible) return;
  for (const enemy of enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    if (Math.sqrt(dx*dx + dy*dy) < CELL * 0.75) {
      if (powerMode) {
        enemy.reset();
        score += 200;
        updateUI();
      } else {
        lives--;
        updateUI();
        player.invincible = true;
        player.invincibleTimer = 2000;
        if (lives <= 0) { endGame(false); return; }
      }
    }
  }
}

// ============================================================
//  ⑪ パワーモード
// ============================================================
function activatePowerMode() {
  powerMode  = true;
  powerTimer = POWER_DURATION;
  document.getElementById('ui-power').style.display = 'flex';
}

// ============================================================
//  ⑫ UI更新
// ============================================================
function updateUI() {
  // スコア
  document.getElementById('ui-score').textContent = score;

  // ライフ：セグメントブロックの active クラスで表現
  const blocks = document.querySelectorAll('#ui-lives .seg-block');
  blocks.forEach((b, i) => {
    b.classList.toggle('active', i < lives);
    b.classList.toggle('lost',   i >= lives);
  });

  // 残りアイテム数
  const rem = (totalDots - collectedDots) + (totalItems - collectedItems);
  document.getElementById('ui-items').textContent = rem;
}

// ============================================================
//  ⑬ 画面管理
// ============================================================
function endGame(isCleared) {
  state = isCleared ? 'clear' : 'gameover';
  if (isCleared) {
    document.getElementById('clear-score').textContent = `FINAL SCORE  ${score}`;
    showScreen('screen-clear');
  } else {
    document.getElementById('gameover-score').textContent = `SCORE  ${score}`;
    showScreen('screen-gameover');
  }
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.getElementById('overlay').style.display = 'flex';
}

function hideScreens() {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('overlay').style.display = 'none';
}

// ============================================================
//  ⑭ ゲームループ
// ============================================================
function startGame() {
  state = 'playing';
  score = 0; lives = INITIAL_LIVES;
  powerMode = false; powerTimer = 0;
  collectedDots = 0; collectedItems = 0;
  inputDir = null;

  initMaze();
  player  = new Player();
  enemies = ENEMY_DEFS.map((def, i) => new Enemy(def, ENEMY_STARTS[i]));

  updateUI();
  hideScreens();
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function gameLoop(timestamp) {
  if (state !== 'playing') return;

  const dt = Math.min(timestamp - lastTime, 50);
  lastTime = timestamp;

  // パワーモードタイマー
  if (powerMode) {
    powerTimer -= dt;
    document.getElementById('power-timer').textContent = Math.ceil(powerTimer / 1000);
    if (powerTimer <= 0) {
      powerMode = false;
      document.getElementById('ui-power').style.display = 'none';
    }
  }

  // 更新
  player.update(dt);
  enemies.forEach(e => e.update(dt));
  checkCollisions();

  // クリア判定
  if (collectedDots >= totalDots && collectedItems >= totalItems) {
    endGame(true);
    return;
  }

  // 描画
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMaze(ctx);
  enemies.forEach(e => e.draw(ctx));
  player.draw(ctx);

  requestAnimationFrame(gameLoop);
}

// ============================================================
//  ⑮ 入力処理
// ============================================================
const KEY_MAP = {
  ArrowRight:'migi', ArrowLeft:'hidari', ArrowUp:'ue', ArrowDown:'shita',
  d:'migi', a:'hidari', w:'ue', s:'shita',
  D:'migi', A:'hidari', W:'ue', S:'shita',
};

document.addEventListener('keydown', e => {
  if (KEY_MAP[e.key]) {
    inputDir = KEY_MAP[e.key];
    e.preventDefault();
  }
});

function setupDpad() {
  const map = { 'btn-up':'ue', 'btn-down':'shita', 'btn-left':'hidari', 'btn-right':'migi' };
  for (const [id, dir] of Object.entries(map)) {
    const btn = document.getElementById(id);
    btn.addEventListener('pointerdown', () => { inputDir = dir; });
  }
}

// ============================================================
//  ⑯ 初期化
// ============================================================
window.addEventListener('load', async () => {
  canvas = document.getElementById('gameCanvas');
  ctx    = canvas.getContext('2d');
  canvas.width  = COLS * CELL;  // 680px
  canvas.height = ROWS * CELL;  // 600px

  // タイトル背景を描画
  ctx.fillStyle = '#0d0d2b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  IMAGES = await loadAllImages();

  document.getElementById('btn-start').addEventListener('click', startGame);
  document.getElementById('btn-retry').addEventListener('click', startGame);
  document.getElementById('btn-retry-clear').addEventListener('click', startGame);
  setupDpad();

  showScreen('screen-title');
});
