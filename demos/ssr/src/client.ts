import { hydrate } from 'jinge';

import { Counter } from './Counter';

const root = document.getElementById('counter')!;
hydrate(Counter, root, { initialCount: Number(root.dataset.initialCount) });
