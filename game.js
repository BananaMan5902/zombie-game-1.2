const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const MAP_WIDTH = 2000;
const MAP_HEIGHT = 2000;

// Load progress
let progress = JSON.parse(localStorage.getItem('zombieGame')) || {
    score: 0,
    wave: 1,
    playerLives: 3
};

// Player
let player = {
    x: MAP_WIDTH / 2,
    y: MAP_HEIGHT / 2,
    size: 25,
    speed: 5,
    weapon: 0
};

// Bullets
let bullets = [];

// Zombies
let zombies = [];

// Walls
let walls = [];

// Houses (static obstacles)
let houses = [
    {x: 300, y: 300, w: 100, h: 80},
    {x: 800, y: 1200, w: 150, h: 100},
    {x: 1500, y: 600, w: 120, h: 90}
];

// Weapons
const weapons = [
    {name:"Pistol", size:4, speed:10, damage:1},
    {name:"Rifle", size:6, speed:15, damage:2}
];

// Keys
let keys = {};
document.addEventListener('keydown', e => keys[e.key] = true);
document.addEventListener('keyup', e => keys[e.key] = false);

// Mouse
let mouse = { x: 0, y: 0, clicked: false };
canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
});
canvas.addEventListener('mousedown', e => mouse.clicked = true);
canvas.addEventListener('mouseup', e => mouse.clicked = false);

// Spawn zombie function
function spawnZombie() {
    const types = ['normal','helmet','fast'];
    let type = types[Math.floor(Math.random()*types.length)];
    let x = Math.random() * MAP_WIDTH;
    let y = Math.random() * MAP_HEIGHT;
    let speed = type === 'fast' ? 2 + progress.wave*0.3 : 1 + progress.wave*0.2;
    let health = type === 'helmet' ? 4 : 1;
    zombies.push({x,y,size:20,type,speed,health});
}

// Shoot bullets
function shoot() {
    const angle = Math.atan2(mouse.y - canvas.height/2, mouse.x - canvas.width/2);
    const w = weapons[player.weapon];
    bullets.push({
        x: player.x + player.size/2,
        y: player.y + player.size/2,
        size: w.size,
        speed: w.speed,
        damage: w.damage,
        dx: Math.cos(angle) * w.speed,
        dy: Math.sin(angle) * w.speed
    });
}

// Build wall at mouse location
function buildWall() {
    // Wall placed where player is aiming
    walls.push({x: player.x + player.size, y: player.y + player.size, w: 40, h: 10, life: Infinity, zombiesOn:0});
}

// Update game
function update(dt) {
    // Player movement
    if(keys['w']) player.y -= player.speed;
    if(keys['s']) player.y += player.speed;
    if(keys['a']) player.x -= player.speed;
    if(keys['d']) player.x += player.speed;

    // Weapon switching
    if(keys['1']) player.weapon = 0;
    if(keys['2']) player.weapon = 1;

    // Shoot
    if(mouse.clicked) shoot();

    // Build wall
    if(keys['Shift']) buildWall();

    // Update bullets
    bullets.forEach((b,i)=>{
        b.x += b.dx;
        b.y += b.dy;
        if(b.x < 0 || b.x > MAP_WIDTH || b.y < 0 || b.y > MAP_HEIGHT) bullets.splice(i,1);
    });

    // Update zombies
    zombies.forEach((z,i)=>{
        // Move towards player
        let angle = Math.atan2(player.y - z.y, player.x - z.x);
        z.x += Math.cos(angle) * z.speed;
        z.y += Math.sin(angle) * z.speed;

        // Check bullet collisions
        bullets.forEach((b,j)=>{
            if(b.x < z.x + z.size && b.x + b.size > z.x &&
               b.y < z.y + z.size && b.y + b.size > z.y){
                z.health -= b.damage;
                bullets.splice(j,1);
                if(z.health <= 0){
                    zombies.splice(i,1);
                    progress.score += 10;
                }
            }
        });

        // Check walls
        walls.forEach(w=>{
            if(z.x < w.x + w.w && z.x + z.size > w.x &&
               z.y < w.y + w.h && z.y + z.size > w.y){
                z.x -= Math.cos(angle) * z.speed;
                z.y -= Math.sin(angle) * z.speed;
                w.zombiesOn = (w.zombiesOn||0)+1;
                // Only break wall if zombie stands on it too long
                if(w.zombiesOn>100) walls.splice(walls.indexOf(w),1);
            }
        });

        // Player collision
        if(z.x < player.x + player.size && z.x + z.size > player.x &&
           z.y < player.y + player.size && z.y + z.size > player.y){
            progress.playerLives -= 1;
            zombies.splice(i,1);
        }
    });

    // Spawn wave
    if(zombies.length === 0){
        progress.wave += 1;
        for(let i=0;i<progress.wave*5;i++) spawnZombie();
    }

    // Save progress
    localStorage.setItem('zombieGame', JSON.stringify(progress));
}

// Draw tiny zombie faces
function drawZombieFace(z){
    ctx.fillStyle = 'black';
    let eyeOffset = z.size/5;
    ctx.fillRect(z.x+eyeOffset,z.y+eyeOffset,2,2); // left eye
    ctx.fillRect(z.x+z.size-eyeOffset-2,z.y+eyeOffset,2,2); // right eye
    // random small mouth
    ctx.fillRect(z.x+z.size/2-2,z.y+z.size/2,4,1);
}

// Draw everything
function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);

    // Camera offset
    const offsetX = player.x - canvas.width/2;
    const offsetY = player.y - canvas.height/2;

    // Draw houses
    ctx.fillStyle = 'brown';
    houses.forEach(h=>ctx.fillRect(h.x-offsetX,h.y-offsetY,h.w,h.h));

    // Draw walls
    ctx.fillStyle = 'gray';
    walls.forEach(w=>ctx.fillRect(w.x-offsetX,w.y-offsetY,w.w,w.h));

    // Draw player
    ctx.fillStyle = 'blue';
    ctx.fillRect(player.x-offsetX,player.y-offsetY,player.size,player.size);

    // Draw bullets
    ctx.fillStyle = 'yellow';
    bullets.forEach(b=>ctx.fillRect(b.x-offsetX,b.y-offsetY,b.size,b.size));

    // Draw zombies
    zombies.forEach(z=>{
        ctx.fillStyle = 'green';
        ctx.fillRect(z.x-offsetX,z.y-offsetY,z.size,z.size);
        drawZombieFace({x:z.x-offsetX,y:z.y-offsetY,size:z.size});
        if(z.type==='helmet'){
            ctx.fillStyle = 'gray';
            ctx.fillRect(z.x-offsetX,z.y-offsetY,z.size,5); // helmet strip
        }
    });

    // HUD
    ctx.fillStyle = 'white';
    ctx.fillText(`Score: ${progress.score}`, 10, 20);
    ctx.fillText(`Wave: ${progress.wave}`, 10, 40);
    ctx.fillText(`Lives: ${progress.playerLives}`, 10, 60);
    ctx.fillText(`Weapon: ${weapons[player.weapon].name}`, 10, 80);
}

// Game loop
let lastTime = 0;
function gameLoop(timestamp){
    const dt = timestamp - lastTime;
    lastTime = timestamp;
    update(dt);
    draw();
    if(progress.playerLives <= 0){
        alert("Game Over! Score: "+progress.score);
        progress = {score:0,wave:1,playerLives:3};
        localStorage.setItem('zombieGame', JSON.stringify(progress));
    }
    requestAnimationFrame(gameLoop);
}

// Start initial wave
for(let i=0;i<progress.wave*5;i++) spawnZombie();
gameLoop();
