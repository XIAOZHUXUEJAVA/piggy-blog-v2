import { useId, type ReactNode } from 'react';
import {
  Check,
  Code2,
  Command,
  Lightbulb,
  PencilRuler,
  Rocket,
} from 'lucide-react';
import { getImageProps } from 'next/image';
import { getTranslations } from 'next-intl/server';
import CareerTechIcon from '@/components/career/CareerTechIcon';
import { LifeClock } from './AboutTerminalLive';
import CruiserMotorcycle from './CruiserMotorcycle';
import MusicPlayer from './MusicPlayer';
import SceneryImage from './SceneryImage';
import styles from './AboutShowcase.module.css';
import motorcycle from './CruiserMotorcycle.module.css';
import projects from './ProjectsScene.module.css';
import scenery from './SceneryScene.module.css';
import toolkit from './ToolkitScene.module.css';

type SceneCopy = Record<string, string>;
type ZoomSource = { src: string; srcSet?: string };

function zoomSource(src: string, alt: string): ZoomSource {
  const { props } = getImageProps({ src, alt, width: 1086, height: 1448, quality: 100 });
  return { src: props.src, srcSet: props.srcSet };
}

function Dots() {
  return (
    <span className={toolkit.miniDots}>
      <i />
      <i />
      <i />
    </span>
  );
}

