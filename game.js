// Game variables
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score');
const livesDisplay = document.getElementById('lives');
const levelDisplay = document.getElementById('level');
const timerDisplay = document.getElementById('timer');
const gameStatus = document.getElementById('gameStatus');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const difficultySelect = document.getElementById('difficulty');

// Game state
let game = {
    score: 0,
    lives: 10,
    level: 1,
    timeLeft: 60,
    isRunning: false,
    isPaused: false,
    gameOver: false,
    zombies: [],
    lastSpawnTime: 0,
    spawnInterval: 2000, // ms
    gameLoopId: null,
    highScore: localStorage.getItem('zombieHighScore') || 0,
    difficulty: 'medium'
};

// Difficulty settings
const difficultySettings = {
    easy: { zombieSpeed: 1, spawnInterval: 2500, lives: 15 },
    medium: { zombieSpeed: 1.5, spawnInterval: 2000, lives: 10 },
    hard: { zombieSpeed: 2, spawnInterval: 1500, lives: 5 }
};

// Zombie class
class Zombie {
    constructor() {
        this.width = 40;
        this.height = 60;
        this.x = canvas.width;
        this.y = Math.random() * (canvas.height - this.height);
        this.speed = difficultySettings[game.difficulty].zombieSpeed + (game.level * 0.2);
        this.color = this.getZombieColor();
        this.health = 100;
    }

    getZombieColor() {
        const colors = ['#2ed573', '#ffa502', '#ff4757', '#5352ed'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        this.x -= this.speed;
        
        // Zombie animation effect
        this.y += Math.sin(Date.now() / 200) * 0.5;
    }

    draw() {
        // Draw zombie body
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Draw zombie head
        ctx.fillStyle = '#7bed9f';
        ctx.fillRect(this.x + 10, this.y - 15, 20, 20);
        
        // Draw eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 15, this.y - 10, 3, 3);
        ctx.fillRect(this.x + 25, this.y - 10, 3, 3);
        
        // Draw health bar
        ctx.fillStyle = '#ff4757';
        ctx.fillRect(this.x, this.y - 5, this.width, 3);
        ctx.fillStyle = '#2ed573';
        ctx.fillRect(this.x, this.y - 5, (this.health / 100) * this.width, 3);
    }

    isClicked(mouseX, mouseY) {
        return mouseX >= this.x && mouseX <= this.x + this.width &&
               mouseY >= this.y && mouseY <= this.y + this.height;
    }
}

// Initialize game
function initGame() {
    game.score = 0;
    game.level = 1;
    game.timeLeft = 60;
    game.gameOver = false;
    game.zombies = [];
    game.lastSpawnTime = 0;
    game.difficulty = difficultySelect.value;
    game.lives = difficultySettings[game.difficulty].lives;
    game.spawnInterval = difficultySettings[game.difficulty].spawnInterval;
    
    updateDisplays();
    gameStatus.innerHTML = '<p>Click "Start Game" to begin your zombie defense!</p>';
    gameStatus.className = 'game-status';
}

// Update all displays
function updateDisplays() {
    scoreDisplay.textContent = game.score;
    livesDisplay.textContent = game.lives;
    levelDisplay.textContent = game.level;
    timerDisplay.textContent = game.timeLeft;
    
    // Update high score in background if needed
    if (game.score > game.highScore) {
        game.highScore = game.score;
        localStorage.setItem('zombieHighScore', game.highScore);
    }
}

// Spawn a new zombie
function spawnZombie() {
    const currentTime = Date.now();
    if (currentTime - game.lastSpawnTime > game.spawnInterval) {
        game.zombies.push(new Zombie());
        game.lastSpawnTime = currentTime;
        
        // Gradually decrease spawn interval
        game.spawnInterval = Math.max(500, game.spawnInterval - 10);
    }
}

// Update game logic
function update() {
    if (!game.isRunning || game.isPaused || game.gameOver) return;
    
    // Spawn zombies
    spawnZombie();
    
    // Update zombies
    for (let i = game.zombies.length - 1; i >= 0; i--) {
        const zombie = game.zombies[i];
        zombie.update();
        
        // Remove zombies that reached the base
        if (zombie.x < 0) {
            game.zombies.splice(i, 1);
            game.lives--;
            
            if (game.lives <= 0) {
                endGame(false);
                return;
            }
        }
    }
    
    // Update timer
    game.timeLeft -= 0.016; // Approximately 60 FPS
    
    if (game.timeLeft <= 0) {
        levelUp();
    }
    
    updateDisplays();
}

// Draw everything
function render() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background
    ctx.fillStyle = '#0c0c14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw base (left side)
    ctx.fillStyle = 'rgba(255, 71, 87, 0.3)';
    ctx.fillRect(0, 0, 20, canvas.height);
    
