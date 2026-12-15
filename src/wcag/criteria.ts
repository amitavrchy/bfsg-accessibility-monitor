import type { WcagCriterion } from '../types';

/**
 * WCAG 2.1 success criteria (levels A + AA) relevant for automated axe-core checks.
 * German titles follow the official German WCAG 2.1 translation.
 * EN 301 549 chapter 9 mirrors WCAG: clause "9.<criterion>".
 *
 * TODO: complete the table with all 50 WCAG 2.1 A/AA criteria (incl. ones that need manual testing)
 *       so manual audit findings can be recorded against the same catalogue.
 */
const c = (
  id: string,
  level: WcagCriterion['level'],
  version: WcagCriterion['version'],
  en: string,
  de: string,
): WcagCriterion => ({ id, level, version, title: { en, de }, en301549: `9.${id}` });

export const WCAG_CRITERIA: Record<string, WcagCriterion> = Object.fromEntries(
  [
    c('1.1.1', 'A', '2.0', 'Non-text Content', 'Nicht-Text-Inhalt'),
    c('1.2.2', 'A', '2.0', 'Captions (Prerecorded)', 'Untertitel (aufgezeichnet)'),
    c('1.3.1', 'A', '2.0', 'Info and Relationships', 'Info und Beziehungen'),
    c('1.3.5', 'AA', '2.1', 'Identify Input Purpose', 'Bestimmung des Zwecks einer Eingabe'),
    c('1.4.1', 'A', '2.0', 'Use of Color', 'Benutzung von Farbe'),
    c('1.4.2', 'A', '2.0', 'Audio Control', 'Audio-Steuerelement'),
    c('1.4.3', 'AA', '2.0', 'Contrast (Minimum)', 'Kontrast (Minimum)'),
    c('1.4.4', 'AA', '2.0', 'Resize Text', 'Textgröße ändern'),
    c('1.4.10', 'AA', '2.1', 'Reflow', 'Umfließen (Reflow)'),
    c('1.4.11', 'AA', '2.1', 'Non-text Contrast', 'Nicht-Text-Kontrast'),
    c('1.4.12', 'AA', '2.1', 'Text Spacing', 'Textabstand'),
    c('2.1.1', 'A', '2.0', 'Keyboard', 'Tastatur'),
    c('2.2.1', 'A', '2.0', 'Timing Adjustable', 'Zeiteinteilung anpassbar'),
    c('2.2.2', 'A', '2.0', 'Pause, Stop, Hide', 'Pausieren, beenden, ausblenden'),
    c('2.4.1', 'A', '2.0', 'Bypass Blocks', 'Blöcke umgehen'),
    c('2.4.2', 'A', '2.0', 'Page Titled', 'Seite mit Titel versehen'),
    c('2.4.4', 'A', '2.0', 'Link Purpose (In Context)', 'Linkzweck (im Kontext)'),
    c('2.4.7', 'AA', '2.0', 'Focus Visible', 'Fokus sichtbar'),
    c('2.5.3', 'A', '2.1', 'Label in Name', 'Beschriftung im Namen'),
    c('3.1.1', 'A', '2.0', 'Language of Page', 'Sprache der Seite'),
    c('3.1.2', 'AA', '2.0', 'Language of Parts', 'Sprache von Teilen'),
    c('3.3.2', 'A', '2.0', 'Labels or Instructions', 'Beschriftungen oder Anweisungen'),
    c('4.1.1', 'A', '2.0', 'Parsing', 'Syntaxanalyse'),
    c('4.1.2', 'A', '2.0', 'Name, Role, Value', 'Name, Rolle, Wert'),
  ].map((x) => [x.id, x]),
);
