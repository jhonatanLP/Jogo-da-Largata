// =========================
// Configurações básicas
// =========================
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const tileSize = 20;          // tamanho de cada "bloco"
const tilesX = canvas.width / tileSize;
const tilesY = canvas.height / tileSize;

let snake;
let direction;
let nextDirection;
let food;
let score;
let speed;                    // em frames por segundo
let intervalId = null;
let paused = false;

const scoreEl = document.getElementById("score");
const speedDisplayEl = document.getElementById("speedDisplay");
const pauseBtn = document.getElementById("pauseBtn");

// =========================
// Funções de inicialização
// =========================
function resetGame() {
  snake = [
    { x: 8, y: 10 },
    { x: 7, y: 10 },
    { x: 6, y: 10 }
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  speed = 5; // FPS inicial
  updateHud();
  spawnFoodRandom();
}

function startLoop() {
  if (intervalId) clearInterval(intervalId);
  const intervalMs = 1000 / speed;
  intervalId = setInterval(gameLoop, intervalMs);
}

// =========================
// Lógica principal do jogo
// =========================
function gameLoop() {
  if (paused) return;

  // Atualizar direção
  direction = nextDirection;

  // Nova cabeça
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  // Colisão com paredes
  if (head.x < 0 || head.x >= tilesX || head.y < 0 || head.y >= tilesY) {
    gameOver();
    return;
  }

  // Colisão com o próprio corpo
  for (let i = 0; i < snake.length; i++) {
    if (snake[i].x === head.x && snake[i].y === head.y) {
      gameOver();
      return;
    }
  }

  // Adiciona nova cabeça
  snake.unshift(head);

  // Comer comida
  if (head.x === food.x && head.y === food.y) {
    score++;

    // A cada 3 pontos, aumenta a velocidade
    if (score % 3 === 0) {
      speed++;
      startLoop(); // reinicia o intervalo com nova velocidade
    }

    updateHud();
    spawnFoodRandom();
  } else {
    // movimento normal (remove o último segmento)
    snake.pop();
  }

  // Desenhar tudo
  draw();
}

function gameOver() {
  alert("Fim de jogo! Pontos: " + score);
  resetGame();
  startLoop();
}

function updateHud() {
  scoreEl.textContent = score;
  speedDisplayEl.textContent = speed;
}

// =========================
// Geração de comida
// =========================
function spawnFoodRandom() {
  let newFood;
  let isOnSnake;
  do {
    isOnSnake = false;
    newFood = {
      x: Math.floor(Math.random() * tilesX),
      y: Math.floor(Math.random() * tilesY),
      color: randomColor() // cor base da maçã
    };

    // evitar comida em cima da lagarta
    for (let segment of snake) {
      if (segment.x === newFood.x && segment.y === newFood.y) {
        isOnSnake = true;
        break;
      }
    }
  } while (isOnSnake);

  food = newFood;
}

// =========================
// Desenho (Canvas)
// =========================
function clearCanvas() {
  // Fundo de "grama"
  ctx.fillStyle = "#163b1b"; // verde escuro de base
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Manchinhas de grama mais clara em padrão de grade
  ctx.fillStyle = "#1f5f28";
  const step = 40; // distância entre manchas

  for (let x = 0; x < canvas.width; x += step) {
    for (let y = 0; y < canvas.height; y += step) {
      const cx = x + 10;
      const cy = y + 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Alguns talos de grama em pé (linhas finas)
  ctx.strokeStyle = "#2f8f3b";
  ctx.lineWidth = 1;

  for (let x = 5; x < canvas.width; x += 25) {
    const baseY = canvas.height - 5;
    const topY = baseY - 10 - (x % 3) * 2;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x - 2, topY);
    ctx.stroke();
  }
}

function drawGrid() {
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  for (let x = 0; x < tilesX; x++) {
    ctx.beginPath();
    ctx.moveTo(x * tileSize, 0);
    ctx.lineTo(x * tileSize, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < tilesY; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * tileSize);
    ctx.lineTo(canvas.width, y * tileSize);
    ctx.stroke();
  }
}

// ===== Lagarta colorida realista (com sombra e patinhas) =====
function drawSnake() {
  const total = snake.length;

  for (let i = 0; i < total; i++) {
    const s = snake[i];

    // Leve ondulação no corpo
    const wiggle = (i % 2 === 0) ? 2 : -2;

    const centerX = s.x * tileSize + tileSize / 2;
    const centerY = s.y * tileSize + tileSize / 2 + wiggle;

    const radius = tileSize / 2 - 1;

    // Sombra embaixo da lagarta
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.beginPath();
    ctx.ellipse(
      centerX,
      centerY + radius * 0.7,
      radius * 0.9,
      radius * 0.4,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Cor base do segmento (degradê ao longo do corpo)
    const baseColor = getSegmentBaseColor(i, total);

    // Gradiente radial para efeito orgânico
    const gradient = ctx.createRadialGradient(
      centerX - 3, centerY - 3, radius * 0.2, // centro
      centerX, centerY, radius                 // borda
    );

    gradient.addColorStop(0, lightenColor(baseColor, 30));
    gradient.addColorStop(1, darkenColor(baseColor, 25));

    // Corpo da lagarta
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Patinhas (somente nos segmentos do corpo, não na cabeça)
    if (i > 0) {
      const legY = centerY + radius - 1;

      ctx.strokeStyle = "#1b2b10";
      ctx.lineWidth = 2;

      // Patinha esquerda
      ctx.beginPath();
      ctx.moveTo(centerX - radius / 2, legY);
      ctx.lineTo(centerX - radius / 2 - 3, legY + 5);
      ctx.stroke();

      // Patinha direita
      ctx.beginPath();
      ctx.moveTo(centerX + radius / 2, legY);
      ctx.lineTo(centerX + radius / 2 + 3, legY + 5);
      ctx.stroke();
    }

    // Cabeça da lagarta (segmento 0)
    if (i === 0) {
      drawCaterpillarHead(centerX, centerY, radius);
    }
  }
}

// Cor base de cada segmento (verde -> amarelo -> laranja)
function getSegmentBaseColor(i, total) {
  const t = total > 1 ? i / (total - 1) : 0;

  let r, g, b;
  if (t < 0.5) {
    // verde para amarelo
    const u = t / 0.5;
    r = lerp(0x35, 0xff, u);
    g = lerp(0xa6, 0xd3, u);
    b = lerp(0x4a, 0x4a, u);
  } else {
    // amarelo para laranja/vermelho
    const u = (t - 0.5) / 0.5;
    r = lerp(0xff, 0xff, u);
    g = lerp(0xd3, 0x6b, u);
    b = lerp(0x4a, 0x3d, u);
  }

  return `rgb(${r}, ${g}, ${b})`;
}

// Cabeça da lagarta com olhos, boca e antenas
function drawCaterpillarHead(cx, cy, radius) {
  const headGradient = ctx.createRadialGradient(
    cx - 3, cy - 3, radius * 0.2,
    cx, cy, radius + 2
  );
  headGradient.addColorStop(0, "#f6ffb8");
  headGradient.addColorStop(1, "#9bdc4b");

  ctx.fillStyle = headGradient;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
  ctx.fill();

  // Olhos (brancos)
  const eyeOffsetX = 5;
  const eyeOffsetY = -4;

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx - eyeOffsetX, cy + eyeOffsetY, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx + eyeOffsetX, cy + eyeOffsetY, 3, 0, Math.PI * 2);
  ctx.fill();

  // Pupilas
  ctx.fillStyle = "#222222";
  ctx.beginPath();
  ctx.arc(cx - eyeOffsetX + 1, cy + eyeOffsetY + 1, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx + eyeOffsetX + 1, cy + eyeOffsetY + 1, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Boca (sorriso)
  ctx.strokeStyle = "#224000";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy + 3, 5, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  // Antenas
  ctx.strokeStyle = "#7b3c1f";
  ctx.lineWidth = 2;

  // Antena esquerda
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy - radius);
  ctx.quadraticCurveTo(cx - 10, cy - radius - 8, cx - 8, cy - radius - 14);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx - 8, cy - radius - 14, 2, 0, Math.PI * 2);
  ctx.fillStyle = "#ff8fa3";
  ctx.fill();

  // Antena direita
  ctx.beginPath();
  ctx.moveTo(cx + 4, cy - radius);
  ctx.quadraticCurveTo(cx + 10, cy - radius - 8, cx + 8, cy - radius - 14);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx + 8, cy - radius - 14, 2, 0, Math.PI * 2);
  ctx.fillStyle = "#ff8fa3";
  ctx.fill();
}

