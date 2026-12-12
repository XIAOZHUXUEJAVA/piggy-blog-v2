'use client';

import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Clock3 } from 'lucide-react';
import { lifeClock } from '@/utils/lifeClock';
import { TypingAnimation } from '@/components/ui/typing-animation';
import { AboutExploreContext } from './AboutMotion';
import showcase from './AboutShowcase.module.css';
import styles from './AboutTerminal.module.css';
import clockStyles from './LifeClock.module.css';

const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const FastfetchReplayContext = createContext({ replayKey: 0, replay: () => {} });

export function AsciiCover() {
  const { replayKey } = useContext(FastfetchReplayContext);

  return <span className={styles.asciiCover} key={replayKey} />;
}

export function FastfetchTerminal({ children }: { children: ReactNode }) {
  const [outputReady, setOutputReady] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  return (
    <FastfetchReplayContext.Provider value={{ replayKey, replay: () => setReplayKey((key) => key + 1) }}>
      <div className={styles.terminal}>
        <p className={styles.prompt} aria-hidden="true">
          <span className={styles.user}>piggy</span>
          <span className={styles.at}>@</span>
          <span className={styles.host}>blog</span>
          <span className={styles.path}>~/about</span>
          <span className={styles.dollar}>$</span>
          <span className={styles.command}>
            <TypingAnimation duration={90} delay={250} onComplete={() => setOutputReady(true)}>
              fastfetch
            </TypingAnimation>
          </span>
        </p>
        <div className={styles.fetchOutput} data-ready={outputReady} aria-hidden={!outputReady}>
          {children}
        </div>
      </div>
    </FastfetchReplayContext.Provider>
  );
}

export function TerminalCommand() {
  const t = useTranslations('AboutProfile');
  const explore = useContext(AboutExploreContext);
  const { replay: replayAscii } = useContext(FastfetchReplayContext);
  const hintId = useId();
  const [command, setCommand] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [caret, setCaret] = useState({ position: 0, scrollLeft: 0, selected: false });

  const syncCaret = (input: HTMLInputElement) => {
    setCaret({
      position: input.selectionStart ?? input.value.length,
      scrollLeft: input.scrollLeft,
      selected: input.selectionStart !== input.selectionEnd,
    });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = command.trim();
    if (!value) return;
    if (value === 'ls') {
      setFeedback('');
      explore?.reveal();
    } else if (value === 'clear') {
      setFeedback('');
      setCommand('');
      explore?.hide();
    } else if (value === 'echo') {
      setFeedback('');
      setCommand('');
      replayAscii();
    } else {
      setFeedback(t('terminalUnknown', { command: value }));
    }
  };

  return (
    <div>
      <form className={styles.prompt} onSubmit={submit}>
        <span className={styles.promptPrefix} aria-hidden="true">
          <span className={styles.user}>piggy</span>
          <span className={styles.at}>@</span>
          <span className={styles.host}>blog</span>
          <span className={styles.path}>~/about</span>
          <span className={styles.dollar}>$</span>
        </span>
        <span className={styles.commandField}>
          <input
            className={styles.commandInput}
            aria-label={t('terminalLabel')}
            aria-describedby={feedback === '' ? undefined : hintId}
            aria-controls="about-explore"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={command}
            onChange={(event) => {
              setCommand(event.target.value);
              syncCaret(event.currentTarget);
            }}
            onSelect={(event) => syncCaret(event.currentTarget)}
            onScroll={(event) => syncCaret(event.currentTarget)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault();
            }}
          />
          {!caret.selected && (
            <span
              className={styles.caret}
              aria-hidden="true"
              style={{ left: `calc(${caret.position}ch - ${caret.scrollLeft}px)` }}
            />
          )}
        </span>
      </form>
      {feedback !== '' && (
        <p id={hintId} className={styles.terminalHint} role="status">
          {feedback ?? t('terminalHint')}
        </p>
      )}
    </div>
  );
}

export function LocalTime() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const interval = window.setInterval(update, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <span className={styles.localTime}>
      <span className={styles.liveDot} aria-hidden="true" />
      <time dateTime={now?.toISOString()}>{now ? clockFormat.format(now) : '--:--'}</time>
      <span className={styles.timezone}>UTC+8</span>
    </span>
  );
}

export function LifeClock() {
  const t = useTranslations('AboutStudio.scene');
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const scene = root.current?.closest('[data-about-scene]');
    if (!scene) return;

    let interval: number | undefined;
    const update = () => setNow(new Date());
    const sync = () => {
      if (!scene.hasAttribute('data-scene-running')) {
        window.clearInterval(interval);
        interval = undefined;
      } else if (interval === undefined) {
        update();
        interval = window.setInterval(update, 1000);
      }
    };
    const observer = new MutationObserver(sync);
    observer.observe(scene, { attributes: true, attributeFilter: ['data-scene-running'] });
    update();
    sync();
    return () => {
      observer.disconnect();
      window.clearInterval(interval);
    };
  }, []);

  const clock = now ? lifeClock(now) : null;
  const time = clock?.time ?? '--:--:--';

  return (
    <div ref={root} className={`${showcase.scenePanel} ${clockStyles.focusWidget}`}>
      <div className={clockStyles.clockHeading}>
        <span>
          <Clock3 size={12} /> {t('focus')}
        </span>
        <span className={clockStyles.clockTimezone}>UTC+8</span>
      </div>
      <strong className={clockStyles.liveClock}>
        <time dateTime={now?.toISOString()}>
          {time.slice(0, 5)}
          <span className={clockStyles.clockSeconds}>:{time.slice(6)}</span>
        </time>
      </strong>
      <div className={clockStyles.clockFooter}>
        <small>
          <i /> {clock ? t(clock.isWeekend ? 'resting' : 'working') : '…'}
        </small>
        <span className={clockStyles.clockTicks} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}
