// The drawing of each scene, by scene id.
import { beach } from './beach';
import { cardio, lockers, reception as gymReception, weights } from './gym';
import { bathroom, breakfast, guestRoom, hallway, laundry, reception } from './hotel';
import type { Art } from './kit';
import { konbini } from './konbini';
import { sushi } from './sushi';

export const ART: Record<string, () => Art> = {
  konbini,
  sushi,
  'hotel-reception': reception,
  'hotel-room': guestRoom,
  'hotel-bathroom': bathroom,
  'hotel-laundry': laundry,
  'hotel-breakfast': breakfast,
  'hotel-hallway': hallway,
  'gym-reception': gymReception,
  'gym-weights': weights,
  'gym-cardio': cardio,
  'gym-locker': lockers,
  beach,
};
