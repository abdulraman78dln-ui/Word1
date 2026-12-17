import { DEFAULT_PAGE_SETTINGS, type PageSettings } from '../types/document';

export interface DocumentTemplate {
  id: string;
  name: string;
  category: 'Career' | 'Academic' | 'Business' | 'Formal';
  description: string;
  accentColor: string;
  pageSettings?: Partial<PageSettings>;
  content: string;
}

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'resume',
    name: 'Modern Resume',
    category: 'Career',
    description: 'Clean single-page professional resume with experience, skills, and education.',
    accentColor: '#2563EB',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, margins: 'moderate', showPageNumbers: false },
    content: `<h1>Aarav Sharma</h1>
<p>Senior Product Engineer &nbsp;|&nbsp; New Delhi, India &nbsp;|&nbsp; aarav.sharma@email.com &nbsp;|&nbsp; +91 98765 43210</p>
<h2>Professional Summary</h2>
<p>Full-stack software engineer with 6+ years of experience architecting scalable web platforms, design systems, and offline-first applications. Proven track record of improving Core Web Vitals and leading cross-functional product teams.</p>
<h2>Experience</h2>
<h3>Lead Frontend Architect — Horizon Systems</h3>
<p><em>2023 – Present</em></p>
<ul>
  <li>Led migration of core enterprise workspace to React 19 and TypeScript, reducing bundle latency by 38%.</li>
  <li>Built an offline-first document engine with IndexedDB persistence and real-time export pipelines.</li>
</ul>
<h3>Software Engineer — Crest Digital</h3>
<p><em>2020 – 2023</em></p>
<ul>
  <li>Engineered accessible component libraries adhering to WCAG AA standards across 14 product modules.</li>
  <li>Automated document generation workflows serving 40,000+ monthly active business users.</li>
</ul>
<h2>Education</h2>
<p><strong>B.Tech in Computer Science &amp; Engineering</strong> — Delhi Technological University (2016 – 2020)</p>
<h2>Core Skills</h2>
<p>TypeScript, React, Node.js, Tailwind CSS, Document Architecture, Cloud Systems, Accessibility</p>`,
  },
  {
    id: 'cv',
    name: 'Academic & Executive CV',
    category: 'Career',
    description: 'Comprehensive curriculum vitae with publications, research grants, and appointments.',
    accentColor: '#4F46E5',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, headerText: 'Curriculum Vitae', showPageNumbers: true },
    content: `<h1>Dr. Maya Lin — Curriculum Vitae</h1>
<p>Department of Applied Computing &nbsp;|&nbsp; maya.lin@university.edu &nbsp;|&nbsp; ORCID: 0000-0002-1234-5678</p>
<h2>Academic Appointments</h2>
<table>
  <thead>
    <tr><th>Period</th><th>Position</th><th>Institution</th></tr>
  </thead>
  <tbody>
    <tr><td>2022 – Present</td><td>Associate Professor</td><td>National Institute of Technology</td></tr>
    <tr><td>2018 – 2022</td><td>Assistant Professor</td><td>Pacific Research University</td></tr>
  </tbody>
</table>
<h2>Education</h2>
<ul>
  <li><strong>Ph.D. in Human-Computer Interaction</strong>, Stanford University, 2018</li>
  <li><strong>M.S. in Computer Science</strong>, University of Toronto, 2014</li>
</ul>
<h2>Selected Peer-Reviewed Publications</h2>
<ol>
  <li>Lin, M., &amp; Patel, R. (2025). <em>Offline-Resilient Collaborative Document Models</em>. Journal of Interactive Systems, 18(2), 112–129.</li>
  <li>Lin, M. (2023). <em>Multilingual Voice Grammars for Rich-Text Authoring</em>. Proceedings of CHI, 404–418.</li>
</ol>
<h2>Grants &amp; Honors</h2>
<p>Principal Investigator, National Digital Literacy Grant ($240,000, 2024–2026).</p>`,
  },
  {
    id: 'formal-letter',
    name: 'Formal Letter',
    category: 'Formal',
    description: 'Standard structured formal correspondence ready for official communication.',
    accentColor: '#1E40AF',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, showPageNumbers: false },
    content: `<p><strong>[Your Full Name]</strong><br>[Your Street Address]<br>[City, State, Postal Code]<br>[Email Address] &nbsp;|&nbsp; [Phone Number]</p>
<p>[Date]</p>
<p><strong>[Recipient Name]</strong><br>[Recipient Title]<br>[Organization Name]<br>[Organization Address]</p>
<p><strong>Subject:</strong> [Clear Subject Line of Correspondence]</p>
<p>Dear [Recipient Name],</p>
<p>I am writing to formally address [state the purpose of your letter clearly and concisely]. Following our recent discussion regarding [topic or reference number], I would like to submit the relevant details for your review and consideration.</p>
<p>[Second paragraph providing supporting details, dates, documentation references, or specific requests.]</p>
<p>Please let me know if any additional documentation is required from my side. Thank you for your time and attention to this matter.</p>
<p>Sincerely,</p>
<p><strong>[Your Signature / Name]</strong></p>`,
  },
  {
    id: 'job-application',
    name: 'Job Application',
    category: 'Career',
    description: 'Persuasive cover letter tailored for job applications and hiring managers.',
    accentColor: '#2563EB',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, showPageNumbers: false },
    content: `<p><strong>[Your Name]</strong><br>[City, Country] &nbsp;|&nbsp; [Email] &nbsp;|&nbsp; [Phone] &nbsp;|&nbsp; [Portfolio / LinkedIn]</p>
<p>[Date]</p>
<p><strong>Hiring Manager</strong><br>[Company Name]<br>[Company Address]</p>
<p><strong>Re: Application for [Job Title]</strong></p>
<p>Dear Hiring Team,</p>
<p>I am excited to apply for the <strong>[Job Title]</strong> position at <strong>[Company Name]</strong>. With [X] years of hands-on experience in [Your Core Domain], I have consistently delivered measurable outcomes in [Key Skill 1] and [Key Skill 2].</p>
<p>In my recent role at [Previous Company], I spearheaded [specific project or achievement] which resulted in [quantifiable outcome, e.g., 30% faster delivery or improved customer retention]. I admire [Company Name]’s focus on [specific product or value] and would welcome the opportunity to contribute to your team.</p>
<p>Thank you for considering my application. I look forward to discussing how my background aligns with your goals.</p>
<p>Warm regards,<br><strong>[Your Name]</strong></p>`,
  },
  {
    id: 'school-application',
    name: 'School Application',
    category: 'Academic',
    description: 'Clear, respectful school leave, admission, or scholarship application format.',
    accentColor: '#7C3AED',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, showPageNumbers: false },
    content: `<p>To,<br><strong>The Principal</strong><br>[School Name]<br>[School Address]</p>
<p><strong>Date:</strong> [DD Month YYYY]</p>
<p><strong>Subject:</strong> Application for [Leave of Absence / Transfer Certificate / Admission]</p>
<p>Respected Sir/Madam,</p>
<p>With due respect, I am <strong>[Student Full Name]</strong>, a student of Class <strong>[Grade &amp; Section]</strong>, Roll Number <strong>[Roll No.]</strong> at your esteemed institution.</p>
<p>I am writing to kindly request [mention exact request, e.g., leave from Date to Date due to family commitment / medical recovery, or issuance of bonafide certificate]. I assure you that I will complete all pending coursework and assignments promptly upon return.</p>
<p>I shall be deeply grateful if you kindly approve my request.</p>
<p>Yours obediently,<br><strong>[Student Name]</strong><br>Class &amp; Section: [Grade]<br>Parent/Guardian Contact: [Phone Number]</p>`,
  },
  {
    id: 'college-assignment',
    name: 'College Assignment',
    category: 'Academic',
    description: 'Structured university assignment template with cover details, abstract, and citations.',
    accentColor: '#6D28D9',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, headerText: 'Course Assignment', showPageNumbers: true },
    content: `<p class="iw-doc-title" style="text-align: center;">[Assignment Title]</p>
<p class="iw-doc-subtitle" style="text-align: center;">Course Code: [CS-401] &nbsp;|&nbsp; Semester: [Fall 2026]</p>
<p style="text-align: center;"><strong>Submitted by:</strong> [Student Name] (ID: [University ID])<br><strong>Instructor:</strong> [Professor Name] &nbsp;|&nbsp; <strong>Date:</strong> [Submission Date]</p>
<h2>1. Introduction</h2>
<p>Provide background context on the topic, articulate the core thesis statement, and outline the objectives of this assignment.</p>
<h2>2. Methodology &amp; Analysis</h2>
<p>Present critical arguments, empirical observations, or theoretical frameworks supporting your thesis.</p>
<table>
  <thead>
    <tr><th>Parameter</th><th>Observation</th><th>Significance</th></tr>
  </thead>
  <tbody>
    <tr><td>Metric A</td><td>Baseline Value</td><td>Primary indicator</td></tr>
    <tr><td>Metric B</td><td>Evaluated Value</td><td>Comparative benchmark</td></tr>
  </tbody>
</table>
<h2>3. Conclusion</h2>
<p>Summarize the major findings and state final conclusions derived from the analysis.</p>
<h2>References</h2>
<p>1. Author, A. (2025). <em>Foundations of Modern Computing</em>. Academic Press.</p>`,
  },
  {
    id: 'project-report',
    name: 'Project Report',
    category: 'Business',
    description: 'Executive-ready project report with KPIs, milestones, risks, and recommendations.',
    accentColor: '#0F766E',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, headerText: 'Project Status Report', footerText: 'Confidential — Internal Review', showPageNumbers: true },
    content: `<h1>Quarterly Project Report</h1>
<p class="iw-doc-subtitle">Project Name: [Project Phoenix] &nbsp;|&nbsp; Reporting Period: [Q4 2026]</p>
<h2>1. Executive Overview</h2>
<p>This report summarizes the delivery progress, resource allocation, budget alignment, and upcoming deliverables for [Project Name]. Overall milestone completion stands at 85% ahead of the final rollout window.</p>
<h2>2. Milestone Tracker</h2>
<table>
  <thead>
    <tr><th>Milestone</th><th>Owner</th><th>Target Date</th><th>Status</th></tr>
  </thead>
  <tbody>
    <tr><td>Architecture Sign-Off</td><td>Engineering Lead</td><td>Oct 15, 2026</td><td>Completed</td></tr>
    <tr><td>Integration Testing</td><td>QA Team</td><td>Nov 20, 2026</td><td>In Progress</td></tr>
    <tr><td>Production Rollout</td><td>Operations</td><td>Dec 18, 2026</td><td>Scheduled</td></tr>
  </tbody>
</table>
<h2>3. Key Risks &amp; Mitigations</h2>
<ul>
  <li><strong>Dependency Latency:</strong> Mitigated by introducing offline caching and fallback queues.</li>
  <li><strong>User Onboarding:</strong> Interactive walkthrough templates prepared for release day.</li>
</ul>
<h2>4. Next Steps</h2>
<p>Finalize security sign-off and publish release notes to stakeholders by Friday.</p>`,
  },
  {
    id: 'business-letter',
    name: 'Business Letter',
    category: 'Business',
    description: 'Corporate letterhead format for vendor proposals, partnerships, and client updates.',
    accentColor: '#1D4ED8',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, showPageNumbers: false },
    content: `<h2>[COMPANY NAME]</h2>
<p>[Street Address, Suite 400] &nbsp;|&nbsp; [City, Country] &nbsp;|&nbsp; [www.company.com]</p>
<p>[Date]</p>
<p><strong>[Client / Partner Name]</strong><br>[Title], [Client Company]<br>[Client Address]</p>
<p><strong>Subject:</strong> Proposal for Strategic Collaboration — [2027 Fiscal Year]</p>
<p>Dear [Client Name],</p>
<p>Thank you for the productive meeting earlier this week. As discussed, we are pleased to outline our proposed scope of services and delivery timeline to support [Client Company]’s upcoming initiatives.</p>
<ul>
  <li><strong>Phase 1:</strong> Discovery &amp; technical audit (Weeks 1–2)</li>
  <li><strong>Phase 2:</strong> Core implementation &amp; validation (Weeks 3–6)</li>
  <li><strong>Phase 3:</strong> Training, handover, and ongoing SLA support</li>
</ul>
<p>We look forward to partnering closely with your leadership team. Please reach out with any questions or revisions.</p>
<p>Best regards,<br><strong>[Your Name]</strong><br>[Your Title], [Company Name]</p>`,
  },
  {
    id: 'invoice',
    name: 'Professional Invoice',
    category: 'Business',
    description: 'Itemized billing invoice with client details, line items, taxes, and payment terms.',
    accentColor: '#2563EB',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, showPageNumbers: false },
    content: `<h1>INVOICE</h1>
<p><strong>Invoice #:</strong> INV-2026-0142 &nbsp;|&nbsp; <strong>Issue Date:</strong> Dec 16, 2026 &nbsp;|&nbsp; <strong>Due Date:</strong> Dec 31, 2026</p>
<table>
  <thead>
    <tr><th>From</th><th>Bill To</th></tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Idrishis Studio</strong><br>42 Innovation Way<br>billing@idrishis.studio</td>
      <td><strong>[Client Organization]</strong><br>[Client Street Address]<br>[client@company.com]</td>
    </tr>
  </tbody>
</table>
<h2>Itemized Services</h2>
<table>
  <thead>
    <tr><th>Description</th><th>Qty / Hrs</th><th>Unit Rate</th><th>Total</th></tr>
  </thead>
  <tbody>
    <tr><td>UI/UX Architecture &amp; Design System</td><td>20 hrs</td><td>$95.00</td><td>$1,900.00</td></tr>
    <tr><td>Full-Stack Feature Implementation</td><td>35 hrs</td><td>$110.00</td><td>$3,850.00</td></tr>
    <tr><td>QA Verification &amp; Deployment</td><td>8 hrs</td><td>$85.00</td><td>$680.00</td></tr>
  </tbody>
</table>
<p style="text-align: right;"><strong>Subtotal:</strong> $6,430.00<br><strong>Tax (0%):</strong> $0.00<br><strong>Total Due:</strong> <strong>$6,430.00</strong></p>
<p><strong>Payment Terms:</strong> Please remit payment within 15 days via bank transfer citing Invoice #INV-2026-0142.</p>`,
  },
  {
    id: 'meeting-notes',
    name: 'Meeting Notes',
    category: 'Business',
    description: 'Action-oriented meeting minutes with attendees, decisions, and assigned owners.',
    accentColor: '#3B82F6',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, headerText: 'Meeting Minutes', showPageNumbers: true },
    content: `<h1>Weekly Product Sync — Meeting Notes</h1>
<p><strong>Date:</strong> [December 16, 2026] &nbsp;|&nbsp; <strong>Time:</strong> 10:00 AM – 10:45 AM &nbsp;|&nbsp; <strong>Location:</strong> Conference Room B / Remote</p>
<p><strong>Attendees:</strong> [Facilitator Name], [Design Lead], [Engineering Lead], [PM]</p>
<h2>Agenda &amp; Discussion Summary</h2>
<ul>
  <li>Reviewed user feedback from recent offline editor beta testing.</li>
  <li>Confirmed typography presets and page margin defaults for A4 &amp; Letter documents.</li>
</ul>
<h2>Key Decisions</h2>
<ol>
  <li>Prioritize voice command stability across English, Hindi, and Hinglish grammars.</li>
  <li>Ship template library with 12 ready-to-edit document starters.</li>
</ol>
<h2>Action Items</h2>
<table>
  <thead>
    <tr><th>Action Item</th><th>Owner</th><th>Due Date</th></tr>
  </thead>
  <tbody>
    <tr><td>Finalize print stylesheet pagination checks</td><td>Frontend Team</td><td>Dec 19, 2026</td></tr>
    <tr><td>Publish PWA installation guide</td><td>Product Docs</td><td>Dec 21, 2026</td></tr>
  </tbody>
</table>`,
  },
  {
    id: 'certificate',
    name: 'Certificate of Achievement',
    category: 'Formal',
    description: 'Framed landscape certificate layout ideal for awards, completions, and recognitions.',
    accentColor: '#6D28D9',
    pageSettings: {
      ...DEFAULT_PAGE_SETTINGS,
      orientation: 'landscape',
      pageBorder: 'double',
      pageBackground: '#FFFDF7',
      showPageNumbers: false,
    },
    content: `<p style="text-align: center;">&nbsp;</p>
<p style="text-align: center; letter-spacing: 0.12em;"><strong>IDRISHIS INSTITUTE OF EXCELLENCE</strong></p>
<h1 style="text-align: center;">Certificate of Achievement</h1>
<p style="text-align: center;"><em>This certificate is proudly presented to</em></p>
<p class="iw-doc-title" style="text-align: center; color: #1d4ed8;">[Recipient Full Name]</p>
<p style="text-align: center;">in recognition of outstanding dedication, mastery, and successful completion of</p>
<h2 style="text-align: center;">[Program / Workshop / Award Title]</h2>
<p style="text-align: center;">Awarded on this <strong>[16th day of December, 2026]</strong></p>
<p>&nbsp;</p>
<table>
  <tbody>
    <tr>
      <td style="text-align: center;"><strong>_______________________</strong><br>Program Director</td>
      <td style="text-align: center;"><strong>_______________________</strong><br>Authorized Signatory</td>
    </tr>
  </tbody>
</table>`,
  },
  {
    id: 'research-paper',
    name: 'Research Paper',
    category: 'Academic',
    description: 'Two-column ready or structured academic manuscript with abstract, methodology, and bibliography.',
    accentColor: '#1E293B',
    pageSettings: { ...DEFAULT_PAGE_SETTINGS, headerText: 'Research Manuscript', showPageNumbers: true },
    content: `<h1 style="text-align: center;">Offline-First Architecture for Browser-Based Word Processors</h1>
<p style="text-align: center;"><strong>[Author One]</strong><sup>1</sup>, <strong>[Author Two]</strong><sup>2</sup><br><em><sup>1</sup>Department of Computer Science, <sup>2</sup>Systems Research Lab</em></p>
<h2>Abstract</h2>
<p>Modern knowledge workers increasingly rely on browser-based editors across heterogeneous hardware. This paper examines deterministic local-first document persistence using IndexedDB, bidirectional OpenXML serialization, and multimodal voice command grammars that maintain editing continuity without constant network connectivity.</p>
<p><strong>Keywords:</strong> Rich-Text Editing, Progressive Web Apps, IndexedDB, Voice Interfaces, Document Portability</p>
<h2>1. Introduction</h2>
<p>Desktop word processors historically offered deterministic pagination and offline resilience, whereas early web editors sacrificed format compatibility for cloud convenience. Bridging this gap requires structured document trees paired with client-side binary exporters.</p>
<h2>2. System Architecture</h2>
<p>The document model combines a schema-validated ProseMirror tree with an asynchronous persistence pipeline. Changes are debounced into durable local storage while preserving undo/redo history stacks.</p>
<h2>3. Evaluation &amp; Results</h2>
<p>Empirical benchmarks demonstrate sub-15ms keystroke latency across multi-page A4 manuscripts exceeding 10,000 words on both desktop and mobile browsers.</p>
<h2>4. Conclusion &amp; Future Work</h2>
<p>Combining Progressive Web App installation with browser-native Speech Recognition enables accessible, portable authoring anywhere.</p>`,
  },
];
