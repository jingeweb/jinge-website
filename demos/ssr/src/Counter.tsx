import { vm } from 'jinge';

export function Counter(props: { initialCount: number }) {
  const state = vm({ count: props.initialCount });
  return (
    <main>
      <p>
        当前计数 <output>{state.count}</output>
      </p>
      <button type="button" on:click={() => state.count++}>
        +1
      </button>
    </main>
  );
}
