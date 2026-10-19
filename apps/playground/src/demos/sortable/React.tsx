import { useRef, useState } from 'react';
import { moveItem, useSortable, type ReorderDetail } from '@yewdiel21/motion-kit/react';

type Board = Record<string, string[]>;

function moveCard(board: Board, { fromGroup, toGroup, fromIndex, toIndex }: ReorderDetail): Board {
  if (fromGroup === toGroup) return { ...board, [fromGroup]: moveItem(board[fromGroup]!, fromIndex, toIndex) };
  const from = [...board[fromGroup]!];
  const [card] = from.splice(fromIndex, 1);
  const to = [...board[toGroup]!];
  to.splice(toIndex, 0, card!);
  return { ...board, [fromGroup]: from, [toGroup]: to };
}

export default function Demo() {
  const listRef = useRef<HTMLUListElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [list, setList] = useState(['Desayunar', 'Responder correos', 'Entrenar', 'Leer 20 páginas']);
  const [board, setBoard] = useState<Board>({ ideas: ['Modo oscuro', 'Atajos'], ahora: ['Kanban'], listo: ['Temas'] });
  useSortable(listRef, { onReorder: ({ fromIndex, toIndex }) => setList((items) => moveItem(items, fromIndex, toIndex)) });
  useSortable(boardRef, { onReorder: (detail) => setBoard((current) => moveCard(current, detail)) });
  return (
    <div className="demo-stack">
      <ul className="sort-list" ref={listRef}>
        {list.map((task) => (
          <li key={task} className="sort-row" data-mk-item="" data-mk-id={task}>
            <span>{task}</span>
          </li>
        ))}
      </ul>
      <div className="board" ref={boardRef}>
        {Object.entries(board).map(([key, cards]) => (
          <div key={key} className="board-column">
            <p className="board-title">{key}</p>
            <ul className="board-cards" data-mk-sortable-group={key} aria-label={key}>
              {cards.map((card) => (
                <li key={card} className="board-card" data-mk-item="" data-mk-id={card}>
                  {card}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="out">React: el estado manda (useSortable + moveItem).</p>
    </div>
  );
}
