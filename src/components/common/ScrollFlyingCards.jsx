import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react';
import './ScrollFlyingCards.css';

/**
 * ScrollFlyingCards
 * Scroll-driven flying card stack adapted faithfully from supplied TSX reference.
 * Uses Motion's useScroll/useTransform with sticky oversized background typography.
 */
export function ScrollFlyingCards({
  backgroundText = 'GREAT UI',
  cards = [],
  className = '',
  cardClassName = '',
  titleClassName = '',
  descriptionClassName = '',
  backgroundTextClassName = '',
  scrollContainerRef,
  animationOffset = 300,
  animationRotation = 10,
  animationScale = 0.85,
  animationBlur = 20
}) {
  const containerRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      ref={containerRef}
      className={`scroll-flying-cards ${shouldReduceMotion ? 'is-reduced-motion' : ''} ${className}`.trim()}
      style={shouldReduceMotion ? undefined : { minHeight: `${(cards.length + 1) * 100}vh` }}
    >
      <div className="scroll-flying-bg-layer" aria-hidden="true">
        <p className={`scroll-flying-bg-text ${backgroundTextClassName}`.trim()}>
          {backgroundText}
        </p>
      </div>

      <div className="scroll-flying-cards-column">
        {cards.map((card, index) => (
          <CardItem
            key={card.id}
            card={card}
            index={index}
            scrollContainerRef={scrollContainerRef}
            cardClassName={cardClassName}
            titleClassName={titleClassName}
            descriptionClassName={descriptionClassName}
            animationOffset={animationOffset}
            animationRotation={animationRotation}
            animationScale={animationScale}
            animationBlur={animationBlur}
            shouldReduceMotion={Boolean(shouldReduceMotion)}
          />
        ))}
      </div>
    </div>
  );
}

function CardItem({
  card,
  index,
  scrollContainerRef,
  cardClassName = '',
  titleClassName = '',
  descriptionClassName = '',
  animationOffset = 300,
  animationRotation = 10,
  animationScale = 0.85,
  animationBlur = 20,
  shouldReduceMotion = false
}) {
  const cardRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: cardRef,
    ...(scrollContainerRef ? { container: scrollContainerRef } : {}),
    offset: ['start end', 'end start']
  });

  const isEven = index % 2 === 0;

  const y = useTransform(
    scrollYProgress,
    [0, 0.4, 0.6, 1],
    [animationOffset, 0, 0, -animationOffset]
  );

  const x = useTransform(
    scrollYProgress,
    [0, 0.4, 0.6, 1],
    [0, 0, 0, 0]
  );

  const rotate = useTransform(
    scrollYProgress,
    [0, 0.4, 0.6, 1],
    [
      isEven ? -animationRotation : animationRotation,
      0,
      0,
      isEven ? animationRotation / 2 : -animationRotation / 2
    ]
  );

  const opacity = useTransform(
    scrollYProgress,
    [0, 0.35, 0.65, 1],
    [0, 1, 1, 0]
  );

  const scale = useTransform(
    scrollYProgress,
    [0, 0.4, 0.6, 1],
    [animationScale, 1, 1, animationScale + 0.05]
  );

  const filter = useTransform(
    scrollYProgress,
    [0, 0.35, 0.65, 1],
    [
      `blur(${animationBlur}px)`,
      'blur(0px)',
      'blur(0px)',
      `blur(${animationBlur / 2}px)`
    ]
  );

  return (
    <div
      id={card.sectionId || undefined}
      ref={cardRef}
      className="scroll-flying-slot"
    >
      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : { x, y, rotate, opacity, scale, filter }
        }
        className={`scroll-flying-card ${cardClassName} ${card.className || ''}`.trim()}
      >
        <div className="scroll-flying-card-copy">
          <h2 className={`scroll-flying-card-title ${titleClassName}`.trim()}>
            {index + 1}. {card.title}
          </h2>
          <p className={`scroll-flying-card-desc ${descriptionClassName}`.trim()}>
            {card.description}
          </p>
        </div>

        <div className="scroll-flying-card-media">
          {card.icon ? (
            card.icon
          ) : card.imageUrl ? (
            <img
              src={card.imageUrl}
              alt={card.title}
              className="scroll-flying-card-img"
              loading="lazy"
            />
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}

export default ScrollFlyingCards;
