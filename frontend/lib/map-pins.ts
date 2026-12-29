/**
 * Where each pin sits on the relief pictures in public/maps, in percent from
 * the left and from the top.
 */
export type Pin = [left: number, top: number];

/** Close-up of one place: public/maps/<place>-list.jpg (wide), keyed by villa slug. */
export const LIST_MAP_PINS: Record<string, Record<string, Pin>> = {
  "pokhara": {
    "pipal-tree-mountain-villa": [
      52.3,
      36.4
    ],
    "methlang-villa-i": [
      52.2,
      29.3
    ],
    "tapas-stays": [
      49.8,
      33.2
    ]
  },
  "dhulikhel": {
    "lavanya-villa": [
      45.5,
      43.4
    ],
    "sarathi-villa": [
      54.5,
      56.6
    ]
  },
  "nagarkot": {
    "city-lights-farmhouse": [
      48.1,
      46.1
    ],
    "upstairs-villa": [
      51.9,
      53.9
    ]
  },
  "shivapuri": {
    "marsierra-villa": [
      54.4,
      60.9
    ],
    "bougainvillea-cottage": [
      46.5,
      35.9
    ],
    "ekanta-ma-villa": [
      49.2,
      53.2
    ]
  },
  "panauti": {
    "anandalaya-villa": [
      56.6,
      53.0
    ],
    "villa-de-amore": [
      54.3,
      53.0
    ],
    "kalakunja-nature-retreat": [
      39.2,
      43.8
    ]
  },
  "dakshinkali": {
    "dollu-villa-phase-1": [
      50.0,
      50.0
    ],
    "dollu-villa-phase-2": [
      50.0,
      50.0
    ]
  },
  "chitlang": {
    "the-nest-at-chitlang": [
      50.0,
      50.0
    ]
  },
  "dahachowk": {
    "pahad-farmhouse": [
      50.0,
      50.0
    ]
  }
};

/** The same places in a squarer picture for the villa pages: <place>-page.jpg. */
export const PAGE_MAP_PINS: Record<string, Record<string, Pin>> = {
  "pokhara": {
    "pipal-tree-mountain-villa": [
      55.3,
      32.1
    ],
    "methlang-villa-i": [
      55.0,
      22.3
    ],
    "tapas-stays": [
      49.7,
      27.7
    ]
  },
  "dhulikhel": {
    "lavanya-villa": [
      39.6,
      41.2
    ],
    "sarathi-villa": [
      60.4,
      58.8
    ]
  },
  "nagarkot": {
    "city-lights-farmhouse": [
      45.8,
      44.8
    ],
    "upstairs-villa": [
      54.2,
      55.2
    ]
  },
  "shivapuri": {
    "marsierra-villa": [
      60.1,
      64.4
    ],
    "bougainvillea-cottage": [
      41.8,
      31.2
    ],
    "ekanta-ma-villa": [
      48.0,
      54.2
    ]
  },
  "panauti": {
    "anandalaya-villa": [
      65.1,
      54.2
    ],
    "villa-de-amore": [
      60.1,
      54.2
    ],
    "kalakunja-nature-retreat": [
      24.8,
      41.9
    ]
  },
  "dakshinkali": {
    "dollu-villa-phase-1": [
      50.0,
      50.0
    ],
    "dollu-villa-phase-2": [
      50.0,
      50.0
    ]
  },
  "chitlang": {
    "the-nest-at-chitlang": [
      50.0,
      50.0
    ]
  },
  "dahachowk": {
    "pahad-farmhouse": [
      50.0,
      50.0
    ]
  }
};

/** public/maps/valley.jpg: the places around the Kathmandu valley. */
export const VALLEY_MAP_PINS: Record<string, Pin> = {
  "dhulikhel": [
    77.7,
    69.5
  ],
  "nagarkot": [
    68.6,
    43.6
  ],
  "shivapuri": [
    48.8,
    10.0
  ],
  "panauti": [
    74.9,
    87.7
  ],
  "dakshinkali": [
    33.3,
    65.5
  ],
  "chitlang": [
    20.8,
    55.2
  ],
  "dahachowk": [
    27.1,
    36.8
  ]
};
