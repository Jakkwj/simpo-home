import React from "react";
import Link from "@docusaurus/Link";
import Translate from "@docusaurus/Translate";
import { FiArrowRight, FiChevronRight } from "react-icons/fi";
import styles from "./CaseBanner.module.css";

function Flowsheet() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 90 58"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M2 25h85m-4-4 4 4-4 4M67 34v11H18V34m-3 4 3-4 3 4" />
      {[8, 33].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M0 14v17c0 6 19 6 19 0V14" fill="var(--tank)" />
          <ellipse cx="9.5" cy="14" rx="9.5" ry="4" fill="var(--top)" />
          <path d="M4 26v4" stroke="var(--top)" strokeWidth="2.4" />
        </g>
      ))}
      <g stroke="var(--aqua)">
        <path d="M58 15h21l-6 17-5 3-5-3Z" fill="var(--water)" />
        <path d="M61 21h15" />
      </g>
    </svg>
  );
}

function TreatmentPlant() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 90 58"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M10 32V15L33 6v9l22-9v26Z" fill="var(--tank)" />
      <path d="M17 21h5m6 0h5m6 0h5" strokeWidth="3" />
      <path d="M3 47h82" />
      <g stroke="var(--aqua)">
        <path d="M30 30v10a27 8 0 0 0 54 0V30" fill="var(--water)" />
        <ellipse cx="57" cy="30" rx="27" ry="8" fill="var(--top)" />
        <ellipse cx="57" cy="30" rx="21" ry="4.5" fill="var(--water)" />
        <path d="M57 22v8l25 2M57 30l-24-3" />
        <circle cx="57" cy="30" r="2.3" fill="var(--top)" />
      </g>
      <path d="M4 33q4-4 8 0t8 0t8 0M4 39q4-4 8 0t8 0t8 0" stroke="var(--aqua)" />
    </svg>
  );
}

function Curves() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 90 58"
      aria-hidden="true"
      fill="none"
      strokeWidth="2.3"
      strokeLinecap="round"
    >
      <path
        d="M5 16h80M5 31h80M5 46h80M21 6v45M45 6v45M69 6v45"
        stroke="currentColor"
        strokeWidth="1"
        opacity=".15"
      />
      <path
        d="M5 45C17 44 22 40 29 31S44 13 54 12 75 10 85 10"
        stroke="currentColor"
      />
      <path d="M5 11C19 12 23 16 33 27S49 43 85 44" stroke="var(--aqua)" />
      <g stroke="currentColor" fill="var(--top)" strokeWidth="1.8">
        <circle cx="13" cy="43" r="3" />
        <circle cx="29" cy="31" r="3" />
        <circle cx="48" cy="13.5" r="3" />
        <circle cx="72" cy="10.5" r="3" />
      </g>
    </svg>
  );
}

export default function CaseBanner() {
  return (
    <section className={styles.banner} aria-labelledby="case-studies">
      <div className={styles.intro}>
        <h2 id="case-studies">
          <Translate id="home.cases.title">Case studies</Translate>
        </h2>
        <Link to="/docs/category/case-study">
          <Translate id="home.cases.all">View all cases</Translate>
          <FiArrowRight aria-hidden="true" />
        </Link>
      </div>
      <Link className={styles.item} to="/docs/CaseStudy/BSM1">
        <Flowsheet />
        <span>
          <strong>
            <Translate id="home.cases.bsm1">BSM1 benchmark</Translate>
          </strong>
          <span>
            <Translate id="home.cases.bsm1.text">
              Compare open- and closed-loop effluent quality.
            </Translate>
          </span>
        </span>
        <FiChevronRight aria-hidden="true" />
      </Link>
      <Link className={styles.item} to="/docs/category/wwtp">
        <TreatmentPlant />
        <span>
          <strong>
            <Translate id="home.cases.wwtp">WWTP</Translate>
          </strong>
          <span>
            <Translate id="home.cases.wwtp.text">
              Compare simulations with plant measurements.
            </Translate>
          </span>
        </span>
        <FiChevronRight aria-hidden="true" />
      </Link>
      <Link className={styles.item} to="/docs/category/paper-reproductions">
        <Curves />
        <span>
          <strong>
            <Translate id="home.cases.papers">Paper reproductions</Translate>
          </strong>
          <span>
            <Translate id="home.cases.papers.text">
              Compare SIMPO curves with published results.
            </Translate>
          </span>
        </span>
        <FiChevronRight aria-hidden="true" />
      </Link>
    </section>
  );
}
