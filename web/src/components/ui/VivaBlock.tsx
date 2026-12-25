import type { ComponentPropsWithRef, ReactNode } from 'react';
import styles from './VivaBlock.module.css';

export type VivaBlockState =
  | 'still'
  | 'moved'
  | 'conflict'
  | 'waiting'
  | 'quiet';

interface VivaBlockLook {
  name: ReactNode;
  detail?: ReactNode;
  note?: ReactNode;
  icons?: ReactNode;
  state?: VivaBlockState;
  /** Sits lower on the board: this booking can no longer move. */
  fixed?: boolean;
  selected?: boolean;
  /** One line tall, for a board that has to show a whole week. */
  slim?: boolean;
}

export type VivaBlockProps = VivaBlockLook &
  Omit<ComponentPropsWithRef<'button'>, 'name' | 'type' | 'children'>;

export type VivaBlockFaceProps = VivaBlockLook &
  Omit<ComponentPropsWithRef<'div'>, 'children'>;

function lookClasses(
  { state = 'still', fixed, selected, slim, note }: VivaBlockLook,
  className: string | undefined,
) {
  return [
    styles.block,
    styles[state],
    fixed ? styles.fixed : '',
    selected ? styles.selected : '',
    slim ? styles.slim : '',
    slim && note ? styles.slimNote : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
}

function BlockBody({ name, detail, note, icons }: VivaBlockLook) {
  return (
    <>
      <span className={styles.shadow} aria-hidden="true" />
      <span className={styles.body} data-block-body="">
        <span className={styles.face}>
          <span className={styles.nameRow}>
            <span className={styles.name}>{name}</span>
            {icons}
          </span>
          {detail ? <span className={styles.detail}>{detail}</span> : null}
          {note ? <span className={styles.note}>{note}</span> : null}
        </span>
      </span>
    </>
  );
}

/** A booking you can press. */
export function VivaBlock({
  name,
  detail,
  note,
  icons,
  state,
  fixed,
  selected,
  slim,
  className,
  ...props
}: VivaBlockProps) {
  return (
    <button
      type="button"
      {...props}
      className={`${lookClasses({ name, note, state, fixed, selected, slim }, className)} ${styles.pressable}`}
    >
      <BlockBody name={name} detail={detail} note={note} icons={icons} />
    </button>
  );
}

/** The same solid block, for places where it is not a control. */
export function VivaBlockFace({
  name,
  detail,
  note,
  icons,
  state,
  fixed,
  selected,
  className,
  ...props
}: VivaBlockFaceProps) {
  return (
    <div {...props} className={lookClasses({ name, state, fixed, selected }, className)}>
      <BlockBody name={name} detail={detail} note={note} icons={icons} />
    </div>
  );
}
