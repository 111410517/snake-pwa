/**
 * Minimalist Snake Game Logic
 */

class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('high-score');
        this.overlay = document.getElementById('overlay');
        this.overlayTitle = document.getElementById('overlay-title');
        this.overlayMessage = document.getElementById('overlay-message');
        this.startBtn = document.getElementById('start-btn');

        // Game Constants
        this.gridSize = 20;
        this.baseSpeed = 120; // ms
        
        // Game State
        this.snake = [];
        this.food = { x: 0, y: 0 };
        this.direction = 'right';
        this.nextDirection = 'right';
        this.score = 0;
        this.highScore = localStorage.getItem('snake-high-score') || 0;
        this.gameRunning = false;
        this.gameLoop = null;
        this.particles = [];
        this.shakeTimer = 0;

        // Init
        this.init();
    }

    init() {
        this.highScoreElement.textContent = this.pad(this.highScore);
        this.resize();
        window.addEventListener('resize', () => this.resize());
        
        // Controls
        this.setupControls();
        
        this.startBtn.addEventListener('click', () => this.startGame());
        
        // Initial Draw
        this.draw();
    }

    resize() {
        const container = document.getElementById('game-container');
        const size = Math.min(container.clientWidth, container.clientHeight);
        
        // Keep it square and aligned to grid
        const pixels = Math.floor(size / this.gridSize) * this.gridSize;
        this.canvas.width = pixels;
        this.canvas.height = pixels;
        this.tileCount = pixels / this.gridSize;
        
        if (!this.gameRunning) this.draw();
    }

    setupControls() {
        // Keyboard
        window.addEventListener('keydown', (e) => {
            const key = e.key;
            if (['ArrowUp', 'w', 'W'].includes(key) && this.direction !== 'down') this.nextDirection = 'up';
            if (['ArrowDown', 's', 'S'].includes(key) && this.direction !== 'up') this.nextDirection = 'down';
            if (['ArrowLeft', 'a', 'A'].includes(key) && this.direction !== 'right') this.nextDirection = 'left';
            if (['ArrowRight', 'd', 'D'].includes(key) && this.direction !== 'left') this.nextDirection = 'right';
            
            if (!this.gameRunning && key === ' ') this.startGame();
        });

        // Swipe (Touch)
        let touchStartX = 0;
        let touchStartY = 0;

        window.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        window.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = e.changedTouches[0].clientY - touchStartY;
            const absDx = Math.abs(dx);
            const absDy = Math.abs(dy);

            if (Math.max(absDx, absDy) > 20) {
                if (absDx > absDy) {
                    if (dx > 0 && this.direction !== 'left') this.nextDirection = 'right';
                    else if (dx < 0 && this.direction !== 'right') this.nextDirection = 'left';
                } else {
                    if (dy > 0 && this.direction !== 'up') this.nextDirection = 'down';
                    else if (dy < 0 && this.direction !== 'down') this.nextDirection = 'up';
                }
            }
        }, { passive: true });
    }

    startGame() {
        this.snake = [
            { x: 5, y: 10 },
            { x: 4, y: 10 },
            { x: 3, y: 10 }
        ];
        this.direction = 'right';
        this.nextDirection = 'right';
        this.score = 0;
        this.scoreElement.textContent = this.pad(0);
        this.gameRunning = true;
        this.overlay.classList.add('hidden');
        this.spawnFood();
        
        if (this.gameLoop) clearInterval(this.gameLoop);
        this.runLoop();
    }

    runLoop() {
        const loop = () => {
            if (!this.gameRunning) return;
            this.update();
            this.draw();
            
            // Dynamic speed based on score
            const speed = Math.max(60, this.baseSpeed - Math.floor(this.score / 5) * 5);
            setTimeout(loop, speed);
        };
        loop();
    }

    update() {
        this.direction = this.nextDirection;
        const head = { ...this.snake[0] };

        if (this.direction === 'up') head.y--;
        else if (this.direction === 'down') head.y++;
        else if (this.direction === 'left') head.x--;
        else if (this.direction === 'right') head.x++;

        // Collision: Wall
        if (head.x < 0 || head.x >= this.tileCount || head.y < 0 || head.y >= this.tileCount) {
            this.gameOver();
            return;
        }

        // Collision: Self
        if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            this.gameOver();
            return;
        }

        this.snake.unshift(head);

        // Food Check
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.scoreElement.textContent = this.pad(this.score);
            this.createParticles(this.food.x * this.gridSize + this.gridSize/2, this.food.y * this.gridSize + this.gridSize/2);
            this.spawnFood();
        } else {
            this.snake.pop();
        }

        // Update Particles
        this.particles = this.particles.filter(p => p.life > 0);
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.05;
        });

        // Shake
        if (this.shakeTimer > 0) this.shakeTimer--;
    }

    spawnFood() {
        while (true) {
            const x = Math.floor(Math.random() * this.tileCount);
            const y = Math.floor(Math.random() * this.tileCount);
            if (!this.snake.some(s => s.x === x && s.y === y)) {
                this.food = { x, y };
                break;
            }
        }
    }

    gameOver() {
        this.gameRunning = false;
        this.shakeTimer = 10;
        document.getElementById('game-container').classList.add('shake');
        setTimeout(() => {
            document.getElementById('game-container').classList.remove('shake');
        }, 400);

        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snake-high-score', this.highScore);
            this.highScoreElement.textContent = this.pad(this.highScore);
        }

        this.overlayTitle.textContent = 'GAME OVER';
        this.overlayMessage.textContent = `最終得分: ${this.score}`;
        this.startBtn.textContent = '再試一次';
        this.overlay.classList.remove('hidden');
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw Food
        this.ctx.fillStyle = '#E53E3E';
        const r = this.gridSize / 4;
        this.roundRect(this.food.x * this.gridSize + 2, this.food.y * this.gridSize + 2, this.gridSize - 4, this.gridSize - 4, r);

        // Draw Snake
        this.snake.forEach((segment, index) => {
            this.ctx.fillStyle = index === 0 ? '#2D3748' : '#4A5568';
            const padding = index === 0 ? 1 : 2;
            const r = index === 0 ? 6 : 4;
            this.roundRect(
                segment.x * this.gridSize + padding, 
                segment.y * this.gridSize + padding, 
                this.gridSize - padding * 2, 
                this.gridSize - padding * 2, 
                r
            );
        });

        // Draw Particles
        this.particles.forEach(p => {
            this.ctx.fillStyle = `rgba(229, 62, 62, ${p.life})`;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    roundRect(x, y, w, h, r) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + r, y);
        this.ctx.arcTo(x + w, y, x + w, y + h, r);
        this.ctx.arcTo(x + w, y + h, x, y + h, r);
        this.ctx.arcTo(x, y + h, x, y, r);
        this.ctx.arcTo(x, y, x + w, y, r);
        this.ctx.fill();
    }

    createParticles(x, y) {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                life: 1.0,
                size: Math.random() * 3 + 2
            });
        }
    }

    pad(num) {
        return num.toString().padStart(3, '0');
    }
}

// Start Application
window.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});
