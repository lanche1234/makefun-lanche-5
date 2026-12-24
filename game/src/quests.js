// The story of the evening: Wren's letter, Bram's three lanterns and the festival bell.
// This file holds the cast, the lamp positions, the task text and every line of dialogue;
// the game decides when an effect fires (accept, lanterns, complete).

export const NPCS = [
  {
    id: 'wren', name: 'Wren', role: 'Postmistress', x: 1085, y: 1472, dir: 'down',
    palette: {
      coat: '#b84a37', coatDark: '#93382a', trousers: '#4a3a2e', skin: '#f2cfa8',
      hair: '#3c2a22', scarf: '#f0c95a', shoe: '#3a2a1e',
    },
  },
  {
    id: 'bram', name: 'Bram', role: 'Farmer', x: 1310, y: 1166, dir: 'down',
    palette: {
      coat: '#4f7a3a', coatDark: '#3c5f2c', trousers: '#5a4632', skin: '#e8bd94',
      hair: '#7a5a35', hat: '#d9b25f', hatBand: '#7a5230', scarf: '#c2553b', shoe: '#4a3423',
    },
  },
  {
    id: 'pell', name: 'Old Pell', role: 'Lighthouse keeper', x: 3200, y: 742, dir: 'down',
    palette: {
      coat: '#3f5f7a', coatDark: '#2f4a62', trousers: '#3f3a33', skin: '#e9c8a5',
      hair: '#d9d2c2', hat: '#e9c46a', hatBand: '#3f6f8a', scarf: '#e8d7ae', shoe: '#3a2e24',
    },
  },
  {
    id: 'marrow', name: 'Sister Marrow', role: 'Shrine keeper', x: 2760, y: 2060, dir: 'right',
    palette: {
      coat: '#6a5a86', coatDark: '#54466d', trousers: '#3f3a33', skin: '#e8c6a2',
      hair: '#2f2a2a', scarf: '#d9c7a2', shoe: '#332a24',
    },
  },
  {
    id: 'tomas', name: 'Tomas', role: 'Fisher', x: 960, y: 1775, dir: 'down',
    palette: {
      coat: '#2f6f7a', coatDark: '#24565f', trousers: '#4a4032', skin: '#d9ad82',
      hair: '#4a3524', hat: '#c9a24a', hatBand: '#7a5230', scarf: '#f0e2c2', shoe: '#3a2a1e',
    },
  },
  {
    id: 'nell', name: 'Nell', role: 'Fishmonger', x: 908, y: 1626, dir: 'right',
    palette: {
      coat: '#c96a3e', coatDark: '#a5532f', trousers: '#4a3a2e', skin: '#f0c9a0',
      hair: '#6b3a26', scarf: '#f6ecd4', shoe: '#3a2a1e',
    },
  },
  {
    id: 'pip', name: 'Pip', role: 'Kite runner', x: 892, y: 1524, dir: 'right',
    palette: {
      coat: '#e2b33c', coatDark: '#c1932a', trousers: '#3f5a6a', skin: '#f2d2ae',
      hair: '#3a2a22', scarf: '#3f7c78', shoe: '#3a2a1e',
    },
  },
];

export const NPC_BY_ID = Object.fromEntries(NPCS.map((npc) => [npc.id, npc]));

// The three festival lamps, in the order the task suggests. `stand` is where a visitor
// can stand to reach the lamp; `node` is the road junction the chevrons lead to.
export const LANTERNS = [
  {
    id: 'bridge', name: 'Bridge Lantern', place: 'the Old Stone Bridge',
    x: 2372, y: 1250, node: 'B', reach: 88, stand: { x: 2372, y: 1288 },
    prompt: 'Light the bridge lantern',
  },
  {
    id: 'shrine', name: 'Shrine Brazier', place: 'the Sunken Shrine',
    x: 2850, y: 1940, node: 'S', reach: 96, stand: { x: 2850, y: 2002 },
    prompt: 'Light the shrine brazier',
  },
  {
    id: 'light', name: 'Kitefall Lamp', place: 'Kitefall Light',
    x: 3300, y: 700, node: 'L', reach: 94, stand: { x: 3300, y: 772 },
    prompt: 'Light the great lamp',
  },
];

