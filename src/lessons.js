import { ALL_RULES, LOT, SPOTS, TARGET_SPOT } from './config.js';

const box = (x, y, w, h) => ({ x, y, w, h });

export const LESSONS = [
  {
    title: 'Gas & Brake',
    desc: 'Get moving, control your speed and stop smoothly.',
    start: { x: 600, y: 525, a: 0 }, rules: ['collision', 'offroad'], traffic: 0,
    tips: ['↑ or W is the gas pedal. Cars speed up fast, so press it gently.', '↓, S or Space is the brake. Keep holding it while stopped to reverse.', 'Brake early and gradually. A smooth stop is a safe stop.'],
    steps: [
      { text: 'Hold ↑ (or W) to accelerate. Reach 20 mph.', check: g => g.mph() >= 20 && g.car.v > 0 },
      { text: 'Ease off the gas, then brake (↓ / Space) to stop inside the green zone.', target: box(1050, 502, 110, 46), check: (g, s) => g.stoppedIn(s.target) }
    ]
  },
  {
    title: 'Stay in Your Lane',
    desc: 'Steer smoothly and keep to the right of the center line.',
    start: { x: 1375, y: 620, a: Math.PI / 2 }, rules: ['collision', 'offroad', 'lane'], traffic: 0,
    tips: ['Use ← → (or A D) to steer. Small, gentle inputs keep you straight.', 'In the US, keep to the RIGHT of the double yellow line.', 'Look far down the road, not at the hood. Your hands follow your eyes.'],
    steps: [
      { text: 'Drive south. Keep your car on the RIGHT side of the yellow line.', target: box(1352, 900, 46, 80), check: (g, s) => g.inBox(s.target) },
      { text: 'Nice! Hold a steady speed of about 25 mph.', target: box(1352, 1170, 46, 80), check: (g, s) => g.inBox(s.target) },
      { text: 'Slow down early and stop in the zone before the white line.', target: box(1352, 1362, 46, 80), check: (g, s) => g.stoppedIn(s.target) }
    ]
  },
  {
    title: 'Stop Signs',
    desc: 'Make a full stop, look both ways, then turn.',
    start: { x: 650, y: 525, a: 0 }, rules: ['collision', 'offroad', 'lane', 'stop'], hints: true, traffic: 0,
    tips: ['A stop sign means a COMPLETE stop. The speedometer must read 0.', 'Stop before the white stop line, not on top of it.', 'After stopping, check left, right, then left again before going.', 'This is an all-way stop: whoever stopped first goes first.'],
    steps: [
      { text: 'Stop sign ahead! Come to a COMPLETE stop before the white line.', check: g => g.st.inter[1].stopped || g.st.visited.has(1) },
      { text: 'Look both ways, then turn RIGHT onto the road going south.', target: box(1352, 700, 46, 90), check: (g, s) => g.inBox(s.target) }
    ]
  },
  {
    title: 'Traffic Lights',
    desc: 'Read the light and know when to stop or go.',
    start: { x: 1375, y: 900, a: Math.PI / 2 }, rules: ['collision', 'offroad', 'lane', 'red'], hints: true, offsets: { 4: 2 }, traffic: 3,
    tips: ['GREEN: go, if the intersection is clear.', 'YELLOW: the light is about to turn red. Stop if you can do it safely.', 'RED: stop behind the white line and wait for green.', 'The stop line glows the same color as your light.'],
    steps: [
      { text: 'Approach the light. Stop on red, go on green.', target: box(1352, 1620, 46, 90), check: (g, s) => g.inBox(s.target) },
      { text: 'Well done. Pull up and stop in the zone.', target: box(1352, 1800, 46, 80), check: (g, s) => g.stoppedIn(s.target) }
    ]
  },
  {
    title: 'Turn Signals',
    desc: 'Tell other drivers where you’re going.',
    start: { x: 2650, y: 1475, a: Math.PI }, rules: ['collision', 'offroad', 'lane', 'red', 'stop', 'signal'], hints: true, offsets: { 5: 6 }, traffic: 2,
    tips: ['Press E for the right signal, Q for the left. Press again to cancel.', 'Signal BEFORE you start slowing for the turn, about half a block ahead.', 'The signal switches off by itself after you finish the turn.', 'Turn into the lane on the right side of the new road.'],
    steps: [
      { text: 'Press E to signal RIGHT, then turn right (north) at the light.', target: box(2302, 1200, 46, 90), check: (g, s) => g.inBox(s.target) },
      { text: 'Signal LEFT with Q. Stop at the stop sign, then turn left (west).', target: box(1900, 452, 90, 46), check: (g, s) => g.inBox(s.target) }
    ]
  },
  {
    title: 'School Zone',
    desc: 'Slow down and yield to pedestrians.',
    start: { x: 475, y: 600, a: Math.PI / 2 }, rules: ['collision', 'offroad', 'lane', 'speed', 'yield'], hints: true, traffic: 0,
    tips: ['School zones have a lower speed limit. Here it’s 15 mph.', 'Pedestrians in a crosswalk always have the right of way.', 'Stop BEFORE the striped crosswalk and wait until the person is fully across.'],
    steps: [
      { text: 'School zone ahead. Slow down to 15 mph or less.', target: box(452, 790, 46, 60), check: (g, s) => g.inBox(s.target) },
      { text: 'Watch the crosswalk. If someone is crossing, stop and wait.', target: box(452, 1100, 46, 80), check: (g, s) => g.inBox(s.target) },
      { text: 'Leave the zone and stop in the zone before the light.', target: box(452, 1362, 46, 80), check: (g, s) => g.stoppedIn(s.target) }
    ]
  },
  {
    title: 'Parking',
    desc: 'Enter a lot slowly and park between the lines.',
    start: { x: 1425, y: 1350, a: -Math.PI / 2 }, rules: ['collision', 'offroad', 'speed'], hints: true, traffic: 0,
    tips: ['Parking lots are slow zones: 10 mph max.', 'Swing wide before turning into a space, then straighten the wheel.', 'You’re parked when the car is fully inside the lines, straight, and stopped.', 'Hold the brake to reverse if you need to fix your angle.'],
    steps: [
      { text: 'Drive north and turn RIGHT into the parking lot. Keep it under 10 mph inside.', check: g => g.car.x > 1480 && g.car.x < LOT.x + LOT.w && g.car.y > LOT.y && g.car.y < LOT.y + LOT.h },
      { text: 'Park in the glowing space: fully inside the lines, straight and stopped.', spot: SPOTS[TARGET_SPOT], target: SPOTS[TARGET_SPOT], check: (g, s) => g.parkedIn(s.spot) }
    ]
  },
  {
    title: 'Final Driving Test',
    desc: 'Every rule, real traffic, one route around town. Score 80 to pass.',
    test: true, start: { x: 650, y: 525, a: 0 }, rules: ALL_RULES, hints: false, traffic: 6,
    tips: ['Everything counts now: stops, lights, signals, lanes, speed and pedestrians.', 'Other cars are on the road. Keep your distance.', 'No hints on the road. Score 80 or more to earn your license!'],
    steps: [
      { text: 'Go straight through the stop sign (stop first!).', target: box(1550, 502, 90, 46), check: (g, s) => g.inBox(s.target) },
      { text: 'At the next stop sign, turn RIGHT.', target: box(2252, 700, 46, 90), check: (g, s) => g.inBox(s.target) },
      { text: 'At the light, turn RIGHT onto the westbound road.', target: box(2000, 1452, 90, 46), check: (g, s) => g.inBox(s.target) },
      { text: 'Continue straight through the next light.', target: box(1100, 1452, 90, 46), check: (g, s) => g.inBox(s.target) },
      { text: 'At the last light, turn RIGHT (north).', target: box(502, 1280, 46, 90), check: (g, s) => g.inBox(s.target) },
      { text: 'Drive through the school zone and stop in the zone before the stop sign.', target: box(502, 562, 46, 80), check: (g, s) => g.stoppedIn(s.target) }
    ]
  }
];

export const FREE = {
  title: 'Free Drive', desc: 'Explore the town with live traffic. All rules apply.', free: true,
  start: { x: 650, y: 525, a: 0 }, rules: ALL_RULES, hints: true, traffic: 12, steps: [],
  tips: ['Drive anywhere you like. Every rule from the lessons is enforced, so it’s great practice.', 'Press C to switch between chase, cockpit and drone cameras.', 'Press Esc any time to return to the lessons.']
};
