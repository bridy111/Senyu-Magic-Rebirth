// ===== 背景音乐配置 =====
const MUSIC = {
  dark:  'bgm-dark.mp3',   // 第1/2/3/5幕：恐怖氛围
  happy: 'bgm-happy.mp3',  // 第4/6幕：欢快游戏
  hope:  'bgm-hope.mp3'    // 第7/8幕：希望结局
};
let currentMusic = '';
let userPaused = false; // 标记用户是否手动暂停过
let musicPlaying = false;
const bgMusic = document.getElementById('bgMusic');
const musicBtn = document.getElementById('musicBtn');

function getMusicForScene(n) {
  if ([1,2,3,5,6].includes(n)) return MUSIC.dark;
  if ([4].includes(n)) return MUSIC.happy;
  if ([7,8].includes(n)) return MUSIC.hope;
  return MUSIC.dark;
}

function switchMusic(sceneN) {
  const newSrc = getMusicForScene(sceneN);
  if (currentMusic === newSrc) return; // 同组音乐不重复切换

  const wasPlaying = musicPlaying;
  bgMusic.src = newSrc;
  currentMusic = newSrc;

  // 如果用户之前没有手动暂停，切场景后继续播放新音乐
  if (wasPlaying && !userPaused) {
    bgMusic.play().then(() => {
      musicBtn.classList.remove('paused');
      musicBtn.classList.add('playing');
    }).catch(() => {});
  }
}

// ===== 场景切换 =====
function goToScene(n) {
  document.querySelectorAll('.scene').forEach(s => { s.classList.remove('active'); });
  setTimeout(() => {
    document.getElementById('scene'+n).classList.add('active');
    switchMusic(n);
    if(n===1) initScene1();
    if(n===2) initScene2();
    if(n===4) setTimeout(initPuzzle, 500);
    if(n===5) initScene5();
    if(n===6) initScene6();
    if(n===7) initScene7();
  }, 400);
}

// ===== 第1幕 =====
function initScene1() {
  const stars = document.getElementById('stars1');
  stars.innerHTML = '';
  for(let i=0;i<30;i++){
    const s = document.createElement('div');
    s.className='star';
    s.style.left=Math.random()*100+'%';
    s.style.top=Math.random()*70+'%';
    s.style.animationDelay=Math.random()*4+'s';
    s.style.animationDuration=(3+Math.random()*3)+'s';
    stars.appendChild(s);
  }
}
initScene1();
switchMusic(1); // 页面加载时根据第一幕设置音乐

// 第1幕按钮事件绑定（同时支持click和touch，避免移动端onclick失效）
const startBtn = document.getElementById('startBtn');
if (startBtn) {
  startBtn.addEventListener('click', () => goToScene(2));
  startBtn.addEventListener('touchstart', (e) => { e.preventDefault(); goToScene(2); }, { passive: false });
}

// 第2幕跳过按钮
const skipBtn = document.getElementById('skipBtn');
if (skipBtn) {
  skipBtn.addEventListener('click', () => goToScene(3));
  skipBtn.addEventListener('touchstart', (e) => { e.preventDefault(); goToScene(3); }, { passive: false });
}

// 第3幕开始挑战按钮
const challengeBtn = document.getElementById('challengeBtn');
if (challengeBtn) {
  challengeBtn.addEventListener('click', () => goToScene(4));
  challengeBtn.addEventListener('touchstart', (e) => { e.preventDefault(); goToScene(4); }, { passive: false });
}

// ===== 第2幕 =====
let storyTimer;
function initScene2() {
  clearTimeout(storyTimer);
  document.querySelectorAll('.story-line').forEach(l=>l.classList.remove('visible'));
  const lines = document.querySelectorAll('.story-line');
  let i=0;
  function showNext(){
    if(i<lines.length){
      lines[i].classList.add('visible');
      i++;
      storyTimer=setTimeout(showNext,2500);
    } else {
      storyTimer=setTimeout(()=>goToScene(3),3000);
    }
  }
  showNext();
}

// ===== 第3幕：盲盒点击放大 =====
function boxClick(el) {
  // 先恢复所有盒子
  document.querySelectorAll('#scene3 .mystery-box').forEach(function(item) {
    item.style.transform = 'scale(1)';
    item.style.zIndex = '2';
  });
  // 放大当前点击的盒子
  el.style.transform = 'scale(1.35)';
  el.style.zIndex = '5';
}

