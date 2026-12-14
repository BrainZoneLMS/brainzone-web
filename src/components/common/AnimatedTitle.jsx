import React, { useState, useEffect, useMemo } from 'react';

export function SparkleIcon({ className = '', style = {} }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-6 h-6 text-[#E5382E] inline-block shrink-0 ${className}`}
      style={style}
      fill="currentColor"
    >
      <path d="M12 0c.8 6.5 4.5 10.2 12 12-7.5 1.8-11.2 5.5-12 12-.8-6.5-4.5-10.2-12-12C7.5 10.2 11.2 6.5 12 0z" />
    </svg>
  );
}

export default function AnimatedTitle({ lines = [], sparkles = 'none', className = '' }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = React.useRef(null);

  const parsedLines = useMemo(() => {
    let wordCount = 0;
    return lines.map((line) => {
      const words = line.trim().split(/\s+/);
      const lineData = {
        words,
        startIndex: wordCount,
      };
      wordCount += words.length;
      return lineData;
    });
  }, [lines]);

  const totalWords = useMemo(() => {
    return parsedLines.reduce((acc, l) => acc + l.words.length, 0);
  }, [parsedLines]);

  useEffect(() => {
    let ticking = false;

    const checkVisibility = () => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const inView = rect.bottom > 120 && rect.top < vh - 70;
      setIsVisible(inView);
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(checkVisibility);
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    checkVisibility();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`heading-sweep-group ${isVisible ? 'is-visible' : ''} ${className}`}
      style={{ '--total-words': totalWords }}
    >
      <div className="relative inline-block">
        {sparkles === 'both' && (
          <>
            <SparkleIcon className="sparkle-left absolute -left-8 -top-3 w-6 h-6" />
            <SparkleIcon className="sparkle-right absolute -right-8 -top-3 w-6 h-6" />
          </>
        )}
        {sparkles === 'top' && (
          <SparkleIcon className="sparkle-top w-6 h-6 mx-auto mb-2 text-[#E5382E]" />
        )}

        <h2 className="sec-title text-3xl sm:text-4xl font-extrabold text-[#0B4B52] leading-tight">
          {parsedLines.map((lineData, lineIdx) => (
            <React.Fragment key={lineIdx}>
              {lineIdx > 0 && <br />}
              <span className="hl">
                {lineData.words.map((word, wIdx) => {
                  const globalIdx = lineData.startIndex + wIdx;
                  const revIdx = totalWords - 1 - globalIdx;
                  return (
                    <span
                      key={wIdx}
                      className="word-glide"
                      style={{
                        '--word-idx': globalIdx,
                        '--rev-idx': revIdx,
                      }}
                    >
                      {word}{wIdx < lineData.words.length - 1 ? '\u00A0' : ''}
                    </span>
                  );
                })}
              </span>
            </React.Fragment>
          ))}
        </h2>
      </div>
    </div>
  );
}
