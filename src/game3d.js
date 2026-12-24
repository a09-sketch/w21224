import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const GAME_DURATION = 45;
const TIER_1 = 150; // BS10 折 10 元
const TIER_2 = 260; // BS20 折 20 元
const TIER_3 = 380; // BS30 折 30 元
const GIFT_RATE = 0.001; // 禮盒刷新率 0.1%
const PLAY_HALF_WIDTH = 4.0;
const CUP_Y = -2.4;
const SPAWN_Y = 3.9;

const PRIZE_DRINKS = [
  { name: '黑糖珍珠鮮奶', code: 'GIFT-PM', color: '#5c341f' },
  { name: '黑糖烤奶', code: 'GIFT-RM', color: '#8f542c' },
  { name: '黑糖冬瓜茶', code: 'GIFT-WM', color: '#c48a3a' },
  { name: '黑糖薑母鮮奶', code: 'GIFT-GM', color: '#7a4528' },
  { name: '黑糖仙草凍奶', code: 'GIFT-GJ', color: '#3b2419' },
  { name: '黑糖脆波波拿鐵', code: 'GIFT-BL', color: '#a86b3a' }
];

function createSoundEngine() {
  let ctx = null;
  let muted = false;

  const ensureCtx = () => {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playTone = (freq, duration, type = 'sine', volume = 0.14, delay = 0) => {
    const audio = ensureCtx();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    boba() {
      playTone(523.25, 0.1, 'triangle', 0.13);
    },
    sugar() {
      playTone(659.25, 0.1, 'triangle', 0.14, 0);
      playTone(880, 0.16, 'triangle', 0.14, 0.06);
    },
    double() {
      playTone(587.33, 0.12, 'sine', 0.14, 0);
      playTone(783.99, 0.12, 'sine', 0.14, 0.07);
      playTone(1046.5, 0.22, 'sine', 0.15, 0.14);
    },
    timeBonus() {
      playTone(740, 0.12, 'sine', 0.14, 0);
      playTone(987.77, 0.18, 'sine', 0.14, 0.08);
    },
    gift() {
      playTone(523.25, 0.12, 'triangle', 0.16, 0);
      playTone(659.25, 0.12, 'triangle', 0.16, 0.08);
      playTone(783.99, 0.12, 'triangle', 0.16, 0.16);
      playTone(1046.5, 0.16, 'triangle', 0.18, 0.24);
      playTone(1318.5, 0.34, 'triangle', 0.18, 0.34);
    },
    ice() {
      playTone(220, 0.16, 'sawtooth', 0.1, 0);
      playTone(155, 0.22, 'sawtooth', 0.08, 0.08);
    },
    win() {
      playTone(523.25, 0.16, 'triangle', 0.14, 0);
      playTone(659.25, 0.16, 'triangle', 0.14, 0.1);
      playTone(783.99, 0.16, 'triangle', 0.14, 0.2);
      playTone(1046.5, 0.36, 'triangle', 0.16, 0.3);
    },
    lose() {
      playTone(392, 0.18, 'sine', 0.12, 0);
      playTone(311.13, 0.28, 'sine', 0.12, 0.14);
    },
    tick() {
      playTone(880, 0.04, 'triangle', 0.06, 0);
    }
  };
}

function createGiftMesh() {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({
    color: '#c9382e',
    roughness: 0.28,
    metalness: 0.15
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: '#f5c542',
    emissive: '#a87410',
    emissiveIntensity: 0.3,
    roughness: 0.22,
    metalness: 0.72
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.58), boxMat);
  box.castShadow = true;
  group.add(box);

  const ribbonX = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.12), ribbonMat);
  const ribbonZ = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.62), ribbonMat);
  const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), ribbonMat);
  bow.position.set(0, 0.34, 0);

  group.add(ribbonX, ribbonZ, bow);
  return group;
}

