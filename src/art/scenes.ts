// The drawing of each scene, by scene id.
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
};
