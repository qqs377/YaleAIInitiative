/* =====================================================================
   Yale Cores AI Initiative — configuration
   The anon key is a PUBLIC key (safe to ship in a static site); all
   access rules are enforced by Row Level Security in Supabase.
   ===================================================================== */
window.AII = window.AII || {};

AII.config = {
  SUPABASE_URL: 'https://dpopxtljjdkkzcnxwyfx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRwb3B4dGxqamRra3pjbnh3eWZ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQwODAyMjIsImV4cCI6MjA2OTY1NjIyMn0.udAGcJa2CjZfKec34_QL-uBymgu2g9x9mWRrelwr11I',

  // Optional: shown in the footer / About page. Leave '' to hide.
  CONTACT_EMAIL: '',

  POST_TYPES: {
    question:  { label: 'Question',          icon: '❓' },
    challenge: { label: 'Challenge',         icon: '🧩' },
    offer:     { label: 'Offering help',     icon: '🤝' },
    idea:      { label: 'Idea / Discussion', icon: '💡' },
  },

  BOARD_CATEGORIES: [
    'Getting started',
    'Data analysis & statistics',
    'Imaging & microscopy',
    'Omics (genomics, proteomics, metabolomics)',
    'Automation & agents',
    'Instrument / LIMS / iLab integration',
    'Coding with AI',
    'Writing, reports & documentation',
    'Service requests & user support',
    'Policy, privacy & compliance',
    'Training & adoption',
    'Other',
  ],

  HIGHLIGHT_TAGS: ['Idea', 'Tip', 'Use case', 'Success story', 'Tool spotlight', 'Lesson learned', 'Announcement'],

  RESOURCE_CATEGORIES: [
    'AI tool',
    'Prompt / template',
    'Guide / documentation',
    'Code / script',
    'Policy & compliance',
    'Training / course',
    'Dataset / benchmark',
    'Other',
  ],

  TUTORIAL_LEVELS: ['Beginner', 'Intermediate', 'Advanced'],
  TUTORIAL_CATEGORIES: ['AI fundamentals', 'Prompting', 'Agents & automation', 'Coding with AI', 'Data analysis', 'Imaging', 'Responsible AI', 'Core showcase', 'Other'],

  MEMBER_ROLES: ['Core director', 'Core staff / scientist', 'Faculty', 'Postdoc / student', 'IT / data science', 'Administration', 'Other'],
};