// ===== 第4幕：拼图游戏（参考game.html逻辑） =====
const GRID = 6;
const DOT_COUNT = 7;
let DOT_SIZE = 34; // 运行时从DOM读取实际尺寸
const fishTargets = [
  {x:0.50, y:0.15}, // 鱼头顶部
  {x:0.75, y:0.35}, // 鱼头右上
  {x:0.75, y:0.65}, // 鱼头右下
  {x:0.50, y:0.85}, // 鱼尾底
  {x:0.25, y:0.65}, // 鱼头左下
  {x:0.25, y:0.35}, // 鱼头左上
  {x:0.90, y:0.50}  // 鱼尾尖
];
let holeCenterList = [];
let dragDotDataList = [];
let dragActiveDom = null;
let dragStartX = 0, dragStartY = 0;
let dragOriginLeft = 0, dragOriginTop = 0;
let puzzleW = 320, puzzleH = 320;

function initPuzzle() {
  const area = document.getElementById('puzzleArea');
  const grid = document.getElementById('holeGrid');
  const container = document.getElementById('dragContainer');
  const canvas = document.getElementById('puzzleCanvas');

  grid.innerHTML = '';
  container.innerHTML = '';
  dragDotDataList = [];
  holeCenterList = [];

  // 计算尺寸
  area.style.width = '';
  area.style.height = '';
  void area.offsetWidth;
  puzzleW = area.offsetWidth || 320;
  puzzleH = area.offsetHeight || 320;
  if (puzzleW < 100) puzzleW = 320;
  if (puzzleH < 100) puzzleH = 320;
  area.style.width = puzzleW + 'px';
  area.style.height = puzzleH + 'px';
  canvas.width = puzzleW;
  canvas.height = puzzleH;

  // 生成6×6孔洞中心坐标（归一化）+ DOM
  const cellRatio = 1 / GRID;
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      const cx = cellRatio * gx + cellRatio / 2;
      const cy = cellRatio * gy + cellRatio / 2;
      holeCenterList.push({ x: cx, y: cy });
      const hole = document.createElement('div');
      hole.className = 'grid-hole';
      grid.appendChild(hole);
    }
  }

  // 生成7个蓝色磁吸点（随机放在某个孔洞上）
  fishTargets.forEach((target, idx) => {
    const randomHole = holeCenterList[Math.floor(Math.random() * holeCenterList.length)];
    const dot = document.createElement('div');
    dot.className = 'magnet-dot';
    dot.dataset.index = idx;
    container.appendChild(dot);
    // 第一个dot创建后读取实际渲染尺寸（适配移动端CSS）
    if (idx === 0) DOT_SIZE = dot.offsetWidth || 34;
    dot.style.left = (randomHole.x * puzzleW - DOT_SIZE / 2) + 'px';
    dot.style.top = (randomHole.y * puzzleH - DOT_SIZE / 2) + 'px';

    dragDotDataList.push({
      dom: dot,
      ratioX: randomHole.x,
      ratioY: randomHole.y,
      target: target
    });

    dot.addEventListener('mousedown', onDotDown);
    dot.addEventListener('touchstart', onDotDown, { passive: false });
  });

  drawConnectLine();
}

function getNearestHole(ratioX, ratioY) {
  let minDist = Infinity;
  let nearest = holeCenterList[0];
  for (let i = 0; i < holeCenterList.length; i++) {
    const h = holeCenterList[i];
    const dist = Math.hypot(ratioX - h.x, ratioY - h.y);
    if (dist < minDist) { minDist = dist; nearest = h; }
  }
  return { center: nearest, dist: minDist };
}

function onDotDown(e) {
  e.preventDefault();
  e.stopPropagation();
  const dom = e.currentTarget;
  dragActiveDom = dom;
  const touch = e.touches ? e.touches[0] : e;
  dragStartX = touch.clientX;
  dragStartY = touch.clientY;
  dragOriginLeft = parseFloat(dom.style.left);
  dragOriginTop = parseFloat(dom.style.top);

  document.addEventListener('mousemove', onDotMove);
  document.addEventListener('mouseup', onDotUp);
  document.addEventListener('touchmove', onDotMove, { passive: false });
  document.addEventListener('touchend', onDotUp);
}

