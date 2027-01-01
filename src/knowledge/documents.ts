import { type Passage, splitDocument } from './split-document';

/** Rules of a fictional night railway. Every fact here is made up. */
const documents = [
  {
    id: 'tickets',
    title: 'Tickets and refunds',
    body: `# Changing a ticket
You can move a ticket to another date once, free of charge, up to 3 hours before departure. A second change costs 90 UAH. The new trip must start within 60 days of the original date.

# Refunds
A ticket returned more than 24 hours before departure is refunded in full. Between 24 and 3 hours before departure you receive 50% of the price. Less than 3 hours before departure the ticket cannot be refunded.

# If the train is late
When the train arrives more than 60 minutes late, you receive 25% of the ticket price. When it arrives more than 120 minutes late, you receive 50%. The money is returned to the card you paid with within 10 days, and you do not need to send a request.

# Children
Children under 6 travel free if they share a berth with an adult. Children from 6 to 14 pay half of the adult fare. A child under 14 cannot travel without an adult.`,
  },
  {
    id: 'luggage',
    title: 'Luggage, bicycles and animals',
    body: `# Luggage
Each passenger may bring two bags of up to 25 kg each. Bags are stored under the lower berth or on the shelf above the door. Heavier items travel in the luggage car and cost 120 UAH per piece.

# Bicycles
A folded bicycle in a cover counts as one bag. An assembled bicycle needs a place in the luggage car, which costs 150 UAH and must be booked in advance. Each train has 8 bicycle places.

# Animals
Cats and small dogs travel in a carrier free of charge. A dog without a carrier needs a muzzle and a lead, and its owner must buy out the whole compartment. Guide dogs travel free in any car.

# What you cannot bring
Gas canisters, petrol and fireworks are not allowed on board. Electric scooters are allowed only when the battery is removed.`,
  },
  {
    id: 'on-board',
    title: 'On board at night',
    body: `# Quiet hours
Quiet hours are from 22:00 to 07:00. The main lights are switched off, and each berth has its own reading lamp. Phone calls are made in the corridor.

# Food and drinks
The dining car is open from 18:00 to 23:30 and from 06:30 until arrival. Tea is free in every car and is brought by the attendant. You may bring your own food, but alcohol is sold and drunk only in the dining car.

# Showers and power
Sleeping cars of the first class have a shower at the end of the corridor. A towel costs 40 UAH. Every berth has a socket and a USB-C port, which work while the train is moving.

# Waking up
The attendant wakes you 40 minutes before your station. You can ask for a different time when you board. Bed linen is collected 20 minutes before arrival.`,
  },
] as const;

export const passages: readonly Passage[] = documents.flatMap(splitDocument);
