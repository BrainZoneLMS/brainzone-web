const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

// Map HTML style string to JSX object string
function styleStringToJsx(styleStr) {
  if (!styleStr || typeof styleStr !== 'string') return '{}';
  const styles = {};
  styleStr.split(';').forEach(rule => {
    const trimmed = rule.trim();
    if (!trimmed) return;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) return;
    let key = trimmed.slice(0, colonIdx).trim();
    let val = trimmed.slice(colonIdx + 1).trim();
    // Convert kebab-case to camelCase
    // Special vendor prefix handling like -webkit-
    if (key.startsWith('-')) {
      const parts = key.slice(1).split('-');
      key = parts[0] + parts.slice(1).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('');
    } else {
      key = key.replace(/-([a-z])/g, (_, g) => g.toUpperCase());
    }
    // Clean quotes in val if any
    styles[key] = val;
  });
  return JSON.stringify(styles);
}

// Convert HTML inline handler code to safe execution
function convertEventHandler(code) {
  const sanitized = code.replace(/"/g, '&quot;');
  // Use function caller that preserves this as e.currentTarget
  return `(e) => { try { (new Function('event', 'e', ${JSON.stringify(code)})).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }`;
}

console.log('Converter test module ready');