export const LANTERN_BY_ID = Object.fromEntries(LANTERNS.map((lamp) => [lamp.id, lamp]));

const TARGETS = {
  wren: { kind: 'npc', id: 'wren', label: 'Wren', x: 1085, y: 1472, node: 'V', reach: 80, stand: { x: 1085, y: 1514 } },
  bram: { kind: 'npc', id: 'bram', label: 'Bram', x: 1310, y: 1166, node: 'F', reach: 80, stand: { x: 1310, y: 1208 } },
  bridge: { kind: 'lantern', id: 'bridge', label: 'Bridge Lantern', ...LANTERNS[0] },
  shrine: { kind: 'lantern', id: 'shrine', label: 'Shrine Brazier', ...LANTERNS[1] },
  light: { kind: 'lantern', id: 'light', label: 'Kitefall Lamp', ...LANTERNS[2] },
};

export function createQuestState() {
  return {
    stage: 0,
    lit: [false, false, false],
    completed: false,
    discovered: {},
    discoveredCount: 0,
    lastLit: -1,
  };
}

export function lanternsLit(log) {
  return log.lit.filter(Boolean).length;
}

// Where the gold marker sits right now, or null once the festival is underway.
export function targetFor(log) {
  if (log.completed) return null;
  if (log.stage === 0 || log.stage === 3) return TARGETS.wren;
  if (log.stage === 1) return TARGETS.bram;
  if (log.stage === 2) {
    const next = log.lit.indexOf(false);
    if (next >= 0) return TARGETS[LANTERNS[next].id];
  }
  return null;
}

export function taskFor(log) {
  if (log.completed) {
    return {
      title: 'The Festival Begins',
      text: 'The coast is lit. Wander, ride, and watch the kites.',
      progress: '3 / 3',
    };
  }
  if (log.stage === 0) {
    return {
      title: "The Postmistress's Round",
      text: 'Talk to Wren at Kitefall Market.',
      progress: '',
    };
  }
  if (log.stage === 1) {
    return {
      title: 'A Letter for Amberwind',
      text: "Deliver Wren's letter to Bram at Amberwind Farm.",
      progress: '',
    };
  }
  if (log.stage === 2) {
    const next = LANTERNS[log.lit.indexOf(false)];
    return {
      title: 'Three Lanterns',
      text: `Light the festival lanterns — next: ${next.place}.`,
      progress: `${lanternsLit(log)} / 3`,
    };
  }
  return {
    title: 'Ring the Festival Bell',
    text: 'Return to Wren at Kitefall Market and ring the bell.',
    progress: '3 / 3',
  };
}

function line(who, text) {
  return { who, text };
}

