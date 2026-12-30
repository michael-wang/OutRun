// The same kit is worn on the step, in the coach and on the diamond.
export const uniform={cap:0x005a9c,jersey:0x0962c4,trim:0xf7fbff};

// Indexed by boarding order, even on the way out. +X is the player's left.
// Signed bat slope (dx/dy) and knob height above the hips. Player 4's
// sleeve stays opposite the ponytail.
export const bats=[
 [.15,.814],[-.096,.852],[-.18,.771],[.122,.834],
 [.14,.796],[-.19,.836],[.108,.779],[-.16,.823],
] as const;