function onDotMove(e) {
  if (!dragActiveDom) return;
  e.preventDefault();
  const touch = e.touches ? e.touches[0] : e;
  const offsetX = touch.clientX - dragStartX;
  const offsetY = touch.clientY - dragStartY;

  let tempLeft = dragOriginLeft + offsetX;
  let tempTop = dragOriginTop + offsetY;
  tempLeft = Math.max(-DOT_SIZE / 2, Math.min(puzzleW - DOT_SIZE / 2, tempLeft));
  tempTop = Math.max(-DOT_SIZE / 2, Math.min(puzzleH - DOT_SIZE / 2, tempTop));

  const tempRatioX = (tempLeft + DOT_SIZE / 2) / puzzleW;
  const tempRatioY = (tempTop + DOT_SIZE / 2) / puzzleH;

  const nearest = getNearestHole(tempRatioX, tempRatioY);
  dragActiveDom.style.left = (nearest.center.x * puzzleW - DOT_SIZE / 2) + 'px';
  dragActiveDom.style.top = (nearest.center.y * puzzleH - DOT_SIZE / 2) + 'px';

  const idx = parseInt(dragActiveDom.dataset.index);
  dragDotDataList[idx].ratioX = nearest.center.x;
  dragDotDataList[idx].ratioY = nearest.center.y;

  drawConnectLine();
}

function onDotUp(e) {
  if (!dragActiveDom) return;
  dragActiveDom = null;
  document.removeEventListener('mousemove', onDotMove);
  document.removeEventListener('mouseup', onDotUp);
  document.removeEventListener('touchmove', onDotMove);
  document.removeEventListener('touchend', onDotUp);
}