AII.sb = window.supabase.createClient(AII.config.SUPABASE_URL, AII.config.SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/* ---------- Form field definitions (shared by public forms & organizer panel) ---------- */
(function () {
  const C = AII.config;
  const F = {};

  F.post = [
    { k: 'post_type', label: 'What kind of post is this?', type: 'select', req: true,
      options: Object.entries(C.POST_TYPES).map(([v, t]) => [v, `${t.icon} ${t.label}`]) },
    { k: 'category', label: 'Topic', type: 'select', req: true, options: C.BOARD_CATEGORIES },
    { k: 'title', label: 'Title', req: true, min: 3, max: 200, full: true,
      ph: 'e.g., How do you validate AI-generated analysis scripts before using them?' },
    { k: 'body', label: 'Details', type: 'textarea', req: true, min: 10, max: 5000, rows: 7, full: true,
      ph: 'Describe the challenge or question, what you have tried, and what kind of help would be useful. If you are offering help, describe what you can share.' },
    { k: 'alias', label: 'Display name (optional)', max: 60, ph: 'Anonymous', help: 'Leave blank to stay anonymous.' },
    { k: 'core', label: 'Core / area (optional)', max: 120, ph: 'e.g., Imaging, Proteomics' },
    { k: 'confirm', type: 'checkbox', req: true, noSave: true, full: true,
      label: 'I confirm this post contains no PHI / patient data, passwords, or confidential or unpublished information.' },
  ];

  F.adminPost = [
    { k: 'post_type', label: 'Type', type: 'select', req: true, options: Object.entries(C.POST_TYPES).map(([v, t]) => [v, t.label]) },
    { k: 'category', label: 'Topic', type: 'select', options: C.BOARD_CATEGORIES },
    { k: 'title', label: 'Title', req: true, max: 200, full: true },
    { k: 'body', label: 'Body', type: 'textarea', req: true, max: 5000, rows: 6, full: true },
    { k: 'alias', label: 'Display name', req: true, max: 60 },
    { k: 'status', label: 'Status', type: 'select', req: true, options: [['open', 'Open'], ['resolved', 'Resolved']] },
    { k: 'is_pinned', label: 'Pinned to top', type: 'checkbox' },
    { k: 'is_hidden', label: 'Hidden from public', type: 'checkbox' },
  ];

  F.event = [
    { k: 'kind', label: 'Type', type: 'select', req: true, options: [['event', 'Event'], ['news', 'News']] },
    { k: 'title', label: 'Title', req: true, max: 200 },
    { k: 'summary', label: 'Short summary', type: 'textarea', rows: 2, max: 600, full: true },
    { k: 'body', label: 'Full details / agenda (optional)', type: 'textarea', rows: 7, max: 8000, full: true },
    { k: 'event_date', label: 'Start (or publish date for news)', type: 'datetime-local' },
    { k: 'end_date', label: 'End (optional)', type: 'datetime-local' },
    { k: 'location', label: 'Location', max: 200, ph: 'Room / building or Zoom' },
    { k: 'link', label: 'Registration / info link', type: 'url', max: 500 },
    { k: 'image_url', label: 'Image URL (optional)', type: 'url', max: 500, full: true, help: 'e.g. a banner saved in your GitHub repo: https://<user>.github.io/<repo>/assets/banner.jpg' },
    { k: 'is_featured', label: 'Feature on the home page', type: 'checkbox' },
  ];

  F.highlightPublic = [
    { k: 'title', label: 'Title', req: true, min: 3, max: 200, full: true },
    { k: 'tag', label: 'Type', type: 'select', req: true, options: C.HIGHLIGHT_TAGS },
    { k: 'author', label: 'Your name (optional)', max: 80, ph: 'Leave blank to stay anonymous' },
    { k: 'body', label: 'Describe the idea', type: 'textarea', req: true, max: 4000, rows: 6, full: true },
    { k: 'link', label: 'Link (optional)', type: 'url', max: 500, full: true },
  ];
  F.highlight = F.highlightPublic.concat([
    { k: 'is_pinned', label: 'Pinned', type: 'checkbox' },
    { k: 'approved', label: 'Approved (visible on site)', type: 'checkbox' },
  ]);

  F.tutorialPublic = [
    { k: 'title', label: 'Title', req: true, min: 3, max: 200, full: true },
    { k: 'video_url', label: 'Video link', req: true, max: 500, full: true,
      ph: 'https://www.youtube.com/watch?v=…',
      help: 'YouTube or Vimeo link, or a path to a video file in the GitHub repo (e.g. videos/intro.mp4).' },
    { k: 'description', label: 'Description', type: 'textarea', rows: 4, max: 2000, full: true },
    { k: 'level', label: 'Level', type: 'select', options: C.TUTORIAL_LEVELS },
    { k: 'category', label: 'Category', type: 'select', options: C.TUTORIAL_CATEGORIES },
    { k: 'duration', label: 'Duration', max: 40, ph: 'e.g. 12 min' },
    { k: 'presenter', label: 'Presenter / source', max: 120 },
  ];
  F.tutorial = F.tutorialPublic.concat([{ k: 'approved', label: 'Approved (visible on site)', type: 'checkbox' }]);

  F.resourcePublic = [
    { k: 'title', label: 'Title', req: true, min: 3, max: 200, full: true },
    { k: 'url', label: 'Link', type: 'url', req: true, max: 500, full: true },
    { k: 'category', label: 'Category', type: 'select', req: true, options: C.RESOURCE_CATEGORIES },
    { k: 'submitted_by', label: 'Your name (optional)', max: 80 },
    { k: 'description', label: 'Why is it useful?', type: 'textarea', rows: 4, max: 2000, full: true },
    { k: 'tags', label: 'Tags (comma separated)', type: 'tags', full: true, ph: 'e.g. imaging, python, agents' },
  ];
  F.resource = F.resourcePublic.concat([{ k: 'approved', label: 'Approved (visible on site)', type: 'checkbox' }]);

  F.corePublic = [
    { k: 'core_name', label: 'Core name', req: true, min: 2, max: 160 },
    { k: 'department', label: 'Department / school', max: 160 },
    { k: 'description', label: 'What does the core do?', type: 'textarea', req: true, rows: 3, max: 2000, full: true },
    { k: 'ai_use_cases', label: 'How are you using (or hoping to use) AI?', type: 'textarea', rows: 4, max: 3000, full: true },
    { k: 'tools', label: 'AI tools in use (comma separated)', type: 'tags', full: true, ph: 'e.g. Clarity, Python, Cellpose' },
    { k: 'contact_name', label: 'Contact person', max: 120 },
    { k: 'contact_email', label: 'Contact email', type: 'email', max: 200 },
    { k: 'website', label: 'Core website', type: 'url', max: 500, full: true },
  ];
  F.core = F.corePublic.concat([{ k: 'approved', label: 'Approved (visible on site)', type: 'checkbox' }]);

  F.member = [
    { k: 'name', label: 'Name', req: true, max: 120 },
    { k: 'email', label: 'Email', type: 'email', req: true, max: 200, ph: 'netid@yale.edu' },
    { k: 'core', label: 'Core / department', req: true, max: 160 },
    { k: 'role', label: 'Role', type: 'select', options: C.MEMBER_ROLES },
    { k: 'interests', label: 'What would you like to learn or do with AI?', type: 'textarea', rows: 3, max: 2000, full: true },
    { k: 'can_help', label: 'What could you help others with? (optional)', type: 'textarea', rows: 3, max: 2000, full: true },
    { k: 'wants_updates', label: 'Email me about events and news (1–3 big events a year + occasional updates)', type: 'checkbox', full: true },
  ];

  AII.fields = F;
})();
