import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import '../../styles/certificate-template.css';

/**
 * BrainZone Certificate of Achievement Template
 * Matches the official A4 Landscape Navy & Gold certificate specification.
 *
 * @param {Object} props
 * @param {string} [props.studentName] - Full name of the certified student
 * @param {string} [props.courseTitle] - Completed course title
 * @param {string} [props.issuedAt] - Date issued display string
 * @param {string} [props.certificateUuid] - Unique certificate identifier
 * @param {'h1'|'h2'|'p'} [props.headingAs='h2'] - Heading element to avoid duplicate h1 landmarks
 * @param {boolean} [props.enablePrintPortal=false] - Mounts a print-only portal for clean A4 landscape printing
 * @param {string} [props.className=''] - Optional wrapper class
 */
export default function CertificateTemplate({
  studentName = 'Lê Quốc Bảo',
  courseTitle = 'Distributed Tracing & Observability với OpenTelemetry & Grafana',
  issuedAt = '18/09/2026',
  certificateUuid = 'LMS-CERT-2026-8821',
  headingAs = 'h2',
  enablePrintPortal = false,
  className = '',
}) {
  const HeadingTag = headingAs;

  useEffect(() => {
    if (!enablePrintPortal || typeof document === 'undefined') return undefined;
    document.body.classList.add('bz-cert-print-ready');
    return () => {
      document.body.classList.remove('bz-cert-print-ready');
    };
  }, [enablePrintPortal]);

  const certificateMarkup = (
    <div className={`bz-cert-frame ${className}`.trim()}>
      <article className="bz-cert" aria-label="BrainZone Certificate of Achievement">
        <div className="bz-cert-corner bz-cert-corner-tl" aria-hidden="true" />
        <div className="bz-cert-corner bz-cert-corner-br" aria-hidden="true" />

        <header className="bz-cert-header">
          <p className="bz-cert-eyebrow">
            BRAINZONE LEARNING MANAGEMENT SYSTEM
          </p>

          <HeadingTag className="bz-cert-heading">Certificate</HeadingTag>

          <p className="bz-cert-subtitle">Of Achievement</p>

          <p className="bz-cert-intro">
            This is to certify that
          </p>
        </header>

        {/* Gold Seal */}
        <div className="bz-cert-seal" aria-hidden="true">
          <div className="bz-cert-seal-ribbon bz-cert-ribbon-left" />
          <div className="bz-cert-seal-ribbon bz-cert-ribbon-right" />

          <div className="bz-cert-seal-edge">
            <div className="bz-cert-seal-inner">
              <span className="bz-cert-seal-star">✦</span>
              <span className="bz-cert-seal-brand">BRAINZONE</span>
              <span className="bz-cert-seal-label">LMS</span>
            </div>
          </div>
        </div>

        {/* Student & Course Information */}
        <section className="bz-cert-recipient">
          <p className="bz-cert-student">{studentName}</p>

          <div className="bz-cert-ornament" aria-hidden="true">
            <span />
          </div>

          <p className="bz-cert-completion">
            has successfully completed the course
          </p>

          <p className="bz-cert-course">{courseTitle}</p>

          <p className="bz-cert-description">
            and has met the requirements for this course.<br />
            This certificate is proudly presented by BrainZone.
          </p>
        </section>

        {/* Footer */}
        <footer className="bz-cert-footer">
          <div className="bz-cert-signature">
            <div className="bz-cert-signature-mark" aria-hidden="true">BrainZone</div>

            <div className="bz-cert-signature-line" aria-hidden="true" />

            <strong>BrainZone</strong>
            <span>Certificate Issuing Authority</span>
          </div>

          <div className="bz-cert-meta">
            <p>
              <span className="bz-cert-meta-icon" aria-hidden="true">▦</span>
              <strong>Date Issued:</strong>{' '}
              <span>{issuedAt}</span>
            </p>

            <p>
              <span className="bz-cert-meta-icon" aria-hidden="true">◇</span>
              <strong>Certificate ID:</strong>{' '}
              <span>{certificateUuid}</span>
            </p>
          </div>
        </footer>
      </article>
    </div>
  );

  return (
    <>
      {certificateMarkup}
      {enablePrintPortal && typeof document !== 'undefined'
        ? createPortal(
            <div className="bz-print-only-cert" aria-hidden="true">
              {certificateMarkup}
            </div>,
            document.body
          )
        : null}
    </>
  );
}
