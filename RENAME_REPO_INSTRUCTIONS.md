# How to Fix Your Website URL

To change your website URL from:
`https://ysprajapti.github.io/YashPrajapati.github.io/` 
to:
`https://ysprajapti.github.io/`

You **MUST** rename your repository on GitHub.

### Step 1: Rename Repository on GitHub
1.  Log in to your GitHub account.
2.  Go to your repository: [https://github.com/ysprajapti/YashPrajapati.github.io](https://github.com/ysprajapti/YashPrajapati.github.io)
3.  Click on the **Settings** tab (gear icon) at the top.
4.  In the **General** section, look for "Repository name".
5.  Change the name from `YashPrajapati.github.io` to:
    **`ysprajapti.github.io`**
    *(Make sure it is all lowercase and matches your username exactly!)*
6.  Click **Rename**.

### Step 2: Update Local Git Link
After you have renamed it on GitHub, run the following command in your terminal (Copy and Paste):

```powershell
git remote set-url origin https://github.com/ysprajapti/ysprajapti.github.io.git
```

### Step 3: Verify
1.  Wait about 2-5 minutes.
2.  Visit `https://ysprajapti.github.io/`.
3.  Your site should now be live at the correct, shorter URL!
-------------------------07/25/2026-----------------------------

## Change Log - July 25, 2026

### 1. Theme & Visual Design Overhaul
- **Default Light Theme (Yellow & White)**: Configured clean, crisp Yellow & White light theme as default on page load.
- **Dark Mode**: Configured high-contrast Dark Slate theme with glowing yellow and indigo accents.
- **Badge Font Contrast Fix**: Fixed text contrast on hero profile floating badges (`.floating-tech-badge`), ensuring bright white text in Dark Mode and crisp dark slate text in Light Mode.

### 2. Hero Section & Layout Adjustments
- **Profile Image Placement**: Positioned `img-2.png` on the right-hand side of the hero introduction with a rotating glowing gradient ring.
- **Floating Badges**: Configured `.NET Developer`, `Solution Architect`, and `5+ Yrs Exp` floating tags around the profile image.
- **Typing Animation Update**: Cleaned typing titles to cycle through:
  - `.NET Developer`
  - `Solution Architect`
  - `Full Stack Engineer`
  - `Backend Specialist`

### 3. Work Experience Section Modernization
- **Responsive Timeline Layout**: Redesigned experience section into a modern, card-based vertical timeline (`.experience-timeline`).
- **HKRP INNOVATION PVT LTD** (`Sep 2025 - Present`):
  - Added as current lead role.
  - Tech Badges: `.NET 8 Core`, `Web API`, `SCADA`, `MySQL`, `IIS`, `Self-Host`, `Console Application`, `Migration Framework to Core`, `Security Audit`.
  - Added key responsibilities: Code Security Audit, SCADA telemetry, Framework to Core migration, MySQL & IIS deployment.
- **AllupnextITSolution** (`Jul 2023 - Aug 2025`):
  - Updated timeline dates.
  - Retained Framework Migration, Self-Hosted Services, JWT Security Overhaul, and Bot Automation.
- **Transferred Code Security Audit**: Moved the static code security audit responsibility from AllupnextITSolution to HKRP INNOVATION PVT LTD.

### 4. Technical Skills Expansion
- Added **Apache Kafka**, **RabbitMQ**, **MQTT Protocol**, and **Object Explorer** to Technical Skills.
- Grouped skills into Specialized Engineering, Languages, Frameworks, Database & Messaging, and Architecture & Tools.

### 5. Featured Projects Updates
- **ERP System for Electronic Chip Manufacturing**: Added enterprise project for real-time chip production lifecycle tracking, sequential workflows, and bottleneck dashboards.
- **Document Management**: Renamed "Banking Document Management" to "Document Management" and removed all "bank" wording across the codebase.

### 6. SEO & Accessibility Optimization
- Added **JSON-LD Person Schema Markup** for Google Search rich snippets.
- Integrated Open Graph (`og:title`, `og:image`, `og:description`), Twitter Cards, and canonical tags.
- Verified semantic HTML5 structure (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`).
