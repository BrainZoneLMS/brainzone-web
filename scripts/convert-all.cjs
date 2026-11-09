const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const scriptsDir = path.join(__dirname, '..', 'public', 'scripts');
if (!fs.existsSync(scriptsDir)) {
  fs.mkdirSync(scriptsDir, { recursive: true });
}

function styleToObj(styleStr) {
  if (!styleStr || !styleStr.trim()) return '{}';
  const obj = {};
  styleStr.split(';').forEach(rule => {
    const trimmed = rule.trim();
    if (!trimmed) return;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) return;
    let prop = trimmed.substring(0, colonIdx).trim();
    let val = trimmed.substring(colonIdx + 1).trim();
    if (prop.startsWith('-')) {
      const parts = prop.slice(1).split('-');
      prop = parts[0] + parts.slice(1).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('');
    } else {
      prop = prop.replace(/-([a-z])/g, (_, g) => g.toUpperCase());
    }
    obj[prop] = val;
  });
  return JSON.stringify(obj);
}

const attrMap = {
  'class': 'className',
  'for': 'htmlFor',
  'tabindex': 'tabIndex',
  'autocomplete': 'autoComplete',
  'autofocus': 'autoFocus',
  'readonly': 'readOnly',
  'colspan': 'colSpan',
  'rowspan': 'rowSpan',
  'maxlength': 'maxLength',
  'minlength': 'minLength',
  'playsinline': 'playsInline',
  'novalidate': 'noValidate',
  'contenteditable': 'contentEditable',
  'crossorigin': 'crossOrigin',
  'spellcheck': 'spellCheck',
  'viewbox': 'viewBox',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
  'clip-path': 'clipPath',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'text-anchor': 'textAnchor'
};

const voidElements = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

function nodeToJsx(node) {
  if (node.type === 'text') {
    return node.data
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\{/g, '&#123;')
      .replace(/\}/g, '&#125;');
  }
  if (node.type === 'comment') {
    return `{/* ${node.data.trim()} */}`;
  }
  if (node.type === 'tag') {
    const tagName = node.name.toLowerCase();

    // Skip script and style tags inside body
    if (tagName === 'script' || tagName === 'style') {
      return '';
    }

    let attrs = '';
    for (const [key, val] of Object.entries(node.attribs)) {
      const lowerKey = key.toLowerCase();
      if (lowerKey.startsWith('on')) {
        const eventName = 'on' + lowerKey.charAt(2).toUpperCase() + lowerKey.slice(3);
        const code = val.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        attrs += ` ${eventName}={(e) => { try { (new Function('event', 'e', ${JSON.stringify(code)})).call(e.currentTarget, e, e); } catch (err) { console.error(err); } }}`;
      } else if (lowerKey === 'style') {
        attrs += ` style={${styleToObj(val)}}`;
      } else if (attrMap[lowerKey]) {
        attrs += ` ${attrMap[lowerKey]}="${val.replace(/"/g, '&quot;')}"`;
      } else if (lowerKey.includes('-')) {
        attrs += ` ${lowerKey}="${val.replace(/"/g, '&quot;')}"`;
      } else {
        attrs += ` ${key}="${val.replace(/"/g, '&quot;')}"`;
      }
    }

    if (voidElements.has(tagName)) {
      return `<${tagName}${attrs} />`;
    }

    const childrenJsx = (node.children || []).map(nodeToJsx).join('');
    return `<${tagName}${attrs}>${childrenJsx}</${tagName}>`;
  }
  return '';
}

function convertFile(htmlPath, jsxPath, componentName) {
  const content = fs.readFileSync(htmlPath, 'utf8');
  const $ = cheerio.load(content, { decodeEntities: false });

  // Extract all <style>
  const styles = [];
  $('style').each((_, el) => {
    styles.push($(el).text());
  });

  // Extract all inline <script>
  const scripts = [];
  $('script').each((_, el) => {
    const src = $(el).attr('src');
    if (!src) {
      const code = $(el).text();
      // Filter out tailwind.config since loaded globally in root index.html
      if (code && !code.includes('tailwind.config')) {
        scripts.push(code);
      }
    }
  });

  // Save scripts to public/scripts/<componentName>.js
  let scriptBlock = '';
  if (scripts.length > 0) {
    const scriptFilePath = path.join(scriptsDir, `${componentName}.js`);
    fs.writeFileSync(scriptFilePath, scripts.join('\n\n'), 'utf8');
    scriptBlock = `
  useEffect(() => {
    const scriptEl = document.createElement('script');
    scriptEl.src = '/scripts/${componentName}.js';
    document.body.appendChild(scriptEl);
    return () => {
      scriptEl.remove();
    };
  }, []);`;
  }

  // Serialize body children
  const bodyNodes = $('body').contents().toArray();
  const jsxBody = bodyNodes.map(nodeToJsx).join('\n');

  const styleBlock = styles.length > 0 ? `\n      <style>{\`${styles.join('\n')}\`}</style>` : '';

  const jsxContent = `import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function ${componentName}() {${scriptBlock}

  return (
    <div className="${componentName.toLowerCase()}-wrapper">${styleBlock}
${jsxBody}
    </div>
  );
}
`;

  fs.writeFileSync(jsxPath, jsxContent, 'utf8');
  console.log(`Converted ${htmlPath} -> ${jsxPath}`);
}

const files = [
  { html: 'src/pages/index_original.html', jsx: 'src/pages/HomePage.jsx', name: 'HomePage' },
  { html: 'login.html', jsx: 'src/pages/LoginPage.jsx', name: 'LoginPage' },
  { html: 'register.html', jsx: 'src/pages/RegisterPage.jsx', name: 'RegisterPage' },
  { html: 'forgot-password.html', jsx: 'src/pages/ForgotPasswordPage.jsx', name: 'ForgotPasswordPage' },
  { html: 'certificate-verify.html', jsx: 'src/pages/CertificateVerifyPage.jsx', name: 'CertificateVerifyPage' },
  { html: 'course-detail.html', jsx: 'src/pages/CourseDetailPage.jsx', name: 'CourseDetailPage' },
  { html: 'student-dashboard.html', jsx: 'src/pages/StudentDashboardPage.jsx', name: 'StudentDashboardPage' },
  { html: 'learn-player.html', jsx: 'src/pages/LearnPlayerPage.jsx', name: 'LearnPlayerPage' },
  { html: 'quiz-room.html', jsx: 'src/pages/QuizRoomPage.jsx', name: 'QuizRoomPage' },
  { html: 'instructor-studio.html', jsx: 'src/pages/InstructorStudioPage.jsx', name: 'InstructorStudioPage' },
  { html: 'admin-console.html', jsx: 'src/pages/AdminConsolePage.jsx', name: 'AdminConsolePage' }
];

files.forEach(f => {
  if (fs.existsSync(f.html)) {
    convertFile(f.html, f.jsx, f.name);
  } else {
    console.warn(`File not found: ${f.html}`);
  }
});
