// UI Module
class PreferansUI {
  constructor(game) {
    this.game = game;
    this.selectedCardIndex = -1;
    this.animating = false;
  }

  init() {
    this.bindEvents();
    this.render();
  }

  bindEvents() {
    document.getElementById('btn-pass').addEventListener('click', () => this.game.playerPass());
    document.getElementById('btn-misere').addEventListener('click', () => this.game.playerBidMisere());
    document.getElementById('btn-bid').addEventListener('click', () => this.game.playerBid());
    document.getElementById('btn-vist').addEventListener('click', () => this.game.playerVist());
    document.getElementById('btn-pass-vist').addEventListener('click', () => this.game.playerPassVist());
    document.getElementById('btn-discard').addEventListener('click', () => this.game.playerDiscard());
    document.getElementById('btn-play').addEventListener('click', () => this.game.playerPlayCard());
    document.getElementById('btn-next-round').addEventListener('click', () => this.game.nextRound());
    document.getElementById('btn-new-game').addEventListener('click', () => this.game.newGame());
    document.getElementById('btn-rules').addEventListener('click', () => this.showModal('rules-modal'));
    document.getElementById('btn-convention').addEventListener('click', () => this.showModal('convention-modal'));
    document.getElementById('btn-score').addEventListener('click', () => this.showScoreModal());
    document.getElementById('close-rules').addEventListener('click', () => this.hideModal('rules-modal'));
    document.getElementById('close-convention').addEventListener('click', () => this.hideModal('convention-modal'));
    document.getElementById('close-score').addEventListener('click', () => this.hideModal('score-modal'));
    document.getElementById('close-mountain').addEventListener('click', () => this.hideModal('mountain-modal'));

    document.querySelectorAll('.convention-btn').forEach(btn => {
      btn.addEventListener('click', () => this.selectConvention(btn.dataset.conv));
    });

    document.querySelectorAll('.bid-level').forEach(btn => {
      btn.addEventListener('click', () => this.selectBidLevel(parseInt(btn.dataset.level)));
    });

    document.querySelectorAll('.bid-suit').forEach(btn => {
      btn.addEventListener('click', () => this.selectBidSuit(btn.dataset.suit));
    });

    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.hideModal(modal.id);
      });
    });
  }

  render() {
    this.renderScores();
    this.renderMountain();
    this.renderHands();
    this.renderTalon();
    this.renderCurrentTrick();
    this.renderGameStatus();
    this.renderControls();
    this.renderBidPanel();
  }

  renderScores() {
    const state = this.game.state;
    document.getElementById('score-player').textContent = state.scores.player || 0;
    document.getElementById('score-bot1').textContent = state.scores.bot1 || 0;
    document.getElementById('score-bot2').textContent = state.scores.bot2 || 0;
    
    const vists = state.vists || { player: 0, bot1: 0, bot2: 0 };
    document.getElementById('vist-player').textContent = vists.player || 0;
    document.getElementById('vist-bot1').textContent = vists.bot1 || 0;
    document.getElementById('vist-bot2').textContent = vists.bot2 || 0;
  }

  renderMountain() {
    const state = this.game.state;
    const mountain = state.mountain || { player: 0, bot1: 0, bot2: 0 };
    const el = document.getElementById('mountain');
    el.innerHTML = `⛰️ Гора: Вы <span>${mountain.player || 0}</span> | Бот1 <span>${mountain.bot1 || 0}</span> | Бот2 <span>${mountain.bot2 || 0}</span>`;
  }

  renderHands() {
    const state = this.game.state;
    
    // Player hand
    this.renderHand('hand-player', state.playerHand, true, state.phase === 'playing');
    
    // Bot hands (face down)
    this.renderHand('hand-bot1', state.bot1Hand, false, false, 'bot-card');
    this.renderHand('hand-bot2', state.bot2Hand, false, false, 'bot-card');
  }

  renderHand(containerId, hand, isPlayer, interactive = false, extraClass = '') {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!hand || hand.length === 0) {
      container.innerHTML = '<div class="empty-hand">—</div>';
      return;
    }
    
    hand.forEach((card, index) => {
      const cardEl = this.createCardElement(card, isPlayer, interactive, index, extraClass);
      container.appendChild(cardEl);
    });
  }

  createCardElement(card, faceUp, interactive, index, extraClass = '') {
    const div = document.createElement('div');
    div.className = `card ${extraClass} ${faceUp ? '' : 'back'}`;
    div.dataset.index = index;
    
    if (faceUp) {
      div.classList.add(card.suit === 'hearts' || card.suit === 'diamonds' ? 'red' : '');
      div.innerHTML = `
        <div class="rank">${card.rank}</div>
        <div class="suit suit-${card.suit}"></div>
        <div class="rank rank-bottom">${card.rank}</div>
      `;
      
      if (interactive) {
        div.addEventListener('click', () => this.selectCard(index));
        if (this.isCardPlayable(card, index)) {
          div.classList.add('playable');
        }
        if (index === this.selectedCardIndex) {
          div.classList.add('selected');
        }
      }
    }
    
    return div;
  }

  isCardPlayable(card, index) {
    const state = this.game.state;
    if (state.phase !== 'playing' || state.currentPlayer !== 'player') return false;
    if (this.selectedCardIndex !== -1 && this.selectedCardIndex !== index) return false;
    
    const valid = getValidPlays(state.playerHand, state.leadSuit, state.trump);
    return valid.some(c => c.id === card.id);
  }

  selectCard(index) {
    if (this.selectedCardIndex === index) {
      this.selectedCardIndex = -1;
    } else {
      this.selectedCardIndex = index;
    }
    this.renderHands();
    this.updatePlayButton();
  }

  renderTalon() {
    const state = this.game.state;
    const container = document.getElementById('talon');
    container.innerHTML = '';
    
    if (state.phase === 'talon' && state.talon && state.talon.length > 0) {
      state.talon.forEach((card, i) => {
        const cardEl = this.createCardElement(card, true, false, i);
        cardEl.classList.add('small');
        container.appendChild(cardEl);
      });
    } else if (state.talon && state.talon.length > 0) {
      for (let i = 0; i < state.talon.length; i++) {
        const cardEl = this.createCardElement({ suit: 'spades', rank: 'A' }, false, false, i);
        cardEl.classList.add('small');
        container.appendChild(cardEl);
      }
    }
  }

  renderCurrentTrick() {
    const state = this.game.state;
    const container = document.getElementById('current-trick');
    container.innerHTML = '';
    
    if (state.currentTrick && state.currentTrick.length > 0) {
      state.currentTrick.forEach((card, i) => {
        const cardEl = this.createCardElement(card, true, false, i);
        cardEl.classList.add('played');
        container.appendChild(cardEl);
      });
    } else {
      for (let i = 0; i < 3; i++) {
        const div = document.createElement('div');
        div.className = 'trick-card';
        container.appendChild(div);
      }
    }
  }

  renderGameStatus() {
    const state = this.game.state;
    const el = document.getElementById('game-status');
    let text = '';
    
    switch (state.phase) {
      case 'bidding':
        text = `Торги: ${this.getPlayerName(state.currentPlayer)}`;
        if (state.currentBid && state.currentBid.type !== 'pass') {
          text += ` | Текущая ставка: ${formatContract(state.currentBid.level, state.currentBid.suit, state.currentBid.type === 'misere')}`;
        }
        break;
      case 'talon':
        text = 'Раздача талона...';
        break;
      case 'vist':
        text = `Вист: ${this.getPlayerName(state.currentPlayer)}`;
        break;
      case 'playing':
        text = `Ходит: ${this.getPlayerName(state.currentPlayer)}`;
        if (state.trump) {
          text += ` | Козырь: ${SUIT_SYMBOLS[state.trump]}`;
        }
        break;
      case 'round_end':
        text = `Раздача окончена. ${state.roundResult || ''}`;
        break;
      case 'game_end':
        text = `Игра окончена! Победитель: ${state.winner}`;
        break;
    }
    
    el.textContent = text;
  }

  renderControls() {
    const state = this.game.state;
    
    document.getElementById('btn-pass').style.display = state.phase === 'bidding' ? 'inline-flex' : 'none';
    document.getElementById('btn-misere').style.display = (state.phase === 'bidding' && this.canBidMisere()) ? 'inline-flex' : 'none';
    document.getElementById('btn-bid').style.display = state.phase === 'bidding' ? 'inline-flex' : 'none';
    
    document.getElementById('btn-vist').style.display = state.phase === 'vist' ? 'inline-flex' : 'none';
    document.getElementById('btn-pass-vist').style.display = state.phase === 'vist' ? 'inline-flex' : 'none';
    
    document.getElementById('btn-discard').style.display = (state.phase === 'discard' && state.currentPlayer === 'player') ? 'inline-flex' : 'none';
    document.getElementById('btn-play').style.display = (state.phase === 'playing' && state.currentPlayer === 'player') ? 'inline-flex' : 'none';
    
    document.getElementById('btn-next-round').style.display = state.phase === 'round_end' ? 'inline-flex' : 'none';
    document.getElementById('btn-new-game').style.display = state.phase === 'game_end' ? 'inline-flex' : 'none';
  }

  renderBidPanel() {
    const panel = document.getElementById('bid-panel');
    const state = this.game.state;
    
    if (state.phase === 'bidding' && state.showBidPanel) {
      panel.style.display = 'block';
      this.renderBidOptions();
    } else {
      panel.style.display = 'none';
    }
  }

  renderBidOptions() {
    const state = this.game.state;
    const convention = getConvention(state.convention);
    const container = document.getElementById('bid-levels');
    container.innerHTML = '';
    
    for (let level = convention.minBid; level <= 10; level++) {
      const btn = document.createElement('button');
      btn.className = 'btn bid-btn bid-level';
      btn.dataset.level = level;
      btn.textContent = level;
      if (state.selectedBidLevel === level) btn.classList.add('active');
      container.appendChild(btn);
    }
    
    const suitContainer = document.getElementById('bid-suits');
    suitContainer.innerHTML = '';
    const suits = ['spades', 'clubs', 'diamonds', 'hearts', 'no_trump'];
    const suitNames = { spades: '♠', clubs: '♣', diamonds: '♦', hearts: '♥', no_trump: 'БК' };
    
    suits.forEach(suit => {
      const btn = document.createElement('button');
      btn.className = 'btn bid-btn bid-suit';
      btn.dataset.suit = suit;
      btn.textContent = suitNames[suit];
      if (state.selectedBidSuit === suit) btn.classList.add('active');
      suitContainer.appendChild(btn);
    });
  }

  selectBidLevel(level) {
    this.game.state.selectedBidLevel = level;
    this.renderBidPanel();
  }

  selectBidSuit(suit) {
    this.game.state.selectedBidSuit = suit;
    this.renderBidPanel();
  }

  canBidMisere() {
    const state = this.game.state;
    const convention = getConvention(state.convention);
    if (!convention.misereAllowed) return false;
    if (state.bids && state.bids.some(b => b.type !== 'pass')) return false;
    return true;
  }

  getPlayerName(player) {
    const names = { player: 'Вы', bot1: 'Бот 1', bot2: 'Бот 2' };
    return names[player] || player;
  }

  showModal(id) {
    document.getElementById(id).classList.add('show');
  }

  hideModal(id) {
    document.getElementById(id).classList.remove('show');
  }

  showScoreModal() {
    const state = this.game.state;
    const content = document.getElementById('score-content');
    content.innerHTML = `
      <h3>Пуля (счёт)</h3>
      <table style="width:100%; border-collapse:collapse; margin-top:10px;">
        <tr style="border-bottom:1px solid #2a5a45;">
          <th style="text-align:left; padding:8px;">Игрок</th>
          <th style="text-align:right; padding:8px;">Пуля</th>
          <th style="text-align:right; padding:8px;">Гора</th>
          <th style="text-align:right; padding:8px;">Висты</th>
        </tr>
        <tr>
          <td style="padding:8px;">Вы</td>
          <td style="text-align:right; padding:8px; color:#ffd700;">${state.scores.player || 0}</td>
          <td style="text-align:right; padding:8px; color:#ff6b4a;">${state.mountain?.player || 0}</td>
          <td style="text-align:right; padding:8px; color:#8ab89a;">${state.vists?.player || 0}</td>
        </tr>
        <tr>
          <td style="padding:8px;">Бот 1</td>
          <td style="text-align:right; padding:8px; color:#ffd700;">${state.scores.bot1 || 0}</td>
          <td style="text-align:right; padding:8px; color:#ff6b4a;">${state.mountain?.bot1 || 0}</td>
          <td style="text-align:right; padding:8px; color:#8ab89a;">${state.vists?.bot1 || 0}</td>
        </tr>
        <tr>
          <td style="padding:8px;">Бот 2</td>
          <td style="text-align:right; padding:8px; color:#ffd700;">${state.scores.bot2 || 0}</td>
          <td style="text-align:right; padding:8px; color:#ff6b4a;">${state.mountain?.bot2 || 0}</td>
          <td style="text-align:right; padding:8px; color:#8ab89a;">${state.vists?.bot2 || 0}</td>
        </tr>
      </table>
    `;
    this.showModal('score-modal');
  }

  selectConvention(name) {
    this.game.setConvention(name);
    document.querySelectorAll('.convention-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.conv === name);
    });
  }

  updatePlayButton() {
    const btn = document.getElementById('btn-play');
    btn.disabled = this.selectedCardIndex === -1;
  }
}