// What an NPC says right now and what finishing the conversation does.
export function dialogueFor(npcId, log) {
  if (npcId === 'wren') {
    if (log.completed) {
      return {
        effect: null,
        lines: [line('Wren', 'Listen to them cheer. You have given the coast its evening back.')],
      };
    }
    if (log.stage === 0) {
      return {
        effect: 'accept',
        lines: [
          line('Wren', "You've the look of someone with sea legs and nowhere to be. Good — I've a favour."),
          line('Wren', 'The Kite Festival is tonight, and my letters are still stacked on the counter.'),
          line('Wren', "Take this one up to Bram at Amberwind Farm. He's holding the lanterns for the hill."),
          line('Wren', 'Mind the river. The old stone bridge is the only dry way across.'),
          line('You', "One letter, three lanterns. I'll ride."),
        ],
      };
    }
    if (log.stage === 1) {
      return {
        effect: null,
        lines: [line('Wren', "Bram's farm is up the mill road, past the well. Follow the gold chevrons.")],
      };
    }
    if (log.stage === 2) {
      return {
        effect: null,
        lines: [line('Wren', "The lanterns are the festival's heartbeat. The bridge first, then the shrine, then the great lamp.")],
      };
    }
    return {
      effect: 'complete',
      lines: [
        line('Wren', 'I saw the lamp from here! Three lights along the coast — that is the festival begun.'),
        line('Wren', 'Ring the bell, friend. Let every kite on the island know it.'),
        line('You', 'The rope is warm. The bell rolls out over the harbor.'),
      ],
    };
  }
  if (npcId === 'bram') {
    if (log.stage === 1) {
      return {
        effect: 'lanterns',
        lines: [
          line('Bram', 'A letter from Wren? Ha! The lanterns are ready, and so am I.'),
          line('Bram', 'Three of them: the bridge post, the shrine brazier, and the great lamp up at Kitefall Light.'),
          line('Bram', 'Light them in that order and the coast will glow like a jar of fireflies.'),
          line('Bram', "Take the satchel. And ride, friend — the evening won't wait."),
        ],
      };
    }
    if (log.completed) {
      return { effect: null, lines: [line('Bram', 'Three lights and a bell! Best festival the coast has seen.')] };
    }
    return {
      effect: null,
      lines: [line('Bram', "Bridge first, then the shrine, then the light. Keep to the road — it's kinder on the wheels.")],
    };
  }
  if (npcId === 'pell') {
    if (log.completed) {
      return { effect: null, lines: [line('Old Pell', 'Look at her sweep the bay! The festival has never been brighter.')] };
    }
    if (log.stage === 2 && !log.lit[2]) {
      return {
        effect: null,
        lines: [line('Old Pell', 'The great lamp has been dark since the storm. Light the bridge and the shrine first, then come up and wake her.')],
      };
    }
    return {
      effect: null,
      lines: [line('Old Pell', 'Kitefall Light has guided boats home for ninety years. She likes a visitor.')],
    };
  }
  if (npcId === 'marrow') {
    if (log.completed) {
      return { effect: null, lines: [line('Sister Marrow', 'The stones are humming. Ring that bell, friend.')] };
    }
    if (log.stage === 2 && !log.lit[1]) {
      return {
        effect: null,
        lines: [line('Sister Marrow', "The old stones remember every festival. Light the brazier and they'll wake.")],
      };
    }
    return {
      effect: null,
      lines: [line('Sister Marrow', "These stones are older than the market. They've seen a hundred kites go up.")],
    };
  }
  if (npcId === 'nell') {
    if (log.completed) {
      return { effect: null, lines: [line('Nell', 'The lanterns are lit and the fish is sold. A fine evening!')] };
    }
    return {
      effect: null,
      lines: [line('Nell', 'Fresh mackerel, still cold from the harbor. Buy a pair for the festival supper?')],
    };
  }
  if (npcId === 'pip') {
    if (log.completed) {
      return { effect: null, lines: [line('Pip', 'The kites are up! I helped. Well — I watched.')] };
    }
    return {
      effect: null,
      lines: [line('Pip', "Wren says the whole coast lights up when the lanterns burn. I can't wait!")],
    };
  }
  if (log.completed) {
    return { effect: null, lines: [line('Tomas', 'There she goes! Best festival in years.')] };
  }
  return {
    effect: null,
    lines: [line('Tomas', "The tide's been good today. The festival, though — that's what I'm waiting for.")],
  };
}

// What lighting a lamp says. `index` is the lantern's place in the list.
export function lanternLines(index) {
  const lamp = LANTERNS[index];
  const lines = {
    bridge: [
      line('You', 'The bridge lantern catches. Its light spills across the old stones.'),
    ],
    shrine: [
      line('You', 'The brazier takes. For a moment the standing stones seem to lean in.'),
    ],
    light: [
      line('You', 'The great lamp blooms. A long golden beam swings out over the bay.'),
    ],
  };
  return lines[lamp.id];
}
