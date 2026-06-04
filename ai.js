const AI_NAMES = ['KGB', 'Knish', 'Worm', 'Fake Versace', 'MikeMcD', 'Grama', 'Petra', 'Nikolai'];
const AI_STYLES = {
  tight: { foldThreshold: 0.45, raiseThreshold: 0.75, bluffFreq: 0.05 },
  loose: { foldThreshold: 0.2, raiseThreshold: 0.6, bluffFreq: 0.15 },
  aggressive: { foldThreshold: 0.3, raiseThreshold: 0.55, bluffFreq: 0.25 },
  passive: { foldThreshold: 0.35, raiseThreshold: 0.85, bluffFreq: 0.02 }
};

function createAI(index, chips) {
  const styles = Object.keys(AI_STYLES);
  return {
    id: 'ai_' + index,
    name: AI_NAMES[index % AI_NAMES.length],
    chips: chips || 1000,
    isAI: true,
    style: styles[Math.floor(Math.random() * styles.length)]
  };
}

function getAIDecision(player, game) {
  const style = AI_STYLES[player.style];
  const toCall = game.currentBet - player.bet;
  const strength = assessStrength(player.cards, game.community);
  const potOdds = toCall > 0 ? toCall / (game.pot + toCall) : 0;
  const noise = (Math.random() - 0.5) * 0.2;
  const adj = Math.min(1, Math.max(0, strength + noise));

  if (toCall === 0) {
    if (adj > style.raiseThreshold || Math.random() < style.bluffFreq) {
      const amt = Math.max(game.currentBet + game.minRaise, Math.floor(game.pot * (0.5 + adj * 0.5)));
      return { action: 'raise', amount: Math.min(amt, player.chips + player.bet) };
    }
    return { action: 'check' };
  }

  if (adj < style.foldThreshold && potOdds > adj) {
    if (Math.random() < style.bluffFreq) {
      return { action: 'raise', amount: Math.min(Math.floor(game.pot * 0.6) + game.currentBet, player.chips + player.bet) };
    }
    return { action: 'fold' };
  }

  if (adj > style.raiseThreshold) {
    const amt = Math.max(game.currentBet + game.minRaise, Math.floor(game.pot * (0.5 + adj * 0.5)));
    return { action: 'raise', amount: Math.min(amt, player.chips + player.bet) };
  }

  return { action: 'call' };
}

function assessStrength(holeCards, community) {
  if (community.length >= 3) {
    const hand = getBestHand(holeCards, community);
    if (hand) return (hand.category / 9) * 0.7 + (hand.tiebreakers[0] / 14) * 0.3;
  }

  const cards = holeCards.map(parseCard);
  let score = 0.2;
  const hasAce = cards.some(c => c.rank === 'A');
  const hasKing = cards.some(c => c.rank === 'K');
  const isPair = cards[0].rank === cards[1].rank;
  const isSuited = cards[0].suit === cards[1].suit;
  const gap = Math.abs(RANK_VALUES[cards[0].rank] - RANK_VALUES[cards[1].rank]);
  const isConnected = gap === 1;

  if (isPair) score += 0.3 + (RANK_VALUES[cards[0].rank] / 14) * 0.2;
  if (hasAce) score += 0.15;
  if (hasKing) score += 0.08;
  if (isSuited) score += 0.08;
  if (isConnected) score += 0.05;
  if (gap > 4) score -= 0.1;

  return Math.min(1, Math.max(0, score));
}