// =========================
// Cores utilitárias
// =========================
function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function lightenColor(rgbString, amount) {
  const [r, g, b] = parseRgb(rgbString);
  return `rgb(${clamp(r + amount)}, ${clamp(g + amount)}, ${clamp(b + amount)})`;
}

function darkenColor(rgbString, amount) {
  const [r, g, b] = parseRgb(rgbString);
  return `rgb(${clamp(r - amount)}, ${clamp(g - amount)}, ${clamp(b - amount)})`;
}

function clamp(v) {
  return Math.max(0, Math.min(255, v));
}

function parseRgb(rgbString) {
  // "rgb(123, 45, 67)" -> [123, 45, 67]
  return rgbString
    .replace("rgb(", "")
    .replace(")", "")
    .split(",")
    .map((n) => parseInt(n.trim(), 10));
}

// =========================
// Comida (maçã)
// =========================
function drawFood() {
  const centerX = food.x * tileSize + tileSize / 2;
  const centerY = food.y * tileSize + tileSize / 2;
  const radius = tileSize / 2 - 3;

  // Corpo da maçã (usa a cor aleatória como base)
  const bodyGradient = ctx.createRadialGradient(
    centerX - 2, centerY - 2, radius * 0.2,
    centerX, centerY, radius
  );
  bodyGradient.addColorStop(0, lightenColor(food.color, 40));
  bodyGradient.addColorStop(1, darkenColor(food.color, 20));

  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  // Talinho
  ctx.strokeStyle = "#5b3b1a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY - radius);
  ctx.lineTo(centerX, centerY - radius - 5);
  ctx.stroke();

  // Folhinha
  ctx.fillStyle = "#3da35a";
  ctx.beginPath();
  ctx.ellipse(
    centerX + 4,
    centerY - radius - 4,
    4,
    7,
    -Math.PI / 6,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

// =========================
// Controles de teclado
// =========================
document.addEventListener("keydown", (e) => {
  switch (e.key) {
    case "ArrowUp":
      if (direction.y === 1) break;
      nextDirection = { x: 0, y: -1 };
      break;
    case "ArrowDown":
      if (direction.y === -1) break;
      nextDirection = { x: 0, y: 1 };
      break;
    case "ArrowLeft":
      if (direction.x === 1) break;
      nextDirection = { x: -1, y: 0 };
      break;
    case "ArrowRight":
      if (direction.x === -1) break;
      nextDirection = { x: 1, y: 0 };
      break;
    case " ":
      togglePause();
      break;
  }
});

// =========================
// Botão de pausa
// =========================
function togglePause() {
  paused = !paused;
  pauseBtn.textContent = paused ? "Retomar" : "Pausar";
}

pauseBtn.addEventListener("click", togglePause);

// =========================
// Funções auxiliares extras
// =========================
function randomColor() {
  const r = 120 + Math.floor(Math.random() * 135);
  const g = 50 + Math.floor(Math.random() * 120);
  const b = 50 + Math.floor(Math.random() * 120);
  return `rgb(${r}, ${g}, ${b})`;
}

function draw() {
  clearCanvas();
  drawGrid();
  drawSnake();
  drawFood();
}

// =========================
// Início do jogo
// =========================
resetGame();
startLoop();
