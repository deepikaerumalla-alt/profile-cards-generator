// Profile Cards: turns a form into a shareable profile card.

const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const { createStore } = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;
const profiles = createStore(path.join(__dirname, 'data', 'profiles.json'), []);

const LIMITS = { name: 60, bio: 280, skills: 8, skill: 24 };
const COLORS = ['#4f46e5', '#0f766e', '#b45309', '#be185d', '#1d4ed8', '#6d28d9', '#047857', '#9f1239'];
const LINK_LABELS = { github: 'GitHub', linkedin: 'LinkedIn', website: 'Website' };

app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// TEXT HELPERS

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
}

function initialsOf(name) {
  const words = name.split(' ').filter(Boolean);
  const first = [...words[0]][0] || '';
  const last = words.length > 1 ? [...words[words.length - 1]][0] : '';
  return (first + last).toUpperCase();
}

function slugify(name) {
  const base = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'profile';
  return `${base}-${crypto.randomBytes(2).toString('hex')}`;
}

function colorFor(name) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (ch) => entities[ch]);
}

function webAddress(value, hosts) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (hosts && !hosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`))) return null;
    return url.href;
  } catch {
    return null;
  }
}

// TODO 1: Normalize skills

function normalizeSkills(value) {
  const items = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : [];

  const skills = [];
  const seen = new Set();

  for (const item of items) {
    const skill = cleanText(item);
    const key = skill.toLowerCase();

    if (skill && !seen.has(key)) {
      skills.push(skill);
      seen.add(key);
    }
  }

  return skills;
}

// TODO 2: Validate profile

function readProfile(body = {}) {
  const errors = {};

  const name = cleanText(body.name);

  if (name.length < 2) {
    errors.name = 'Enter a name of at least 2 characters.';
  } else if (name.length > LIMITS.name) {
    errors.name = `Keep the name to ${LIMITS.name} characters or fewer.`;
  }

  const bio = cleanText(body.bio);

  if (bio.length > LIMITS.bio) {
    errors.bio = `Keep the bio to ${LIMITS.bio} characters or fewer.`;
  }

  const skills = normalizeSkills(body.skills);

  if (skills.length > LIMITS.skills) {
    errors.skills = `Add no more than ${LIMITS.skills} skills.`;
  } else if (skills.some((skill) => skill.length > LIMITS.skill)) {
    errors.skills = `Each skill must be ${LIMITS.skill} characters or fewer.`;
  }

  const links = {};
  const submittedLinks = body.links || {};

  for (const field of ['github', 'linkedin', 'website']) {
    const value = cleanText(submittedLinks[field]);

    if (!value) continue;

    const hosts = field === 'github'
      ? ['github.com']
      : field === 'linkedin'
        ? ['linkedin.com']
        : undefined;

    const validAddress = webAddress(value, hosts);

    if (!validAddress) {
      errors[field] = field === 'website'
        ? 'Enter a valid HTTP or HTTPS website address.'
        : `Enter a valid ${LINK_LABELS[field]} address.`;
      continue;
    }

    if (field !== 'website' && !validAddress.startsWith('https://')) {
      errors[field] = `Use an HTTPS ${LINK_LABELS[field]} address.`;
      continue;
    }

    links[field] = validAddress;
  }

  if (Object.keys(errors).length > 0) return { errors };

  return { profile: { name, bio, skills, links } };
}

// HTML PAGES

function pageShell(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body class="card-page">
  <main>
    ${body}
    <p class="back"><a href="/">Make your own card</a></p>
  </main>
</body>
</html>`;
}

// TODO 4: Render profile card

function renderCardPage(p) {
  const bioHtml = p.bio
    ? `<p class="card-bio">${escapeHtml(p.bio)}</p>`
    : '';

  const skillsHtml = p.skills && p.skills.length
    ? `<ul class="chips">${p.skills.map((skill) =>
        `<li>${escapeHtml(skill)}</li>`
      ).join('')}</ul>`
    : '';

  const linksHtml = Object.entries(p.links || {})
    .filter(([key, value]) => LINK_LABELS[key] && value)
    .map(([key, value]) =>
      `<a class="card-link" href="${escapeHtml(value)}" target="_blank" rel="noopener noreferrer">${escapeHtml(LINK_LABELS[key])}</a>`
    ).join('');

  const cardLinksHtml = linksHtml
    ? `<div class="card-links">${linksHtml}</div>`
    : '';

  const cardHtml = `
    <article class="card" style="--card-color: ${escapeHtml(p.color)}">
      <div class="card-band"></div>
      <div class="avatar" aria-hidden="true">${escapeHtml(p.initials)}</div>
      <h1 class="card-name">${escapeHtml(p.name)}</h1>
      ${bioHtml}
      ${skillsHtml}
      ${cardLinksHtml}
    </article>
  `;

  return pageShell(`${p.name}: profile card`, cardHtml);
}

// ROUTES

app.get('/api/profiles', (req, res) => {
  const list = profiles.all()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12)
    .map((p) => ({ ...p, url: `/p/${p.slug}` }));

  res.json(list);
});

// TODO 3: Create and save profile

app.post('/api/profiles', (req, res) => {
  const { errors, profile } = readProfile(req.body);

  if (errors) {
    return res.status(400).json({
      error: 'Please fix the marked fields.',
      fields: errors
    });
  }

  const newProfile = {
    ...profile,
    id: crypto.randomUUID(),
    slug: slugify(profile.name),
    initials: initialsOf(profile.name),
    color: colorFor(profile.name),
    createdAt: new Date().toISOString()
  };

  profiles.save([newProfile, ...profiles.all()]);

  res.status(201).json({
    ...newProfile,
    url: `/p/${newProfile.slug}`
  });
});

// Individual card page

app.get('/p/:slug', (req, res) => {
  const profile = profiles.all().find((p) => p.slug === req.params.slug);

  if (!profile) {
    return res.status(404).send(
      pageShell('Card not found', '<h1>Card not found</h1><p>There is no card at this address.</p>')
    );
  }

  res.send(renderCardPage(profile));
});

// Unknown API routes

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'There is no API route at this address.' });
});

// Error handler

app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;

  if (status >= 500) console.error(err);

  res.status(status).json({
    error: status >= 500
      ? 'Something went wrong on the server.'
      : err.message
  });
});

// Start server

app.listen(PORT, () => {
  console.log(`Profile Cards is running at http://localhost:${PORT}`);
});
