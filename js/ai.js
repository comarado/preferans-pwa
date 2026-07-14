// AI Logic for Preferans
class PreferansAI {
  constructor(difficulty = 'normal') {
    this.difficulty = difficulty;
  }

  evaluateHand(hand, trump = null) {
    let score = 0;
    const suits = { spades: [], clubs: [], diamonds: [], hearts: [] };
    
    for (const card of hand) {
      suits[card.suit].push(card);
      if (trump && card.suit === trump) {
        score += RANK_ORDER[card.rank] + 5;
      } else {
        score += RANK_ORDER[card.rank] * 0.5;
      }
    }

    for (const suit of SUITS) {
      const cards = suits[suit].sort((a, b) => RANK_ORDER[b.rank] - RANK_ORDER[a.rank]);
      if (cards.length >= 5) score += 15;
      else if (cards.length === 4) score += 8;
      else if (cards.length === 3) score += 3;
      
      if (cards.includes({ suit, rank: 'A' })) score += 10;
      if (cards.includes({ suit, rank: 'K' })) score += 6;
      if (cards.includes({ suit, rank: 'Q' })) score += 3;
    }
    
    return score;
  }

  findBestTrump(hand) {
    let bestTrump = 'spades';
    let bestScore = -Infinity;
    
    for (const suit of SUITS) {
      const score = this.evaluateHand(hand, suit);
      if (score > bestScore) {
        bestScore = score;
        bestTrump = suit;
      }
    }
    
    return { trump: bestTrump, score: bestScore };
  }

  makeBid(gameState, hand) {
    const { currentBid, convention, bids, playerIndex } = gameState;
    const minLevel = convention.minBid;
    
    const { trump, score } = this.findBestTrump(hand);
    let bestLevel = 0;
    
    for (let level = 10; level >= minLevel; level--) {
      const value = getContractValue(level, trump);
      const tricksNeeded = level;
      const estimatedTricks = this.estimateTricks(hand, trump);
      
      if (estimatedTricks >= tricksNeeded) {
        bestLevel = level;
        break;
      }
    }
    
    const canMisere = convention.misereAllowed && this.canPlayMisere(hand, bids, playerIndex);
    
    if (canMisere && this.difficulty !== 'easy' && Math.random() < 0.15) {
      return { type: BID_TYPES.MISERE };
    }
    
    if (bestLevel >= minLevel) {
      const bid = { type: BID_TYPES.TRUMP, level: bestLevel, suit: trump };
      if (compareBids(bid, currentBid) > 0) {
        return bid;
      }
    }
    
    return { type: BID_TYPES.PASS };
  }

  estimateTricks(hand, trump) {
    let tricks = 0;
    const suits = { spades: [], clubs: [], diamonds: [], hearts: [] };
    
    for (const card of hand) {
      suits[card.suit].push(card);
    }
    
    for (const suit of SUITS) {
      const cards = suits[suit].sort((a, b) => RANK_ORDER[b.rank] - RANK_ORDER[a.rank]);
      if (cards.length === 0) continue;
      
      if (suit === trump) {
        tricks += Math.min(cards.length, 4);
        for (const card of cards) {
          if (RANK_ORDER[card.rank] >= 6) tricks += 0.3;
        }
      } else {
        if (cards[0] && RANK_ORDER[cards[0].rank] >= 7) tricks += 0.8;
        if (cards[1] && RANK_ORDER[cards[1].rank] >= 5) tricks += 0.5;
      }
    }
    
    return Math.floor(tricks + 0.5);
  }

  canPlayMisere(hand, bids, playerIndex) {
    if (bids.some((b, i) => i !== playerIndex && b.type !== BID_TYPES.PASS)) return false;
    return !hand.some(c => RANK_ORDER[c.rank] >= 5);
  }

  makeVist(gameState, hand, isDark) {
    const { contract, convention } = gameState;
    if (!contract) return { type: 'pass' };
    
    if (contract.isMisere) {
      const canDefend = this.canDefendMisere(hand);
      if (canDefend && Math.random() < 0.7) {
        return { type: 'vist', dark: isDark || Math.random() < 0.5 };
      }
      return { type: 'pass' };
    }
    
    const minVist = VIST_MINIMUM[contract.level] || 1;
    const estimated = this.estimateTricks(hand, contract.suit);
    
    if (estimated >= minVist) {
      return { type: 'vist', dark: isDark || Math.random() < 0.5 };
    }
    
    return { type: 'pass' };
  }

  canDefendMisere(hand) {
    let lowCards = 0;
    for (const card of hand) {
      if (RANK_ORDER[card.rank] <= 2) lowCards++;
    }
    return lowCards >= 4;
  }