function ToolkitScene({ copy }: { copy: SceneCopy }) {
  const tools = [
    { name: 'Java', caption: 'BACKEND', className: toolkit.stackJava },
    { name: 'Spring Boot', caption: 'SERVICES', className: toolkit.stackSpring },
    { name: 'TypeScript', caption: 'TYPE SAFE', className: toolkit.stackTypeScript },
    { name: 'React', caption: 'INTERFACES', className: toolkit.stackReact },
    { name: 'Next.js', caption: 'WEB APPS', className: toolkit.stackTypeScript },
    { name: 'MySQL', caption: 'DATABASES', className: toolkit.stackJava },
    { name: 'Docker', caption: 'DELIVERY', className: toolkit.stackReact },
    { name: 'Git', caption: 'VERSION CONTROL', className: toolkit.stackSpring },
  ];
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={toolkit.toolkitList}>
        <div className={toolkit.sceneLabel}>
          <Command size={12} /> MY TOOLKIT <span>08</span>
        </div>
        <div className={toolkit.toolkitViewport}>
          <div className={toolkit.toolkitTrack}>
            {tools.map((tool) => (
              <div className={`${toolkit.toolRow} ${tool.className}`} key={tool.name}>
                <span className={toolkit.toolLogo}>
                  <CareerTechIcon name={tool.name} />
                </span>
                <span>
                  <strong>{tool.name}</strong>
                  <small>{tool.caption}</small>
                </span>
                <i />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={`${styles.scenePanel} ${toolkit.floatingEditor}`}>
        <div className={toolkit.miniToolbar}>
          <Dots />
          <span>hello.ts</span>
          <Code2 size={12} />
        </div>
        <div className={toolkit.codeBlock}>
          <p>
            <em>01</em>
            <b>const</b> developer = {'{'}
          </p>
          <p>
            <em>02</em>&nbsp; name: <span>{"'Piggy'"}</span>,
          </p>
          <p>
            <em>03</em>&nbsp; curiosity: <span>Infinity</span>,
          </p>
          <p>
            <em>04</em>&nbsp; mode: <span>{"'building'"}</span>
          </p>
          <p>
            <em>05</em>
            {'}'}
            <i className={toolkit.codeCaret} />
          </p>
        </div>
        <div className={toolkit.editorStatus}>
          <span>
            <Check size={11} /> {copy.typecheck}
          </span>
          <span>TS</span>
        </div>
      </div>
    </div>
  );
}

function ProjectsScene({ copy }: { copy: SceneCopy }) {
  const threadMaskId = `idea-thread-${useId()}`;
  const threadPath = 'M210 99 C325 36 455 62 457 111 C460 157 287 138 270 214 C263 247 336 279 422 254';

  return (
    <div className={`${styles.scene} ${projects.ideaScene}`} aria-hidden="true">
      <div className={projects.ideaBoardLabel}>
        <span>THE LITTLE IDEA BOARD</span>
      </div>
      <svg className={projects.ideaThread} viewBox="0 0 600 316" preserveAspectRatio="none" fill="none">
        <defs>
          <mask id={threadMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="316">
            <path className={projects.ideaThreadReveal} d={threadPath} pathLength="1" />
          </mask>
        </defs>
        <path d={threadPath} mask={`url(#${threadMaskId})`} />
        <path className={projects.ideaThreadArrow} d="m412 247 12 7-9 10" />
      </svg>
      <div className={`${projects.ideaNote} ${projects.ideaSeed}`}>
        <span className={projects.noteTape} />
        <span className={projects.noteLabel}>
          <Lightbulb size={15} /> WHAT IF...
        </span>
        <strong>{copy.noteIdea}</strong>
        <p>{copy.noteIdeaDetail}</p>
        <span className={projects.noteScribble} />
      </div>
      <div className={`${projects.ideaNote} ${projects.ideaTrial}`}>
        <span className={projects.noteTape} />
        <span className={projects.noteLabel}>
          <PencilRuler size={15} /> TRY IT OUT
        </span>
        <strong>{copy.noteTry}</strong>
        <p>{copy.noteTryDetail}</p>
        <div className={projects.noteSketch}>
          <i />
          <i />
          <i />
          <span />
        </div>
      </div>
      <div className={`${projects.ideaNote} ${projects.ideaDone}`}>
        <span className={projects.noteLabel}>
          <Rocket size={15} /> MADE IT REAL
        </span>
        <strong>{copy.noteDone}</strong>
        <p>
          <Check size={13} /> {copy.noteDoneDetail}
        </p>
      </div>
    </div>
  );
}

function LifeScene({
  shuffleLabel,
  pauseLabel,
  resumeLabel,
}: {
  shuffleLabel: string;
  pauseLabel: string;
  resumeLabel: string;
}) {
  return (
    <div className={`${styles.scene} ${styles.lifeScene}`}>
      <div className={`${styles.scenePanel} ${motorcycle.motorcycleCard}`} aria-hidden="true">
        <span className={motorcycle.motorcycleLabel}>OUT FOR A RIDE</span>
        <CruiserMotorcycle />
      </div>
      <MusicPlayer shuffleLabel={shuffleLabel} pauseLabel={pauseLabel} resumeLabel={resumeLabel} />
      <LifeClock />
    </div>
  );
}

function SceneryScene({ copy, clouds, street }: { copy: SceneCopy; clouds: ZoomSource; street: ZoomSource }) {
  return (
    <div className={`${styles.scene} ${styles.sceneryScene}`}>
      <figure className={`${scenery.sceneryPhoto} ${scenery.sceneryClouds}`}>
        <span className={scenery.photoTape} aria-hidden="true" />
        <SceneryImage src="/about-clouds.png" alt={copy.cloudsAlt} zoomImage={clouds} />
        <figcaption>01 / GOLDEN HOUR</figcaption>
      </figure>
      <figure className={`${scenery.sceneryPhoto} ${scenery.sceneryStreet}`}>
        <span className={scenery.photoTape} aria-hidden="true" />
        <SceneryImage src="/about-street.png" alt={copy.streetAlt} zoomImage={street} />
        <figcaption>02 / A LITTLE POETRY</figcaption>
      </figure>
    </div>
  );
}

export default async function AboutShowcase() {
  const t = await getTranslations('AboutStudio');
  const copy = t.raw('scene') as SceneCopy;
  const cards: {
    id: string;
    index: string;
    title: string;
    description: string;
    summary: string;
    Scene: ReactNode;
    tone: string;
    animated?: boolean;
  }[] = [
    {
      id: 'toolkit',
      index: '01 / THE TOOLKIT',
      title: t('toolkitTitle'),
      description: t('toolkitDescription'),
      summary: t('toolkitSummary'),
      Scene: <ToolkitScene copy={copy} />,
      tone: styles.toneAmber,
      animated: true,
    },
    {
      id: 'projects',
      index: '02 / THE PLAYGROUND',
      title: t('projectsTitle'),
      description: t('projectsDescription'),
      summary: t('projectsSummary'),
      Scene: <ProjectsScene copy={copy} />,
      tone: styles.toneGreen,
      animated: true,
    },
    {
      id: 'life',
      index: '03 / OFF THE SCREEN',
      title: t('lifeTitle'),
      description: t('lifeDescription'),
      summary: t('lifeSummary'),
      Scene: (
        <LifeScene
          shuffleLabel={t('shuffleTrack')}
          pauseLabel={t('pauseMusic')}
          resumeLabel={t('resumeMusic')}
        />
      ),
      tone: styles.toneClay,
      animated: true,
    },
    {
      id: 'scenery',
      index: '04 / LITTLE MOMENTS',
      title: t('sceneryTitle'),
      description: t('sceneryDescription'),
      summary: t('scenerySummary'),
      Scene: (
        <SceneryScene
          copy={copy}
          clouds={zoomSource('/about-clouds.png', copy.cloudsAlt)}
          street={zoomSource('/about-street.png', copy.streetAlt)}
        />
      ),
      tone: styles.toneClay,
    },
  ];
  return (
    <section id="about-explore" className={styles.explore} aria-labelledby="about-explore-title">
      <header className={styles.exploreHeader} data-about-reveal>
        <p className={styles.eyebrow}>A FEW THINGS ABOUT ME</p>
        <h2 id="about-explore-title" tabIndex={-1}>
          {t('sectionDescription')}
        </h2>
      </header>
      <div className={styles.showcaseGrid}>
        {cards.map((card, index) => (
          <article
            className={`${styles.showcaseCard} ${card.tone}`}
            key={card.id}
            data-about-scene
            data-about-reveal
            data-about-reveal-order={index}
            aria-labelledby={`about-${card.id}`}
          >
            <span className={styles.cardPaper} aria-hidden="true" />
            <header className={styles.cardHeading}>
              <div className={styles.cardHeadingRow}>
                <p className={styles.cardIndex}>{card.index}</p>
                {card.animated && (
                  <button
                    className={styles.sceneControl}
                    type="button"
                    data-scene-toggle
                    aria-label={t('pauseDemo', { name: card.title })}
                    aria-pressed="false"
                  >
                    <span className={styles.pauseAction} data-playback-icon="pause" aria-hidden="true" />
                    <span className={styles.resumeAction} data-playback-icon="play" aria-hidden="true" />
                    <span className="paper-icon-tooltip paper-icon-tooltip--end" aria-hidden="true">
                      <span className={styles.pauseAction}>{t('pauseAnimation')}</span>
                      <span className={styles.resumeAction}>{t('resumeAnimation')}</span>
                    </span>
                  </button>
                )}
              </div>
              <h3 id={`about-${card.id}`}>{card.title}</h3>
              <p>{card.description}</p>
            </header>
            <p className="sr-only">{card.summary}</p>
            {card.Scene}
            <div className={styles.cardFooter}>
              <span>{['🐷', '🌷', '🧸', '🌅'][index]}</span>
              <span>
                0{index + 1} / 0{cards.length}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
