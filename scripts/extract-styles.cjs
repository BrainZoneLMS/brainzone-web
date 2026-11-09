const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

// Extract home style from HomePage.jsx
const homeJsx = fs.readFileSync('src/pages/HomePage.jsx', 'utf8');
const match = /<style>\{`([\s\S]*?)`\}<\/style>/.exec(homeJsx);
if (match) {
  fs.writeFileSync('src/styles/home.css', `/* Stylesheet for Home Page */\n\n` + match[1].trim(), 'utf8');
  console.log('Extracted home.css');
}

const styleMap = [
  { html: 'login.html', css: 'src/styles/login.css' },
  { html: 'register.html', css: 'src/styles/register.css' },
  { html: 'forgot-password.html', css: 'src/styles/forgot-password.css' },
  { html: 'certificate-verify.html', css: 'src/styles/certificate-verify.css' },
  { html: 'course-detail.html', css: 'src/styles/course-detail.css' },
  { html: 'student-dashboard.html', css: 'src/styles/student-dashboard.css' },
  { html: 'learn-player.html', css: 'src/styles/learn-player.css' },
  { html: 'quiz-room.html', css: 'src/styles/quiz-room.css' },
  { html: 'instructor-studio.html', css: 'src/styles/instructor-studio.css' },
  { html: 'admin-console.html', css: 'src/styles/admin-console.css' }
];

styleMap.forEach(({ html, css }) => {
  if (!fs.existsSync(html)) {
    console.warn(`File ${html} not found`);
    return;
  }
  const content = fs.readFileSync(html, 'utf8');
  const $ = cheerio.load(content, { decodeEntities: false });
  const styles = [];
  $('style').each((_, el) => {
    const txt = $(el).text().trim();
    if (txt) styles.push(txt);
  });
  const cssContent = `/* Stylesheet for ${path.basename(css, '.css')} */\n\n` + styles.join('\n\n');
  fs.writeFileSync(css, cssContent, 'utf8');
  console.log(`Extracted style to ${css} (${cssContent.length} bytes)`);
});