  chooseDiscard(hand, talon, contract) {
    const allCards = [...hand, ...talon];
    if (contract.isMisere) {
      return this.discardForMisere(allCards);
    }
    return this.discardForTrump(allCards, contract.suit);
  }

  discardForMisere(cards) {
    const sorted = [...cards].sort((a, b) => RANK_ORDER[b.rank] - RANK_ORDER[a.rank]);
    const toDiscard = [];
    
    const suits = { spades: [], clubs: [], diamonds: [], hearts: [] };
    for (const card of sorted) {
      suits[card.suit].push(card);
    }
    
    for (const suit of SUITS) {
      while (suits[suit].length > 3 && toDiscard.length < 2) {
        toDiscard.push(suits[suit].pop());
      }
    }
    
    while (toDiscard.length < 2 && sorted.length > 0) {
      toDiscard.push(sorted.pop());
    }
    
    return toDiscard.slice(0, 2);
  }

  discardForTrump(cards, trump) {
    const sorted = [...cards].sort((a, b) => {
      const aTrump = a.suit === trump;
      const bTrump = b.suit === trump;
      if (aTrump !== bTrump) return bTrump - aTrump;
      return RANK_ORDER[a.rank] - RANK_ORDER[b.rank];
    });
    
    const toDiscard = [];
    const suits = { spades: [], clubs: [], diamonds: [], hearts: [] };
    
    for (const card of sorted) {
      suits[card.suit].push(card);
    }
    
    for (const suit of SUITS) {
      if (suit === trump) continue;
      while (suits[suit].length > 0 && toDiscard.length < 2) {
        const card = suits[suit][0];
        if (RANK_ORDER[card.rank] <= 2) {
          toDiscard.push(suits[suit].shift());
        } else break;
      }
    }
    
    while (toDiscard.length < 2 && sorted.length > 0) {
      for (const suit of SUITS) {
        if (suits[suit].length > 0 && toDiscard.length < 2) {
          toDiscard.push(suits[suit].shift());
        }
      }
    }
    
    return toDiscard.slice(0, 2);
  }

  chooseTrump(hand, minLevel) {
    const { trump, score } = this.findBestTrump(hand);
    for (let level = 10; level >= minLevel; level--) {
      if (this.estimateTricks(hand, trump) >= level) {
        return { level, suit: trump };
      }
    }
    return { level: minLevel, suit: trump };
  }

  playCard(gameState, hand, leadSuit, trump, isFirst) {
    const valid = getValidPlays(hand, leadSuit, trump);
    
    if (this.difficulty === 'easy') {
      return valid[Math.floor(Math.random() * valid.length)];
    }
    
    if (isFirst) {
      return this.playFirstCard(valid, hand, trump);
    } else {
      return this.playFollowingCard(valid, hand, leadSuit, trump, gameState);
    }
  }

  playFirstCard(valid, hand, trump) {
    const nonTrump = valid.filter(c => c.suit !== trump);
    if (nonTrump.length > 0) {
      const suits = {};
      for (const card of nonTrump) {
        if (!suits[card.suit]) suits[card.suit] = [];
        suits[card.suit].push(card);
      }
      
      let bestSuit = null, bestLength = 0;
      for (const suit of Object.keys(suits)) {
        if (suits[suit].length > bestLength) {
          bestLength = suits[suit].length;
          bestSuit = suit;
        }
      }
      
      if (bestSuit) {
        const suitCards = suits[bestSuit].sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank]);
        return suitCards[0];
      }
    }
    
    return valid.sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank])[0];
  }

  playFollowingCard(valid, hand, leadSuit, trump, gameState) {
    const currentTrick = gameState.currentTrick || [];
    const leadCard = currentTrick[0];
    
    if (!leadCard) return valid[0];
    
    const winningCards = valid.filter(c => compareCards(c, leadCard, trump, leadSuit) > 0);
    const losingCards = valid.filter(c => compareCards(c, leadCard, trump, leadSuit) < 0);
    
    const partnerIsWinning = this.isPartnerWinning(gameState);
    
    if (partnerIsWinning) {
      if (losingCards.length > 0) {
        return losingCards.sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank])[0];
      }
      return winningCards.sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank])[0];
    } else {
      if (winningCards.length > 0) {
        return winningCards.sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank])[0];
      }
      return losingCards.sort((a, b) => RANK_ORDER[b.rank] - RANK_ORDER[a.rank])[0];
    }
  }

  isPartnerWinning(gameState) {
    return false;
  }
}

const AI = new PreferansAI('normal');