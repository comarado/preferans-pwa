// Card and Game Logic
const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
const SUIT_SYMBOLS = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
const SUIT_COLORS = { spades: 'black', hearts: 'red', diamonds: 'red', clubs: 'black' };
const RANKS = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const RANK_ORDER = { '6': 0, '7': 1, '8': 2, '9': 3, '10': 4, 'J': 5, 'Q': 6, 'K': 7, 'A': 8 };
const RANK_VALUES = { '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 2, 'Q': 3, 'K': 4, 'A': 11 };

function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, id: `${suit}_${rank}` });
    }
  }
  return deck;
}

function shuffle(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function compareCards(card1, card2, trump, leadSuit) {
  if (card1.suit === card2.suit) {
    return RANK_ORDER[card1.rank] > RANK_ORDER[card2.rank] ? 1 : -1;
  }
  if (card1.suit === trump) return 1;
  if (card2.suit === trump) return -1;
  if (card1.suit === leadSuit) return 1;
  if (card2.suit === leadSuit) return -1;
  return 0;
}

function getValidPlays(hand, leadSuit, trump) {
  const sameSuit = hand.filter(c => c.suit === leadSuit);
  if (sameSuit.length > 0) return sameSuit;
  const trumpCards = hand.filter(c => c.suit === trump);
  if (trumpCards.length > 0) return trumpCards;
  return hand;
}

const PHASES = {
  DEAL: 'deal',
  BIDDING: 'bidding',
  TALON: 'talon',
  PLAYING: 'playing',
  ROUND_END: 'round_end',
  GAME_END: 'game_end'
};

const BID_TYPES = {
  PASS: 'pass',
  MISERE: 'misere',
  TRUMP: 'trump',
  NO_TRUMP: 'no_trump'
};

const CONTRACT_VALUES = {
  6: { spades: 20, clubs: 40, diamonds: 60, hearts: 80, no_trump: 100 },
  7: { spades: 40, clubs: 80, diamonds: 120, hearts: 160, no_trump: 200 },
  8: { spades: 60, clubs: 120, diamonds: 180, hearts: 240, no_trump: 300 },
  9: { spades: 80, clubs: 160, diamonds: 240, hearts: 320, no_trump: 400 },
  10: { spades: 100, clubs: 200, diamonds: 300, hearts: 400, no_trump: 500 },
  misere: 200
};

const MOUNTAIN_PENALTIES = {
  6: { spades: 60, clubs: 120, diamonds: 180, hearts: 240, no_trump: 300 },
  7: { spades: 120, clubs: 240, diamonds: 360, hearts: 480, no_trump: 600 },
  8: { spades: 180, clubs: 360, diamonds: 540, hearts: 720, no_trump: 900 },
  9: { spades: 240, clubs: 480, diamonds: 720, hearts: 960, no_trump: 1200 },
  10: { spades: 300, clubs: 600, diamonds: 900, hearts: 1200, no_trump: 1500 },
  misere: 400
};

const VIST_MINIMUM = {
  6: 4, 7: 2, 8: 1, 9: 1, 10: 1
};

function getContractValue(level, suit, isMisere = false) {
  if (isMisere) return CONTRACT_VALUES.misere;
  if (suit === 'no_trump') return CONTRACT_VALUES[level].no_trump;
  return CONTRACT_VALUES[level][suit];
}

function getMountainPenalty(level, suit, isMisere = false) {
  if (isMisere) return MOUNTAIN_PENALTIES.misere;
  if (suit === 'no_trump') return MOUNTAIN_PENALTIES[level].no_trump;
  return MOUNTAIN_PENALTIES[level][suit];
}

function formatContract(level, suit, isMisere = false) {
  if (isMisere) return 'Мизер';
  const suitNames = { spades: 'пик', clubs: 'треф', diamonds: 'бубен', hearts: 'черв', no_trump: 'БК' };
  return `${level} ${suitNames[suit]}`;
}

function compareBids(bid1, bid2) {
  if (bid1.type === BID_TYPES.PASS) return -1;
  if (bid2.type === BID_TYPES.PASS) return 1;
  if (bid1.type === BID_TYPES.MISERE && bid2.type === BID_TYPES.MISERE) return 0;
  if (bid1.type === BID_TYPES.MISERE) return 1;
  if (bid2.type === BID_TYPES.MISERE) return -1;
  if (bid1.level !== bid2.level) return bid1.level - bid2.level;
  const suitOrder = { spades: 0, clubs: 1, diamonds: 2, hearts: 3, no_trump: 4 };
  return suitOrder[bid1.suit] - suitOrder[bid2.suit];
}

const CONVENTIONS = {
  piter: {
    name: 'Питер (классика)',
    minBid: 6,
    misereAllowed: true,
    misereValue: 200,
    mountainPenaltyFactor: 1,
    vistaRequired: true
  },
  sochi: {
    name: 'Сочи',
    minBid: 6,
    misereAllowed: true,
    misereValue: 200,
    mountainPenaltyFactor: 1,
    vistaRequired: true,
    misereAfter7: true
  },
  rostov: {
    name: 'Ростов',
    minBid: 6,
    misereAllowed: true,
    misereValue: 200,
    mountainPenaltyFactor: 1,
    vistaRequired: true,
    misereValue200: true
  }
};

function getConvention(name) {
  return CONVENTIONS[name] || CONVENTIONS.piter;
}