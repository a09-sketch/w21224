const drinks = [
  {
    id: 'pearl-milk',
    name: '黑糖珍珠鮮奶',
    badge: '鎮店招牌',
    image: './images/drink-pearl-milk.jpg',
    desc: '手炒黑糖蜜裹住晶瑩 Q 彈的珍珠，沖入台灣小農鮮乳，呈現迷人的虎紋漸層。',
    priceM: 65,
    priceL: 80,
    tag: '推薦：微糖・微冰'
  },
  {
    id: 'roasted-milk',
    name: '黑糖烤奶',
    badge: '人氣必點',
    image: './images/drink-roasted-milk.jpg',
    desc: '炭焙茶香遇上慢火焦糖，入口溫潤不膩，尾韻帶著淡淡的烘焙香氣。',
    priceM: 60,
    priceL: 75,
    tag: '推薦：三分糖・少冰'
  },
  {
    id: 'winter-melon',
    name: '黑糖冬瓜茶',
    badge: '清爽古早味',
    image: './images/drink-winter-melon.jpg',
    desc: '古早味冬瓜磚結合台灣黑糖熬煮，清澈琥珀茶湯喝起來沁涼又解膩。',
    priceM: 45,
    priceL: 55,
    tag: '推薦：固定甜度・微冰'
  },
  {
    id: 'ginger-milk',
    name: '黑糖薑母鮮奶',
    badge: '暖身限定',
    image: './images/drink-ginger-milk.jpg',
    desc: '老薑慢熬出溫柔辛香，融合黑糖甜味與綿密熱鮮奶，微涼天氣來一杯剛剛好。',
    priceM: 70,
    priceL: 85,
    tag: '推薦：微糖・熱飲'
  },
  {
    id: 'grass-jelly',
    name: '黑糖仙草凍奶',
    badge: '口感豐富',
    image: './images/drink-grass-jelly.jpg',
    desc: '滑嫩烏黑的仙草凍沉在杯底，配上黑糖鮮奶的厚實奶香，每一口都清爽滑順。',
    priceM: 60,
    priceL: 75,
    tag: '推薦：微糖・去冰'
  },
  {
    id: 'boba-latte',
    name: '黑糖脆波波拿鐵',
    badge: '大人味推薦',
    image: './images/drink-boba-latte.jpg',
    desc: '微苦濃縮咖啡與黑糖焦香交織，加上彈牙脆波波，為午後注入剛剛好的精神。',
    priceM: 75,
    priceL: 90,
    tag: '推薦：無額外加糖・微冰'
  }
];

const quizQuestions = [
  {
    key: 'mood',
    question: '今天現在，你的心情比較接近哪一種？',
    options: [
      { value: 'classic', label: '想好好犒賞自己，來點經典幸福感' },
      { value: 'refresh', label: '想清爽解膩、讓思緒輕盈一點' },
      { value: 'boost', label: '有點累了，需要一點微苦提神' }
    ]
  },
  {
    key: 'base',
    question: '你比較喜歡哪種基底風味？',
    options: [
      { value: 'milk', label: '濃郁奶香（鮮乳控）' },
      { value: 'tea', label: '茶香／古早味（順口不膩）' }
    ]
  },
  {
    key: 'temp',
    question: '現在想喝冷的還是熱的？',
    options: [
      { value: 'cold', label: '冰冰涼涼最過癮' },
      { value: 'warm', label: '溫溫熱熱最療癒' }
    ]
  }
];

const quizState = {
  step: 0,
  answers: {}
};

function renderMenu() {
  const menuGrid = document.getElementById('menuGrid');
  if (!menuGrid) return;

  menuGrid.innerHTML = drinks
    .map(
      (drink) => `
      <article class="drink-card">
        <div class="drink-media">
          <img src="${drink.image}" alt="${drink.name}" loading="lazy" />
          <span class="drink-badge">${drink.badge}</span>
        </div>
        <div class="drink-body">
          <div class="drink-title-row">
            <h3>${drink.name}</h3>
          </div>
          <p class="drink-desc">${drink.desc}</p>
          <div class="drink-meta">
            <span class="drink-price">M $${drink.priceM} ／ L $${drink.priceL}</span>
            <span class="drink-tag">${drink.tag}</span>
          </div>
        </div>
      </article>
    `
    )
    .join('');
}