    // Draw grid pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    
    for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    
    for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
    
    // Draw zombies
    game.zombies.forEach(zombie => zombie.draw());
    
    // Draw base text
    ctx.fillStyle = '#ff4757';
    ctx.font = 'bold 16px Arial';
    ctx.fillText('YOUR BASE', 10, 30);
    
    // Draw high score
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = '14px Arial';
    ctx.fillText(`High Score: ${game.highScore}`, canvas.width - 120, 30);
    
    // Draw game status if paused
    if (game.isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#1e90ff';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('GAME PAUSED', canvas.width / 2, canvas.height / 2);
        ctx.font = '20px Arial';
        ctx.fillText('Click "Resume" to continue', canvas.width / 2, canvas.height / 2 + 40);
        ctx.textAlign = 'left';
    }
}

// Game loop
function gameLoop() {
    update();
    render();
    
    if (game.isRunning && !game.gameOver) {
        requestAnimationFrame(gameLoop);
    }
}

// Handle zombie clicks
canvas.addEventListener('click', (e) => {
    if (!game.isRunning || game.isPaused || game.gameOver) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Check for zombie clicks
    for (let i = game.zombies.length - 1; i >= 0; i--) {
        if (game.zombies[i].isClicked(mouseX, mouseY)) {
            // Remove zombie and add score
            game.zombies.splice(i, 1);
            game.score += 10;
            
            // Add visual feedback
            ctx.fillStyle = '#2ed573';
            ctx.font = 'bold 24px Arial';
            ctx.fillText('+10', mouseX - 20, mouseY - 10);
            
            updateDisplays();
            return;
        }
    }
});

// Level up
function levelUp() {
    game.level++;
    game.timeLeft = 60;
    gameStatus.innerHTML = `<p class="win">Level ${game.level - 1} Complete! Starting Level ${game.level}</p>`;
    
    // Clear all zombies
    game.zombies = [];
    
    // Make game harder
    game.spawnInterval = Math.max(500, game.spawnInterval - 200);
    
    updateDisplays();
}

// End game
function endGame(win) {
    game.isRunning = false;
    game.gameOver = true;
    
    if (win) {
        gameStatus.innerHTML = `<p class="win">🎉 You Win! Final Score: ${game.score}</p>`;
    } else {
        gameStatus.innerHTML = `<p class="lose">💀 Game Over! Final Score: ${game.score}</p>`;
    }
    
    // Update high score
    if (game.score > game.highScore) {
        game.highScore = game.score;
        localStorage.setItem('zombieHighScore', game.highScore);
        gameStatus.innerHTML += `<p class="win">🏆 New High Score!</p>`;
    }
}

// Button event listeners
startBtn.addEventListener('click', () => {
    if (!game.isRunning) {
        initGame();
        game.isRunning = true;
        game.isPaused = false;
        startBtn.innerHTML = '<i class="fas fa-play"></i> Game Running';
        startBtn.disabled = true;
        gameStatus.innerHTML = '<p>Defend your base! Click zombies to eliminate them!</p>';
        gameLoop();
    }
});

restartBtn.addEventListener('click', () => {
    initGame();
    game.isRunning = true;
    game.isPaused = false;
    startBtn.innerHTML = '<i class="fas fa-play"></i> Start Game';
    startBtn.disabled = false;
    gameLoop();
});

pauseBtn.addEventListener('click', () => {
    if (game.isRunning && !game.gameOver) {
        game.isPaused = !game.isPaused;
        pauseBtn.innerHTML = game.isPaused ? 
            '<i class="fas fa-play"></i> Resume' : 
            '<i class="fas fa-pause"></i> Pause';
        
        if (!game.isPaused) {
            gameLoop();
        }
    }
});

// Difficulty change
difficultySelect.addEventListener('change', () => {
    if (!game.isRunning) {
        game.difficulty = difficultySelect.value;
    }
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'p') {
        pauseBtn.click();
    } else if (e.key === 'r') {
        restartBtn.click();
    } else if (e.key === 's') {
        if (!game.isRunning) startBtn.click();
    }
});

// Initialize game on load
window.addEventListener('load', () => {
    initGame();
    render();
    
    // Update demo link with actual deployment if available
    const demoLink = document.getElementById('demoLink');
    // You can set this to your actual deployment URL
    // demoLink.href = "https://yourusername.github.io/zombie-clicker-defense";
    demoLink.textContent = "Add your deployment link in game.js";
});