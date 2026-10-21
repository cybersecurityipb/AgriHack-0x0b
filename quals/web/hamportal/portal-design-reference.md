# Student portal design reference

Reference source: supplied student-portal login capture (fictionalized for HamPORTAL).
Observed: 2026-10-19 through the connected in-app browser.

## Observed login page

- Desktop viewport: 1280 x 720.
- Split composition: blue illustrated welcome panel on the left (about 54%); pale lavender login panel on the right.
- Welcome artwork uses angled photo frames, yellow and green accents, and Indonesian welcome text.
- Font: Poppins, sans-serif.
- Login heading: 32px, RGB(38, 60, 146), hex #263c92.
- Form width at this viewport: about 342px.
- Field labels: 16px, RGB(108, 117, 125), hex #6c757d.
- White inputs: 42px high, 14px corner radius, 14px text.
- Submit button: full form width, about 39px high, 4px corner radius, white 14px text on RGB(77, 68, 181), hex #4d44b5.
- Form controls: username, password, Remember me, password-reset link, Masuk button, version label.
- Observed stylesheet references: AdminLTE 3, Font Awesome, Ionicons 2, iCheck Bootstrap, Google Fonts Poppins, /css/login.css, /css/site.css.

## Coverage and next step

The user signed in to the connected browser. The dashboard was inspected at the current narrow viewport and at 1440 x 900, including expanded and collapsed sidebar states. Other page templates, backend logic, and responsive breakpoint thresholds remain unobserved.

REA CLI 6.4.0 is installed and Codex registration passes its doctor check. REA MCP tools are not exposed to this agent, and no browser remote-debugging flags were found. These observations came from browser DOM/computed styles and a screenshot, not REA Evidence.

Reconstruction should use fictional student records and local challenge behavior. Keep real credentials, session material, and private student records out of the project.
## Authenticated dashboard observations

Measurements come from rendered DOM and computed CSS; no account values or authenticated URLs are retained here.

### Shell

- AdminLTE-style sidebar/header shell with utility classes prefixed `tw-` in dashboard content.
- White sidebar: 250px expanded; about 73.6px collapsed on desktop; hidden off-canvas at the observed narrow viewport (624px).
- White top navigation: 56px tall, hamburger on the left, navigation/message/notification icons and user menu on the right.
- Content background: #f3f4ff. Base text: #525f7f. Font: Poppins, 16px regular.
- Page title: 24px regular, #343a40.
- Sidebar labels: 14px, #343a40; submenu labels #777777.
- Active sidebar entry: white text, 25px radius, linear-gradient(90deg, #1e33f2 39.07%, #1e8cf2 100%).
- Sidebar shadow: 18px 4px 35px rgba(0,0,0,0.05).
- Footer: white, 12px #869099 text, copyright on the left and version on the right.

### Dashboard composition

- Yellow survey notice above the main dashboard, followed by a muted explanatory line.
- Desktop: broad main column and narrower right rail, approximately 3:1 with a 24px gutter.
- Narrow view: panels stack vertically and sidebar becomes off-canvas.
- Main column: announcements timeline, academic summary, tuition summary, scholarships, campus activities, pending verification, recent activities.
- Right rail: today's schedule, LMS assignments, LMS quizzes.
- Major panels: white, 16px corner radius, shadow 0 4px 4px rgba(0,0,0,0.04).
- Main panel padding: 20px vertically / 36px horizontally; right-rail padding: 36px.
- Panel gap: 24px. Panel headings: 18px / 700; announcement headings #263c92.
- Academic summary: four statistic tiles, 16px radius, 16px vertical / 28px horizontal padding. Highlighted GPA tile background #f5f3ff.
- Assignment/quiz entries: outlined inner panels, 12px radius, 16px padding, muted metadata and small date/time icons.
- Announcements: thin vertical timeline, purple dot, small timestamp, blue bold title, body copy and attachment action.
- Soft gray pill actions such as Lihat Semua and Lihat Semua Jadwal.

### Navigation inventory

- Beranda
- Akademik: Jadwal Kuliah, Jadwal Ujian, Rekapitulasi Studi, Kehadiran, Tugas Akhir, Kalender Akademik, Jadwal Prodi
- Rencana Studi: Perwalian, Pengisian KRS
- EPBM
- Catatan Kuliah
- Kemahasiswaan: Beasiswa, Aktivitas, Penyetaraan MBKM, Fasilitasi Aktivitas, Kolaborasi, Sertifikat Kompetensi, SKPI, KKN Tematik, Outbound, Work Analysis
- OMB: Nilai Penugasan, Sertifikat
- SPP: Transkrip SPP, Pencicilan SPP, Peninjauan Ulang SPP
- Kelulusan: Unggah Tugas Akhir, Survey Wisudawan, Pengajuan SKL, Pendaftaran Wisuda
- Upload File, Kesehatan, Kendaraan, Panduan

### Scope for a first local CTF frontend

Recreate the login page and dashboard shell using these measured tokens, with fictional student data. Support sidebar collapse, expandable menu groups, and local sample navigation. Keep external portal integrations out of local UI behavior. The challenge vulnerability, flag flow, and backend are not designed or inferred from the real portal.

### Verification limits

The login page and dashboard were observed directly; the sidebar toggle was exercised. This is a design reference, not a completed frontend or a pixel-difference audit. REA browser capture remains unavailable because no loopback CDP endpoint was exposed; no REA runtime analysis is claimed.