function getRecommendation(answers) {
  if (answers.mood === 'boost') {
    return {
      drink: drinks.find((d) => d.id === 'boba-latte'),
      sweetness: '不額外加糖',
      ice: answers.temp === 'warm' ? '溫熱' : '微冰',
      reason: '微微的咖啡苦韻配上黑糖焦香，加上脆波波的口感，幫你把疲憊一掃而空！'
    };
  }
  if (answers.temp === 'warm' && answers.base === 'milk') {
    return {
      drink: drinks.find((d) => d.id === 'ginger-milk'),
      sweetness: '微糖',
      ice: '熱飲',
      reason: '今天的你適合被溫柔照顧，老薑與黑糖熱鮮奶是最暖心的陪伴。'
    };
  }
  if (answers.mood === 'refresh' && answers.base === 'tea') {
    return {
      drink: drinks.find((d) => d.id === 'winter-melon'),
      sweetness: '固定甜度',
      ice: answers.temp === 'warm' ? '溫飲' : '微冰',
      reason: '清爽的古早味冬瓜與黑糖香氣，喝起來沒有負擔，瞬間找回好心情。'
    };
  }
  if (answers.mood === 'refresh' && answers.base === 'milk') {
    return {
      drink: drinks.find((d) => d.id === 'grass-jelly'),
      sweetness: '微糖',
      ice: answers.temp === 'warm' ? '去冰／常溫' : '微冰',
      reason: '滑嫩仙草凍讓濃郁黑糖鮮奶變得格外爽口，很適合想放鬆的此刻。'
    };
  }
  if (answers.base === 'tea') {
    return {
      drink: drinks.find((d) => d.id === 'roasted-milk'),
      sweetness: '三分糖',
      ice: answers.temp === 'warm' ? '熱飲' : '少冰',
      reason: '炭焙茶香平衡了黑糖的甜度，順口耐喝，是行家最愛的一杯。'
    };
  }
  return {
    drink: drinks.find((d) => d.id === 'pearl-milk'),
    sweetness: '微糖',
    ice: answers.temp === 'warm' ? '溫熱' : '微冰',
    reason: '經典永遠最對味！手炒黑糖珍珠搭配小農鮮乳，給你最紮實的幸福感。'
  };
}

function renderQuiz() {
  const quizCard = document.getElementById('quizCard');
  if (!quizCard) return;

  if (quizState.step >= quizQuestions.length) {
    const rec = getRecommendation(quizState.answers);
    quizCard.innerHTML = `
      <div class="quiz-result">
        <div class="quiz-result-img">
          <img src="${rec.drink.image}" alt="${rec.drink.name}" />
        </div>
        <div class="quiz-result-body">
          <span class="quiz-result-label">你的今日命定黑糖</span>
          <h3>${rec.drink.name}</h3>
          <div class="quiz-result-spec">
            <span>甜度：${rec.sweetness}</span>
            <span>冰塊：${rec.ice}</span>
          </div>
          <p>${rec.reason}</p>
          <button type="button" class="btn btn-outline" id="quizRestart">再測一次</button>
        </div>
      </div>
    `;

    document.getElementById('quizRestart')?.addEventListener('click', () => {
      quizState.step = 0;
      quizState.answers = {};
      renderQuiz();
    });
    return;
  }

  const current = quizQuestions[quizState.step];
  const progressPercent = ((quizState.step + 1) / quizQuestions.length) * 100;

  quizCard.innerHTML = `
    <div class="quiz-progress">
      <span>第 ${quizState.step + 1} 題 ／ 共 ${quizQuestions.length} 題</span>
      <span>${Math.round(progressPercent)}%</span>
    </div>
    <div class="quiz-bar">
      <div class="quiz-bar-fill" style="width: ${progressPercent}%"></div>
    </div>
    <h3 class="quiz-question">${current.question}</h3>
    <div class="quiz-options">
      ${current.options
        .map(
          (opt) => `
          <button type="button" class="quiz-option" data-value="${opt.value}">
            <span>${opt.label}</span>
            <span class="quiz-option-arrow">→</span>
          </button>
        `
        )
        .join('')}
    </div>
  `;

  quizCard.querySelectorAll('.quiz-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      quizState.answers[current.key] = btn.getAttribute('data-value');
      quizState.step += 1;
      renderQuiz();
    });
  });
}

function setupMobileNav() {
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('siteNav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function setupOrderModal() {
  const modal = document.getElementById('orderModal');
  const titleEl = document.getElementById('modalTitle');
  const msgEl = document.getElementById('modalMessage');
  const closeBtn = document.getElementById('modalClose');
  const confirmBtn = document.getElementById('modalConfirm');
  if (!modal || !titleEl || !msgEl) return;

  const openModal = (actionName) => {
    titleEl.textContent = `${actionName}（展示用）`;
    msgEl.textContent = `「黑糖所」是虛構的飲料店品牌，此按鈕僅用來示範互動效果，不會真的扣款或送出訂單喔！`;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  };

  document.querySelectorAll('[data-order-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal(btn.getAttribute('data-order-type') || '訂購功能');
    });
  });

  closeBtn?.addEventListener('click', closeModal);
  confirmBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
}

import { initCatchGame } from './game3d.js';

renderMenu();
renderQuiz();
setupMobileNav();
setupOrderModal();
initCatchGame();
