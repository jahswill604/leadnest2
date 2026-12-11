// One entry per place. To add a state or city later, add an entry here and put its name in ACTIVE_PLACES.
// Nothing else changes: the generator builds every query for the new place from these areas.
export interface Place { city: string; state: string; areas: string[] }

export const PLACES: Record<string, Place> = {
  'Port Harcourt': {
    city: 'Port Harcourt',
    state: 'Rivers',
    areas: [
      'Old GRA', 'GRA', 'Rumuokoro', 'Rumuola', 'Rumuomoi', 'Trans Amadi', 'Eliozu', 'Woji', 'Diobu',
      'Peter Odili', 'Ada George', 'Rukpokwu', 'Choba', 'Elelenwo', 'D-Line', 'Rumuigbo', 'Rumuibekwe',
      'Rumueme', 'Rumuodara', 'Rumuogba', 'Mile 1', 'Mile 3', 'Borokiri', 'Abuloma', 'Ozuoba', 'Agip',
      'Eleme', 'Oyigbo', 'Igwuruta', 'Alakahia', 'Elekahia', 'Amadi Ama', 'Nkpolu', 'Stadium Road',
      'Aba Road', 'Location Road', 'Ikwerre Road', 'Obio Akpor', 'Ogbogoro', 'Rumuepirikom', 'Mgbuoba',
      'Okuru', 'Iriebe', 'Ikoku',
    ],
  },
};

export const ACTIVE_PLACES = ['Port Harcourt'];