export function initCatchGame() {
  const mount = document.getElementById('gameCanvasWrap');
  const scoreEl = document.getElementById('gameScore');
  const timeEl = document.getElementById('gameTime');
  const overlayEl = document.getElementById('gameOverlay');
  const startBtn = document.getElementById('gameStartBtn');
  const statusEl = document.getElementById('gameStatusBadge');
  const buffEl = document.getElementById('gameBuffBadge');
  const muteBtn = document.getElementById('gameMuteBtn');
  const giftBadgeEl = document.getElementById('gameGiftBadge');

  if (!mount || !scoreEl || !timeEl || !overlayEl || !startBtn) return;

  const sfx = createSoundEngine();
  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      const isMuted = sfx.toggleMute();
      muteBtn.textContent = isMuted ? '🔇' : '🔊';
      muteBtn.setAttribute('aria-label', isMuted ? '開啟音效' : '關閉音效');
    });
  }

  // 建立更精緻的 Three.js 場景
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#eadac7');
  scene.fog = new THREE.Fog('#eadac7', 12, 24);

  const camera = new THREE.PerspectiveCamera(45, 16 / 10, 0.1, 100);
  camera.position.set(0, 0.65, 10.2);
  camera.lookAt(0, 0.15, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  mount.appendChild(renderer.domElement);

  // 多層次暖色打光
  scene.add(new THREE.HemisphereLight('#fff8ef', '#8f6241', 1.05));

  const keyLight = new THREE.DirectionalLight('#ffe4c4', 1.65);
  keyLight.position.set(5, 8, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#d89c62', 0.95);
  rimLight.position.set(-6, 3, -4);
  scene.add(rimLight);

  // 精緻木質吧台與背景光暈圓環
  const tableMesh = new THREE.Mesh(
    new THREE.BoxGeometry(12.6, 0.55, 4.4),
    new THREE.MeshStandardMaterial({ color: '#5c3721', roughness: 0.58, metalness: 0.08 })
  );
  tableMesh.position.set(0, -3.08, 0);
  tableMesh.receiveShadow = true;
  scene.add(tableMesh);

  const trimMesh = new THREE.Mesh(
    new THREE.BoxGeometry(12.7, 0.1, 4.48),
    new THREE.MeshStandardMaterial({ color: '#c49154', roughness: 0.35, metalness: 0.45 })
  );
  trimMesh.position.set(0, -2.79, 0);
  scene.add(trimMesh);

  const backDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.45, 64),
    new THREE.MeshBasicMaterial({ color: '#fbf4ea', transparent: true, opacity: 0.72 })
  );
  backDisc.position.set(0, 0.55, -2.4);
  scene.add(backDisc);

  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(3.45, 3.6, 64),
    new THREE.MeshBasicMaterial({ color: '#d4a36e', transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  ringMesh.position.set(0, 0.55, -2.38);
  scene.add(ringMesh);

  // 柔和漂浮的暖金微粒
  const particleCount = 32;
  const pPos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 11;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 7;
    pPos[i * 3 + 2] = -1.5 - Math.random() * 2.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: '#e8b97a', size: 0.12, transparent: true, opacity: 0.65 })
  );
  scene.add(particles);

  // 載入 Blender 匯出的 3D 模型
  const loader = new GLTFLoader();
  const models = {
    cup: null,
    boba: null,
    sugar: null,
    ice: null
  };

  const cupObj = new THREE.Group();
  cupObj.position.set(0, CUP_Y, 0);
  scene.add(cupObj);

  const loadModel = (key, url, onReady) => {
    loader.load(url, (gltf) => {
      const root = gltf.scene;
      root.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      models[key] = root;
      if (onReady) onReady(root);
    });
  };

  loadModel('cup', './models/cup.glb', (root) => {
    root.scale.setScalar(1.05);
    cupObj.clear();
    cupObj.add(root.clone());
  });
  loadModel('boba', './models/boba.glb');
  loadModel('sugar', './models/sugar_cube.glb');
  loadModel('ice', './models/ice_cube.glb');

  // 遊戲狀態
  let isPlaying = false;
  let score = 0;
  let timeLeft = GAME_DURATION;
  let elapsed = 0;
  let spawnTimer = 0;
  let doubleTimer = 0;
  let giftCount = 0;
  let targetX = 0;
  let shakeTimer = 0;
  const items = [];
  const keys = { left: false, right: false };

  const resize = () => {
    const rect = mount.getBoundingClientRect();
    const width = Math.max(rect.width, 280);
    const height = Math.max(rect.height, 260);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  resize();
  window.addEventListener('resize', resize);

  const showFloatingText = (text, variant = 'good') => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = `game-status-toast is-show is-${variant}`;
    clearTimeout(showFloatingText._t);
    showFloatingText._t = setTimeout(() => {
      statusEl.classList.remove('is-show');
    }, 750);
  };

  const spawnItem = () => {
    const roll = Math.random();
    let type = 'boba';
    let points = 10;
    const speedBoost = Math.min(3.0, elapsed * 0.08);
    let speed = 3.7 + speedBoost;

    // 禮盒超稀有刷新率：0.00134
    if (roll < GIFT_RATE) {
      type = 'gift';
      points = 30;
      speed = 3.4 + speedBoost * 0.5;
    } else if (roll > 0.96) {
      type = 'double';
      points = 15;
      speed += 0.55;
    } else if (roll > 0.92) {
      type = 'time';
      points = 0;
      speed += 0.45;
    } else if (roll > 0.68) {
      type = 'ice';
      points = -20;
      speed += 0.7;
    } else if (roll > 0.45) {
      type = 'sugar';
      points = 25;
      speed += 0.35;
    }

    let mesh;
    if (type === 'gift') {
      mesh = createGiftMesh();
    } else if (type === 'double') {
      const mat = new THREE.MeshStandardMaterial({
        color: '#ffcf40',
        emissive: '#c47b15',
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.65
      });
      mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
    } else if (type === 'time') {
      const mat = new THREE.MeshStandardMaterial({
        color: '#ff8a4c',
        emissive: '#b54418',
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.3
      });
      mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), mat);
    } else if (models[type]) {
      mesh = models[type].clone();
      mesh.scale.setScalar(type === 'boba' ? 1.05 : 0.92);
    } else {
      const color = type === 'boba' ? '#2c180f' : type === 'sugar' ? '#d4943a' : '#8ed1e8';
      const geo = type === 'boba' ? new THREE.SphereGeometry(0.32, 16, 12) : new THREE.BoxGeometry(0.5, 0.5, 0.5);
      mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.3 }));
    }

    const x = (Math.random() * 2 - 1) * (PLAY_HALF_WIDTH - 0.35);
    mesh.position.set(x, SPAWN_Y, 0);
    scene.add(mesh);

    items.push({
      mesh,
      type,
      points,
      speed,
      rotSpeed: (Math.random() - 0.5) * 4.0
    });
  };

  const clearItems = () => {
    while (items.length > 0) {
      const item = items.pop();
      scene.remove(item.mesh);
    }
  };

  const renderWheelModal = (onDone) => {
    const slice = 360 / PRIZE_DRINKS.length;
    const gradient = PRIZE_DRINKS.map(
      (d, i) => `${d.color} ${i * slice}deg ${(i + 1) * slice}deg`
    ).join(', ');

    overlayEl.innerHTML = `
      <p class="eyebrow">RARE GIFT UNLOCKED</p>
      <h3>神秘禮盒！轉動輪盤抽免費飲料</h3>
      <div class="wheel-wrap">
        <div class="wheel-pointer">▼</div>
        <div class="wheel-disc" id="prizeWheel" style="background: conic-gradient(${gradient});"></div>
      </div>
      <div id="wheelResultArea">
        <button type="button" class="btn btn-primary" id="spinWheelBtn">開始抽獎</button>
      </div>
    `;
    overlayEl.classList.remove('is-hidden');

    const spinBtn = document.getElementById('spinWheelBtn');
    const wheelEl = document.getElementById('prizeWheel');
    const resultArea = document.getElementById('wheelResultArea');

    spinBtn?.addEventListener('click', () => {
      spinBtn.disabled = true;
      const winIndex = Math.floor(Math.random() * PRIZE_DRINKS.length);
      const prize = PRIZE_DRINKS[winIndex];
      const extraSpins = 5 * 360;
      const targetAngle = extraSpins + (360 - (winIndex * slice + slice / 2));

      if (wheelEl) {
        wheelEl.style.transform = `rotate(${targetAngle}deg)`;
      }

      let ticks = 0;
      const tickTimer = setInterval(() => {
        sfx.tick();
        ticks += 1;
        if (ticks >= 12) clearInterval(tickTimer);
      }, 220);

      setTimeout(() => {
        sfx.win();
        if (resultArea) {
          resultArea.innerHTML = `
            <div class="coupon-box">
              <strong>${prize.code}</strong>
              <span>免費兌換「${prize.name}」乙杯</span>
              <button type="button" class="btn btn-primary btn-sm" data-copy="${prize.code}">複製兌換券</button>
            </div>
            <p class="game-tip">此兌換券為展示用虛構獎勵。</p>
            <button type="button" class="btn btn-outline btn-sm" id="afterWheelBtn">查看本局分數</button>
          `;
          resultArea.querySelector('[data-copy]')?.addEventListener('click', (e) => {
            const btn = e.currentTarget;
            if (navigator.clipboard) navigator.clipboard.writeText(prize.code).catch(() => {});
            btn.textContent = '已複製！';
          });
          document.getElementById('afterWheelBtn')?.addEventListener('click', onDone);
        }
      }, 3100);
    });
  };

  const showScoreOverlay = () => {
    let html = '';
    if (score >= TIER_3) {
      sfx.win();
      html = `
        <p class="eyebrow">GRAND MASTER</p>
        <h3>太神啦！總分 ${score} 分</h3>
        <p>已達成最高門檻（${TIER_3} 分），獲得示範用最高折扣碼：</p>
        <div class="coupon-box">
          <strong>BS30</strong>
          <span>折 30 元</span>
          <button type="button" class="btn btn-primary btn-sm" data-copy="BS30">複製折扣碼</button>
        </div>
        <button type="button" class="btn btn-outline" id="gameReplayBtn">再挑戰一次</button>
      `;
    } else if (score >= TIER_2) {
      sfx.win();
      const gap = TIER_3 - score;
      html = `
        <p class="eyebrow">CHALLENGE CLEARED</p>
        <h3>超強！總分 ${score} 分</h3>
        <p>距離最高門檻（${TIER_3} 分）還差 <strong>${gap} 分</strong>！先領示範折扣碼：</p>
        <div class="coupon-box">
          <strong>BS20</strong>
          <span>折 20 元</span>
          <button type="button" class="btn btn-primary btn-sm" data-copy="BS20">複製折扣碼</button>
        </div>
        <button type="button" class="btn btn-outline" id="gameReplayBtn">再挑戰一次</button>
      `;
    } else if (score >= TIER_1) {
      sfx.win();
      const gap = TIER_2 - score;
      html = `
        <p class="eyebrow">CHALLENGE CLEARED</p>
        <h3>過關！總分 ${score} 分</h3>
        <p>距離下一門檻（${TIER_2} 分）還差 <strong>${gap} 分</strong>！先領示範折扣碼：</p>
        <div class="coupon-box">
          <strong>BS10</strong>
          <span>折 10 元</span>
          <button type="button" class="btn btn-primary btn-sm" data-copy="BS10">複製折扣碼</button>
        </div>
        <button type="button" class="btn btn-outline" id="gameReplayBtn">再挑戰一次</button>
      `;
    } else {
      sfx.lose();
      const gap = TIER_1 - score;
      html = `
        <p class="eyebrow">SO CLOSE</p>
        <h3>總分 ${score} 分，還差一點！</h3>
        <p>距離達標門檻（${TIER_1} 分）還差 <strong>${gap} 分</strong>。<br />多接「金黃雙倍星」和「加時晶體」就能衝高分！</p>
        <button type="button" class="btn btn-primary" id="gameReplayBtn">再挑戰一次</button>
      `;
    }

    overlayEl.innerHTML = html;
    overlayEl.classList.remove('is-hidden');

    overlayEl.querySelector('[data-copy]')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const code = btn.getAttribute('data-copy');
      if (navigator.clipboard && code) navigator.clipboard.writeText(code).catch(() => {});
      btn.textContent = '已複製！';
    });

    document.getElementById('gameReplayBtn')?.addEventListener('click', startGame);
  };

  const showResultOverlay = () => {
    if (giftCount > 0) {
      renderWheelModal(showScoreOverlay);
    } else {
      showScoreOverlay();
    }
  };

  const startGame = () => {
    clearItems();
    score = 0;
    timeLeft = GAME_DURATION;
    elapsed = 0;
    doubleTimer = 0;
    giftCount = 0;
    spawnTimer = 0.25;
    targetX = 0;
    cupObj.position.x = 0;
    isPlaying = true;
    scoreEl.textContent = '0';
    timeEl.textContent = String(GAME_DURATION);
    if (buffEl) buffEl.classList.remove('is-active');
    if (giftBadgeEl) giftBadgeEl.classList.remove('is-active');
    overlayEl.classList.add('is-hidden');
  };

  startBtn.addEventListener('click', startGame);

  const updateTargetFromClientX = (clientX) => {
    if (!isPlaying) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    const clamped = Math.max(0, Math.min(1, ratio));
    targetX = (clamped * 2 - 1) * PLAY_HALF_WIDTH;
  };

  renderer.domElement.addEventListener('pointermove', (e) => updateTargetFromClientX(e.clientX));
  renderer.domElement.addEventListener('pointerdown', (e) => updateTargetFromClientX(e.clientX));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'ArrowRight') keys.right = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
  });

  let lastTime = performance.now();
  const animate = (now) => {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    particles.rotation.y += dt * 0.03;

    if (isPlaying) {
      elapsed += dt;
      timeLeft -= dt;

      if (doubleTimer > 0) {
        doubleTimer = Math.max(0, doubleTimer - dt);
        if (buffEl) {
          buffEl.textContent = `分數 ×2（${Math.ceil(doubleTimer)}s）`;
          buffEl.classList.add('is-active');
        }
      } else if (buffEl) {
        buffEl.classList.remove('is-active');
      }

      if (timeLeft <= 0) {
        timeLeft = 0;
        isPlaying = false;
        timeEl.textContent = '0';
        if (buffEl) buffEl.classList.remove('is-active');
        showResultOverlay();
      } else {
        timeEl.textContent = String(Math.ceil(timeLeft));
      }

      if (keys.left) targetX = Math.max(-PLAY_HALF_WIDTH, targetX - 8.5 * dt);
      if (keys.right) targetX = Math.min(PLAY_HALF_WIDTH, targetX + 8.5 * dt);

      cupObj.position.x += (targetX - cupObj.position.x) * Math.min(1, dt * 16);
      cupObj.rotation.z = (targetX - cupObj.position.x) * -0.07;

      // 稍微降低道具刷新頻率
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnItem();
        spawnTimer = Math.max(0.45, 0.88 - elapsed * 0.008);
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        item.mesh.position.y -= item.speed * dt;
        item.mesh.rotation.y += item.rotSpeed * dt;
        item.mesh.rotation.x += item.rotSpeed * 0.7 * dt;

        const dx = Math.abs(item.mesh.position.x - cupObj.position.x);
        const dy = item.mesh.position.y - (cupObj.position.y + 0.95);

        if (dx < 0.78 && dy < 0.35 && dy > -0.65) {
          const mult = doubleTimer > 0 ? 2 : 1;

          if (item.type === 'ice') {
            score = Math.max(0, score + item.points);
            shakeTimer = 0.24;
            sfx.ice();
            showFloatingText(`${item.points} 冰塊!`, 'bad');
          } else if (item.type === 'gift') {
            giftCount += 1;
            const gained = item.points * mult;
            score += gained;
            sfx.gift();
            if (giftBadgeEl) giftBadgeEl.classList.add('is-active');
            showFloatingText(`+${gained} 獲得神秘禮盒!`, 'gift');
          } else if (item.type === 'double') {
            doubleTimer = 5;
            const gained = item.points * mult;
            score += gained;
            sfx.double();
            showFloatingText(`+${gained} 雙倍分數 ×2!`, 'bonus');
          } else if (item.type === 'time') {
            timeLeft += 3;
            sfx.timeBonus();
            showFloatingText('+3 秒加時!', 'bonus');
          } else if (item.type === 'sugar') {
            const gained = item.points * mult;
            score += gained;
            sfx.sugar();
            showFloatingText(`+${gained} 金黃黑糖!`, mult > 1 ? 'bonus' : 'good');
          } else {
            const gained = item.points * mult;
            score += gained;
            sfx.boba();
            showFloatingText(`+${gained} 珍珠`, mult > 1 ? 'bonus' : 'good');
          }

          scoreEl.textContent = String(score);
          scene.remove(item.mesh);
          items.splice(i, 1);
          continue;
        }

        if (item.mesh.position.y < -4.2) {
          scene.remove(item.mesh);
          items.splice(i, 1);
        }
      }

      if (shakeTimer > 0) {
        shakeTimer -= dt;
        camera.position.x = (Math.random() - 0.5) * 0.22;
      } else {
        camera.position.x = 0;
      }
    } else {
      cupObj.rotation.y += dt * 0.55;
      cupObj.rotation.z = 0;
    }

    renderer.render(scene, camera);
  };

  requestAnimationFrame(animate);
}