function drawConnectLine() {
  const canvas = document.getElementById('puzzleCanvas');
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (dragDotDataList.length < 2) return;

  ctx.strokeStyle = '#222838';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  dragDotDataList.forEach((item, i) => {
    const px = item.ratioX * w;
    const py = item.ratioY * h;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0, 100, 255, 0.08)';
  ctx.fill();
}

function resetPuzzle() {
  initPuzzle();
}

function checkPuzzle() {
  // 超大容错：只要形状大致对就能过
  const judgeErrorRange = 0.60;
  const judgeAvgErrorRange = 0.45;
  const judgeMatchRatio = 0.4;

  let matchedCount = 0;
  let totalDist = 0;

  dragDotDataList.forEach(item => {
    const dist = Math.hypot(item.ratioX - item.target.x, item.ratioY - item.target.y);
    if (dist <= judgeErrorRange) matchedCount++;
    totalDist += dist;
  });

  const total = dragDotDataList.length;
  const passByRatio = (matchedCount / total) >= judgeMatchRatio;
  const passByAvg = (totalDist / total) <= judgeAvgErrorRange;

  if (passByRatio || passByAvg) {
    document.getElementById('puzzleModal').classList.add('show');
  } else {
    const area = document.getElementById('puzzleArea');
    area.classList.remove('shake');
    void area.offsetWidth;
    area.classList.add('shake');
    setTimeout(() => area.classList.remove('shake'), 500);
  }
}

function closePuzzleModal() {
  document.getElementById('puzzleModal').classList.remove('show');
  goToScene(5);
}

// 初始化拼图
setTimeout(initPuzzle, 500);

// ===== 第5幕 =====
function initScene5() {
  const fog = document.getElementById('darkFog');
  fog.innerHTML = '';
  for(let i=0;i<15;i++){
    const p = document.createElement('div');
    p.className='fog-particle';
    p.style.left=Math.random()*100+'%';
    p.style.top=Math.random()*100+'%';
    p.style.width=(30+Math.random()*50)+'px';
    p.style.height=(30+Math.random()*50)+'px';
    p.style.animationDelay=Math.random()*8+'s';
    p.style.animationDuration=(6+Math.random()*6)+'s';
    fog.appendChild(p);
  }
  const lights = document.getElementById('goldenLights');
  lights.innerHTML = '';
  for(let i=0;i<8;i++){
    const l = document.createElement('div');
    l.className='golden-light';
    l.style.left=(20+Math.random()*60)+'%';
    l.style.top=(30+Math.random()*40)+'%';
    l.style.animationDelay=Math.random()*2+'s';
    lights.appendChild(l);
  }
}

// ===== 第6幕：戳怪兽游戏 =====
let score = 0;
let gameTimer;
let spawnTimer;

function initScene6() {
  score = 0;
  document.getElementById('score').textContent = score;
  document.getElementById('gameArea').innerHTML = '';
  document.getElementById('gameModal').classList.remove('show');
  clearInterval(collisionTimer);
  startSpawning();
  startCollision();
}

function startSpawning() {
  spawnTimer = setInterval(() => {
    if(score >= 100) { clearInterval(spawnTimer); return; }
    const count = 3 + Math.floor(Math.random()*3);
    for(let i=0;i<count;i++) spawnMonster();
  }, 1500);
}

function spawnMonster() {
  const area = document.getElementById('gameArea');
  const m = document.createElement('div');
  m.className = 'monster';
  const isAxe = Math.random() > 0.5;
  m.innerHTML = `<img src="${isAxe?'斧头怪_nobg.png':'暗影.png'}" style="width:100%;height:100%;object-fit:contain;" alt="">`;
  m.style.left = (10 + Math.random()*80) + '%';
  m.style.bottom = '-60px';
  m.style.animationDuration = (3 + Math.random()*2) + 's';
  area.appendChild(m);
  setTimeout(() => { if(m.parentNode) m.remove(); }, 5000);
}

function hitMonster(m) {
  score++;
  document.getElementById('score').textContent = score;
  const hit = document.createElement('div');
  hit.className = 'hit-effect';
  hit.style.left = m.style.left;
  hit.style.top = m.offsetTop + 'px';
  document.getElementById('gameArea').appendChild(hit);
  setTimeout(()=>hit.remove(),300);
  m.remove();
  if(score >= 100) {
    clearInterval(spawnTimer);
    clearInterval(collisionTimer);
    setTimeout(()=>document.getElementById('gameModal').classList.add('show'),500);
  }
}

// 碰撞检测：剑碰到怪兽就击杀
let swordX = 0, swordY = 0;
let collisionTimer;

function startCollision() {
  collisionTimer = setInterval(() => {
    if(score >= 100) return;
    const monsters = document.querySelectorAll('#gameArea .monster');
    for(let i = 0; i < monsters.length; i++) {
      const m = monsters[i];
      const mr = m.getBoundingClientRect();
      const mx = mr.left + mr.width / 2;
      const my = mr.top + mr.height / 2;
      const dist = Math.hypot(swordX - mx, swordY - my);
      if(dist < 45) { // 碰撞半径
        hitMonster(m);
        break;
      }
    }
  }, 50);
}

// 剑光标跟随 + 记录位置
const swordCursor = document.getElementById('swordCursor');
document.addEventListener('mousemove', e => {
  swordX = e.clientX;
  swordY = e.clientY;
  swordCursor.style.left = swordX + 'px';
  swordCursor.style.top = swordY + 'px';
});
document.addEventListener('touchmove', e => {
  swordX = e.touches[0].clientX;
  swordY = e.touches[0].clientY;
  swordCursor.style.left = swordX + 'px';
  swordCursor.style.top = swordY + 'px';
}, {passive:true});

// ===== 第7幕：结局动画 =====
function initScene7() {
  const video = document.getElementById('endingVideo');
  try {
    if (video && video.play) video.play().catch(()=>{});
  } catch(e) {}
  setTimeout(()=>goToScene(8), 15000);
}

// ===== 第8幕 =====
function shareResult() {
  const text = '我在《拯救魔法森林》中成功守护了魔法森林！快来一起挑战吧！';
  if(navigator.clipboard) {
    navigator.clipboard.writeText(text).then(()=>alert('文案已复制到剪贴板！'));
  } else {
    alert(text);
  }
}

// ===== 背景音乐控制 =====
function toggleMusic() {
  if (!currentMusic) {
    alert('请将三组mp3文件放入同目录，并修改 script.js 中 MUSIC 对象的路径');
    return;
  }
  if (musicPlaying) {
    bgMusic.pause();
    musicBtn.classList.remove('playing');
    musicBtn.classList.add('paused');
    musicPlaying = false;
    userPaused = true; // 标记用户手动暂停
  } else {
    bgMusic.play().then(() => {
      musicBtn.classList.remove('paused');
      musicBtn.classList.add('playing');
      musicPlaying = true;
      userPaused = false;
    }).catch(() => {
      console.log('播放被浏览器阻止，请点击页面任意位置后再试');
    });
  }
}

// 用户首次点击页面任意位置后，自动尝试播放（浏览器策略要求用户交互后才能播放音频）
function tryAutoPlay() {
  if (!musicPlaying && !userPaused && currentMusic) {
    bgMusic.play().then(() => {
      musicPlaying = true;
      musicBtn.classList.remove('paused');
      musicBtn.classList.add('playing');
    }).catch(() => {});
  }
  document.body.removeEventListener('click', tryAutoPlay);
  document.body.removeEventListener('touchstart', tryAutoPlay);
}
document.body.addEventListener('click', tryAutoPlay);
document.body.addEventListener('touchstart', tryAutoPlay);

// 窗口大小改变时重绘拼图
window.addEventListener('resize', () => {
  if(document.getElementById('scene4').classList.contains('active')) {
    initPuzzle();
  }
});
