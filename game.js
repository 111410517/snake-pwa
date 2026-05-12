const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const scoreContainer = document.getElementById('score-container');
const highScoreElement = document.getElementById('high-score');
const finalScoreElement = document.getElementById('finalScore');
const modal = document.getElementById('gameOverModal');
const pauseOverlay = document.getElementById('pauseOverlay');
const restartBtn = document.getElementById('btn-restart');
const pauseBtn = document.getElementById('btn-pause');
const resumeBtn = document.getElementById('btn-resume');

// Game Constants
const GRID_SIZE = 20;
let TILE_COUNT = 20;
let baseSpeed = 120;
let gameSpeed = baseSpeed;

// Game State
let snake = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
let food = { x: 5, y: 5 };
let dx = 0;
let dy = -1;
let nextDx = 0;
let nextDy = -1;
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let isPaused = false;
let isGameOver = false;
let gameLoop;
let particles = [];

highScoreElement.textContent = highScore;

// Particle System
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = Math.random() * 3 + 2;
        this.speedX = (Math.random() - 0.5) * 8;
        this.speedY = (Math.random() - 0.5) * 8;
        this.life = 1;
        this.decay = Math.random() * 0.02 + 0.02;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life -= this.decay;
    }
    draw() {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// Initialize Canvas Size
function initCanvas() {
    const containerSize = Math.min(window.innerWidth - 40, 460);
    canvas.width = containerSize;
    canvas.height = containerSize;
    TILE_COUNT = Math.floor(containerSize / GRID_SIZE);
}

// Game Logic
function moveSnake() {
    if (isPaused || isGameOver) return;

    dx = nextDx;
    dy = nextDy;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall Collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        return gameOver();
    }

    // Self Collision
    if (snake.some((segment, index) => index !== 0 && segment.x === head.x && segment.y === head.y)) {
        return gameOver();
    }

    snake.unshift(head);

    // Food Collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        updateScoreUI();
        triggerHaptic(50);
        createExplosion(
            food.x * GRID_SIZE + GRID_SIZE / 2,
            food.y * GRID_SIZE + GRID_SIZE / 2,
            '#ff3366'
        );
        createFood();
        
        // Dynamic Speed
        if (gameSpeed > 60) {
            clearInterval(gameLoop);
            gameSpeed = Math.max(60, baseSpeed - Math.floor(score / 50) * 5);
            gameLoop = setInterval(gameStep, gameSpeed);
        }
    } else {
        snake.pop();
    }
}

function updateScoreUI() {
    scoreElement.textContent = score;
    scoreContainer.classList.remove('score-animate');
    void scoreContainer.offsetWidth; // Trigger reflow
    scoreContainer.classList.add('score-animate');
    
    if (score > highScore) {
        highScore = score;
        highScoreElement.textContent = highScore;
        localStorage.setItem('snakeHighScore', highScore);
    }
}

function createFood() {
    food = {
        x: Math.floor(Math.random() * TILE_COUNT),
        y: Math.floor(Math.random() * TILE_COUNT)
    };
    if (snake.some(segment => segment.x === food.x && segment.y === food.y)) {
        createFood();
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Subtle Grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= TILE_COUNT; i++) {
        ctx.beginPath(); ctx.moveTo(i * GRID_SIZE, 0); ctx.lineTo(i * GRID_SIZE, canvas.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * GRID_SIZE); ctx.lineTo(canvas.width, i * GRID_SIZE); ctx.stroke();
    }

    // Draw Particles
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => { p.update(); p.draw(); });

    // Draw Food with Glow
    const foodX = food.x * GRID_SIZE + GRID_SIZE / 2;
    const foodY = food.y * GRID_SIZE + GRID_SIZE / 2;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff3366';
    ctx.fillStyle = '#ff3366';
    ctx.beginPath();
    ctx.arc(foodX, foodY, GRID_SIZE / 2 - 3, 0, Math.PI * 2);
    ctx.fill();

    // Draw Snake
    snake.forEach((segment, index) => {
        const isHead = index === 0;
        const isTail = index === snake.length - 1;
        
        ctx.shadowBlur = isHead ? 25 : 10;
        ctx.shadowColor = isHead ? '#00ff88' : '#00ddeb';
        ctx.fillStyle = isHead ? '#00ff88' : '#00ddeb';
        
        const x = segment.x * GRID_SIZE + 2;
        const y = segment.y * GRID_SIZE + 2;
        const size = GRID_SIZE - 4;
        const radius = isHead ? 8 : 4;

        drawRoundedRect(ctx, x, y, size, size, radius);
        
        // Draw Eyes on head
        if (isHead) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#0a0e14';
            const eyeSize = 3;
            // Position eyes based on direction
            let eyeX1, eyeY1, eyeX2, eyeY2;
            if (dx === 1) { // Right
                eyeX1 = x + size - 6; eyeY1 = y + 4;
                eyeX2 = x + size - 6; eyeY2 = y + size - 7;
            } else if (dx === -1) { // Left
                eyeX1 = x + 6; eyeY1 = y + 4;
                eyeX2 = x + 6; eyeY2 = y + size - 7;
            } else if (dy === -1) { // Up
                eyeX1 = x + 4; eyeY1 = y + 6;
                eyeX2 = x + size - 7; eyeY2 = y + 6;
            } else { // Down
                eyeX1 = x + 4; eyeY1 = y + size - 6;
                eyeX2 = x + size - 7; eyeY2 = y + size - 6;
            }
            ctx.beginPath(); ctx.arc(eyeX1, eyeY1, eyeSize, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(eyeX2, eyeY2, eyeSize, 0, Math.PI * 2); ctx.fill();
        }
    });
    ctx.shadowBlur = 0;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
}

