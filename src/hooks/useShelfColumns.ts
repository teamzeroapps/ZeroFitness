import { useEffect, useState } from 'react';

const BREAKPOINTS: readonly { query: string; columns: number }[] = [
  { query: '(min-width: 1024px)', columns: 4 },
  { query: '(min-width: 640px)', columns: 3 },
];

function currentColumns(): number {
  const match = BREAKPOINTS.find((bp) => window.matchMedia(bp.query).matches);
  return match ? match.columns : 2;
}

export function useShelfColumns(): number {
  const [columns, setColumns] = useState(currentColumns);

  useEffect(() => {
    const lists = BREAKPOINTS.map((bp) => window.matchMedia(bp.query));
    const update = () => setColumns(currentColumns());
    lists.forEach((list) => list.addEventListener('change', update));
    return () => lists.forEach((list) => list.removeEventListener('change', update));
  }, []);

  return columns;
}