function gameStep() {
    moveSnake();
    draw();
}

function gameOver() {
    isGameOver = true;
    finalScoreElement.textContent = score;
    modal.classList.add('active');
    triggerHaptic([100, 50, 100]);
    clearInterval(gameLoop);
}

function togglePause() {
    if (isGameOver) return;
    isPaused = !isPaused;
    if (isPaused) {
        pauseOverlay.classList.add('active');
        pauseBtn.textContent = 'RESUME';
    } else {
        pauseOverlay.classList.remove('active');
        pauseBtn.textContent = 'PAUSE';
    }
}

function resetGame() {
    snake = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
    dx = 0; dy = -1; nextDx = 0; nextDy = -1;
    score = 0; gameSpeed = baseSpeed;
    scoreElement.textContent = score;
    isPaused = false; isGameOver = false;
    modal.classList.remove('active');
    pauseOverlay.classList.remove('active');
    pauseBtn.textContent = 'PAUSE';
    createFood();
    clearInterval(gameLoop);
    gameLoop = setInterval(gameStep, gameSpeed);
}

function triggerHaptic(pattern) {
    if ('vibrate' in navigator) {
        navigator.vibrate(pattern);
    }
}

// Input Handling
const handleInput = (key) => {
    if (isPaused || isGameOver) return;
    switch (key) {
        case 'ArrowUp': case 'w': if (dy !== 1) { nextDx = 0; nextDy = -1; } break;
        case 'ArrowDown': case 's': if (dy !== -1) { nextDx = 0; nextDy = 1; } break;
        case 'ArrowLeft': case 'a': if (dx !== 1) { nextDx = -1; nextDy = 0; } break;
        case 'ArrowRight': case 'd': if (dx !== -1) { nextDx = 1; nextDy = 0; } break;
    }
};

window.addEventListener('keydown', e => handleInput(e.key));

// Swipe Detection
let touchStartX = 0;
let touchStartY = 0;
canvas.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: true });

canvas.addEventListener('touchend', e => {
    const dxTouch = e.changedTouches[0].clientX - touchStartX;
    const dyTouch = e.changedTouches[0].clientY - touchStartY;
    const absX = Math.abs(dxTouch);
    const absY = Math.abs(dyTouch);

    if (Math.max(absX, absY) > 30) {
        if (absX > absY) {
            handleInput(dxTouch > 0 ? 'ArrowRight' : 'ArrowLeft');
        } else {
            handleInput(dyTouch > 0 ? 'ArrowDown' : 'ArrowUp');
        }
    }
}, { passive: true });

// UI Listeners
document.getElementById('ctrl-up').addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('ArrowUp'); });
document.getElementById('ctrl-down').addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('ArrowDown'); });
document.getElementById('ctrl-left').addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('ArrowLeft'); });
document.getElementById('ctrl-right').addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('ArrowRight'); });

pauseBtn.addEventListener('click', togglePause);
resumeBtn.addEventListener('click', togglePause);
restartBtn.addEventListener('click', resetGame);

window.addEventListener('resize', initCanvas);

// Start
initCanvas();
createFood();
gameLoop = setInterval(gameStep, gameSpeed);
