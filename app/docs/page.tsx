import Link from "next/link";
import type { Metadata } from "next";
import DotFieldBg from "@/components/DotFieldBg";

export const metadata: Metadata = {
  title: "Documentation & Setup Guide",
  description:
    "Complete guide for Studio Happens Sign: using the app, connecting your account, self-hosting setup, environment variables, and troubleshooting common errors.",
  alternates: { canonical: "https://sign.studiohappens.tech/docs" },
  openGraph: {
    title: "Documentation & Setup Guide | Studio Happens Sign",
    description:
      "Everything you need to use Studio Happens Sign, set it up for your team, or run your own copy. Covers guest mode, account setup, self-hosting, and troubleshooting.",
    url: "https://sign.studiohappens.tech/docs",
    type: "website",
  },
};

const techArticleSchema = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  "@id": "https://sign.studiohappens.tech/docs#article",
  headline: "Studio Happens Sign: Documentation & Setup Guide",
  description:
    "Complete guide for using Studio Happens Sign, connecting Supabase, self-hosting on Render, and fixing common errors.",
  url: "https://sign.studiohappens.tech/docs",
  author: {
    "@type": "Organization",
    name: "Studio Happens",
    url: "https://studiohappens.tech",
  },
  publisher: { "@id": "https://sign.studiohappens.tech/#organization" },
  isPartOf: { "@id": "https://sign.studiohappens.tech/#website" },
  articleSection: [
    "Using Studio Happens Sign",
    "Account settings",
    "Self-hosting",
    "Troubleshooting",
  ],
};

const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "@id": "https://sign.studiohappens.tech/docs#self-hosting",
  name: "How to self-host Open Sign",
  description:
    "Step-by-step guide for deploying your own copy of Open Sign, the self-hosted single-tenant e-signature app, on Render or any Node host with one Supabase project.",
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Fork the GitHub repository",
      text: "Fork https://github.com/Niranjan-M-T/open-sign and clone it locally.",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Set up Supabase",
      text: "Create one Supabase project, run db/schema.sql in the SQL editor, and create a private storage bucket named documents.",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Generate your admin password hash",
      text: "Run npm run hash-password -- \"your-password\" and save the output as ADMIN_PASSWORD_HASH.",
    },
    {
      "@type": "HowToStep",
      position: 4,
      name: "Set environment variables",
      text: "Copy .env.example to .env.local and fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_PASSWORD_HASH, and AUTH_SECRET.",
    },
    {
      "@type": "HowToStep",
      position: 5,
      name: "Deploy",
      text: "Push to Render (the repo includes a render.yaml blueprint) or any host that runs npm run build and npm start, and add the environment variables in the dashboard.",
    },
    {
      "@type": "HowToStep",
      position: 6,
      name: "Optionally add email notifications",
      text: "Get a free Resend API key and set RESEND_API_KEY to email the signed PDF automatically when a client signs.",
    },
    {
      "@type": "HowToStep",
      position: 7,
      name: "Optionally set up retention cleanup",
      text: "Set DOCUMENT_RETENTION_DAYS and CLEANUP_SECRET, then use a free cron service to call /api/cleanup?secret=VALUE daily.",
    },
  ],
};

const troubleshootingSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": "https://sign.studiohappens.tech/docs#troubleshooting",
  mainEntity: [
    {
      "@type": "Question",
      name: "Why does the upload show 'Bucket not found'?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "On Studio Happens hosting this usually means the platform's shared Supabase had a temporary outage; try again in a minute. Self-hosting Open Sign, it means SUPABASE_URL is wrong or the documents bucket has not been created yet.",
      },
    },
    {
      "@type": "Question",
      name: "Why does the admin dashboard show 'Connect your database first'?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Your account is in bring-your-own mode and no Supabase connection has been saved yet. Go to Settings, paste your Supabase project URL and service-role key, and save. You can also switch to Studio Happens hosting from the same page.",
      },
    },
    {
      "@type": "Question",
      name: "Why are email notifications not arriving after a client signs?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Email needs a Resend API key. Add one in Settings, then confirm the document has at least one address in its Notify field and that your From address domain is verified in Resend.",
      },
    },
    {
      "@type": "Question",
      name: "Why does the signing link show a 404 or document not found?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Documents are deleted 30 days after upload, so an old link stops working on its own. If the document should still exist, check that the full URL was copied. The signing token at the end must be complete.",
      },
    },
    {
      "@type": "Question",
      name: "Why does a document upload fail with what looks like a CORS error?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "The browser uploads the PDF straight to Supabase storage. If a reverse proxy in front of it (nginx, a load balancer) rejects the request for an unrelated reason, such as a file size limit, its error page often has no CORS header, and the browser reports it as a CORS block instead of showing the real cause. Test the same upload URL directly with curl to see the actual status code.",
      },
    },
  ],
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://sign.studiohappens.tech",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Documentation",
      item: "https://sign.studiohappens.tech/docs",
    },
  ],
};

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="font-display text-2xl tracking-tight text-white sm:text-3xl">{title}</h2>
      <div className="mt-6 space-y-8">{children}</div>
    </section>
  );
}

function SubSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div id={id} className="scroll-mt-20">
      <h3 className="font-semibold text-lg text-white">{title}</h3>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-white/70">{children}</div>
    </div>
  );
}

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black/40 px-5 py-4 text-xs leading-relaxed text-white/80">
      <code>{children}</code>
    </pre>
  );
}

function InlineCode({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-accent">
      {children}
    </code>
  );
}

function Callout({ type, children }: { type: "info" | "warn" | "danger"; children: React.ReactNode }) {
  const styles = {
    info: "border-accent/30 bg-accent/5 text-white/80",
    warn: "border-yellow-500/30 bg-yellow-500/5 text-white/80",
    danger: "border-red-500/30 bg-red-500/5 text-white/80",
  };
  const labels = { info: "Note", warn: "Important", danger: "Warning" };
  const labelColors = { info: "text-accent", warn: "text-yellow-400", danger: "text-red-400" };
  return (
    <div className={`rounded-xl border px-5 py-4 text-sm ${styles[type]}`}>
      <span className={`font-semibold ${labelColors[type]}`}>{labels[type]}: </span>
      {children}
    </div>
  );
}

function TroubleshootItem({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-4 backdrop-blur-sm open:bg-white/[0.05]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">
        {q}
        <span className="shrink-0 text-white/40 transition group-open:rotate-45">+</span>
      </summary>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-white/70">{children}</div>
    </details>
  );
}

const navItems = [
  { href: "#using-sign", label: "Using the app" },
  { href: "#guest-mode", label: "Guest mode" },
  { href: "#create-account", label: "Create an account" },
  { href: "#upload", label: "Upload a document" },
  { href: "#fields", label: "Signature fields" },
  { href: "#send", label: "Send & sign" },
  { href: "#settings", label: "Settings" },
  { href: "#email-notifications", label: "Email notifications" },
  { href: "#agency-signature", label: "Agency signature" },
  { href: "#byo-supabase", label: "Bring your own Supabase" },
  { href: "#self-hosting", label: "Self-hosting" },
  { href: "#sh-step-1", label: "Step 1: Fork the repo" },
  { href: "#sh-step-2", label: "Step 2: Supabase setup" },
  { href: "#sh-step-3", label: "Step 3: Admin password" },
  { href: "#sh-step-4", label: "Step 4: Env vars" },
  { href: "#sh-step-5", label: "Step 5: Deploy" },
  { href: "#sh-step-6", label: "Step 6: Email (optional)" },
  { href: "#sh-step-7", label: "Step 7: Cleanup (optional)" },
  { href: "#troubleshooting", label: "Troubleshooting" },
];

export default function DocsPage() {
  return (
    <div className="relative min-h-screen bg-ink text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(techArticleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(troubleshootingSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <DotFieldBg />

      <div className="relative z-10">
        {/* Nav */}
        <nav className="border-b border-white/10 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-5 sm:py-4">
            <Link href="/" className="flex items-center gap-2">
              <span className="font-display text-base tracking-tight sm:text-xl whitespace-nowrap">STUDIO HAPPENS</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent sm:text-xs sm:tracking-[0.25em]">Sign</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link href="/admin/login" className="hidden sm:block text-sm font-semibold text-white/60 hover:text-white">
                Sign in
              </Link>
              <Link
                href="/admin/signup"
                className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white transition hover:bg-accent-deep glow-accent sm:px-4"
              >
                <span className="sm:hidden">Sign up</span>
                <span className="hidden sm:inline">Create free account</span>
              </Link>
            </div>
          </div>
        </nav>

        {/* Hero */}
        <section className="border-b border-white/10 bg-white/[0.02]">
          <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-accent">Docs</p>
            <h1 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl lg:text-5xl">
              Documentation
            </h1>
            <p className="mt-4 max-w-2xl text-base text-white/60 sm:text-lg">
              Everything you need to use Studio Happens Sign, set it up for your team, or run your own copy.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#using-sign" className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10">
                Using the app
              </a>
              <a href="#settings" className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10">
                Settings
              </a>
              <a href="#self-hosting" className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10">
                Self-hosting
              </a>
              <a href="#troubleshooting" className="rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10">
                Troubleshooting
              </a>
            </div>
          </div>
        </section>

        {/* Body: sidebar + content */}
        <div className="mx-auto max-w-6xl px-5 py-12 lg:flex lg:gap-16">

          {/* Sidebar TOC */}
          <aside className="hidden lg:block">
            <div className="sticky top-8 w-56 shrink-0">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/30">On this page</p>
              <nav className="space-y-0.5">
                {navItems.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className={`block rounded-lg py-1.5 text-sm transition hover:text-white ${
                      item.href.startsWith("#sh-") || item.href === "#guest-mode" || item.href === "#create-account" || item.href === "#upload" || item.href === "#fields" || item.href === "#send" || item.href === "#email-notifications" || item.href === "#agency-signature" || item.href === "#byo-supabase"
                        ? "pl-5 text-white/40"
                        : "pl-2 font-semibold text-white/60"
                    }`}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          {/* Main content */}
          <main className="min-w-0 flex-1 space-y-16">

            {/* ── Using the app ── */}
            <Section id="using-sign" title="Using Studio Happens Sign">

              <SubSection id="guest-mode" title="Guest mode (no account needed)">
                <p>
                  You don&apos;t need an account to send a document. Go to the{" "}
                  <Link href="/guest" className="text-accent hover:underline">guest page</Link>,
                  upload a PDF, place signature fields, and share the link. The whole thing takes about 90 seconds.
                </p>
                <p>
                  Guest documents are stored for 30 days. After that, both the original and the signed copy are deleted automatically. Download your copy before the window closes.
                </p>
                <Callout type="info">
                  Guest mode is good for one-off documents. If you send documents regularly, create a free account to get a dashboard with document history, email notifications, and a reusable agency signature.
                </Callout>
              </SubSection>

              <SubSection id="create-account" title="Creating an account">
                <p>
                  Go to{" "}
                  <Link href="/admin/signup" className="text-accent hover:underline">/admin/signup</Link>{" "}
                  and enter your email and a password. You&apos;ll get a 6-digit verification code by email. Enter it to confirm your address and you&apos;re in.
                </p>
                <p>
                  After sign-up, the app asks you to connect storage before you can upload documents. You have two options:
                </p>
                <ul className="ml-4 list-disc space-y-1">
                  <li>Use Studio Happens hosting (if enabled by the platform admin)</li>
                  <li>
                    Connect your own Supabase project, see{" "}
                    <a href="#byo-supabase" className="text-accent hover:underline">Bring your own Supabase</a>
                  </li>
                </ul>
              </SubSection>

              <SubSection id="upload" title="Uploading a document">
                <p>
                  From the dashboard, click "Upload document" and select a PDF. The file uploads to storage and the editor opens automatically.
                </p>
                <p>
                  Flat PDFs (scanned or printed) work best. PDFs with interactive form fields may not render correctly in the signing page.
                </p>
                <Callout type="info">
                  Each account has a 250 MB storage cap across all documents. Documents auto-delete at 30 days, so space clears on its own. You can also delete documents early from the dashboard.
                </Callout>
              </SubSection>

              <SubSection id="fields" title="Placing signature fields">
                <p>
                  In the editor, click anywhere on the PDF page to drop a field. You can place four types:
                </p>
                <ul className="ml-4 list-disc space-y-1.5">
                  <li>
                    <span className="font-medium text-white">Signature:</span> a drawn signature box your client fills in
                  </li>
                  <li>
                    <span className="font-medium text-white">Name:</span> a text field the signer types their name into
                  </li>
                  <li>
                    <span className="font-medium text-white">Date:</span> filled in automatically with the date the document is signed
                  </li>
                  <li>
                    <span className="font-medium text-white">Agency signature:</span> your saved agency signature, stamped in automatically at signing time with no extra step
                  </li>
                </ul>
                <p>Drag fields to reposition them. Click a field and press the delete icon to remove it.</p>
                <p>You can place fields across multiple pages. The editor shows all pages of the PDF.</p>
              </SubSection>

              <SubSection id="send" title="Sending the link and after signing">
                <p>
                  Click "Send" to generate a signing link. Copy it and send it to your client by email, WhatsApp, or however you prefer. There&apos;s nothing else to set up. The link works right away.
                </p>
                <p>
                  When the client opens the link, they see the PDF with all fields highlighted. They draw their signature with a mouse or finger, fill any name or date fields, and hit Submit.
                </p>
                <p>
                  After submitting, the signed PDF is available for download on the same page. If you&apos;ve configured email notifications, the signed PDF is also emailed to you automatically.
                </p>
                <p>
                  The document status in your dashboard changes from "sent" to "signed" once the client submits.
                </p>
              </SubSection>
            </Section>

            <div className="border-t border-white/10" />

            {/* ── Settings ── */}
            <Section id="settings" title="Settings">

              <SubSection id="email-notifications" title="Email notifications">
                <p>
                  By default, the app doesn&apos;t send any emails when a client signs. To turn this on, you need a Resend API key.
                </p>
                <ol className="ml-4 list-decimal space-y-1.5">
                  <li>
                    Create a free account at{" "}
                    <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      resend.com
                    </a>
                  </li>
                  <li>Go to API Keys and create a key with send permissions</li>
                  <li>In the app, go to Settings and paste the key under "Email notifications"</li>
                  <li>Optionally set a custom "From" address (requires a verified domain in Resend)</li>
                  <li>Optionally set an "Always CC" address to copy every signed PDF to a fixed inbox</li>
                </ol>
                <Callout type="info">
                  If you don&apos;t verify a custom domain in Resend, emails come from the Resend sandbox address. This works for testing, but some mail clients may flag it. To send from your own domain, verify it in the Resend dashboard first.
                </Callout>
              </SubSection>

              <SubSection id="agency-signature" title="Agency signature">
                <p>
                  In Settings, you can draw a signature that represents your agency or company. Use the drawing pad to sign, then click Save.
                </p>
                <p>
                  Once saved, add an "Agency signature" field to any document. When the client signs, your agency signature stamps into that field at the same time. You don&apos;t need to sign separately after the client.
                </p>
                <p>
                  The downloaded PDF contains both the client&apos;s signature and your agency signature.
                </p>
              </SubSection>

              <SubSection id="byo-supabase" title="Bring your own Supabase (BYO mode)">
                <p>
                  By default on Studio Happens hosting, documents go into a shared storage instance. If you&apos;d rather keep documents in your own Supabase project, you can connect it from Settings.
                </p>
                <ol className="ml-4 list-decimal space-y-1.5">
                  <li>
                    Create a Supabase project at{" "}
                    <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      supabase.com
                    </a>{" "}
                    (the free tier is enough)
                  </li>
                  <li>
                    In the Supabase SQL editor, run the contents of{" "}
                    <a
                      href="https://github.com/Niranjan-M-T/open-sign/blob/master/db/schema.sql"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent hover:underline"
                    >
                      db/schema.sql
                    </a>
                  </li>
                  <li>
                    In Storage, create a private bucket named <InlineCode>documents</InlineCode>
                  </li>
                  <li>
                    Go to Project Settings &rarr; API and copy the Project URL and service-role key
                  </li>
                  <li>In the app, go to Settings &rarr; Supabase connection and paste both</li>
                </ol>
                <p>
                  Your documents will now go into your own bucket. The service-role key is encrypted with AES-256-GCM before being stored, and is never returned to the browser.
                </p>
                <Callout type="warn">
                  The service-role key grants full admin access to your Supabase project. Use a dedicated project for documents, not the same one that holds your other app data.
                </Callout>
              </SubSection>
            </Section>

            <div className="border-t border-white/10" />

            {/* ── Self-hosting ── */}
            <Section id="self-hosting" title="Self-hosting">
              <p className="text-sm leading-relaxed text-white/70">
                Studio Happens Sign itself is a multi-tenant platform, but if you want to run your own copy, use{" "}
                <a
                  href="https://github.com/Niranjan-M-T/open-sign"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline"
                >
                  Open Sign
                </a>
                , the single-tenant version built for exactly this. One admin, one Supabase project, no multi-account
                complexity. It&apos;s MIT-licensed and runs on any Node.js host. The guide below uses Render, since
                the repo ships a ready-made Render blueprint, but Vercel, Railway, and Fly.io all work with minor
                changes.
              </p>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-sm text-white/70">
                <p className="font-semibold text-white">What you need</p>
                <ul className="mt-3 ml-4 list-disc space-y-1">
                  <li>A GitHub account, to fork the repo</li>
                  <li>One Supabase project (the free tier is enough)</li>
                  <li>A hosting platform (Render&apos;s free tier works)</li>
                  <li>Optionally, a Resend account if you want the signed PDF emailed automatically</li>
                </ul>
              </div>

              <SubSection id="sh-step-1" title="Step 1: Fork the repository">
                <p>
                  Fork{" "}
                  <a
                    href="https://github.com/Niranjan-M-T/open-sign"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline"
                  >
                    github.com/Niranjan-M-T/open-sign
                  </a>{" "}
                  and clone it locally.
                </p>
                <CodeBlock>{`git clone https://github.com/<your-username>/open-sign.git
cd open-sign
npm install`}</CodeBlock>
              </SubSection>

              <SubSection id="sh-step-2" title="Step 2: Set up Supabase">
                <p>
                  Open Sign uses one Supabase project for everything: the documents table and the PDF files in
                  storage.
                </p>
                <ol className="ml-4 list-decimal space-y-1.5">
                  <li>
                    Create a project at{" "}
                    <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      supabase.com
                    </a>
                  </li>
                  <li>
                    In the SQL editor, run{" "}
                    <a
                      href="https://github.com/Niranjan-M-T/open-sign/blob/master/db/schema.sql"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent hover:underline"
                    >
                      db/schema.sql
                    </a>
                  </li>
                  <li>
                    In Storage, create a private bucket named <InlineCode>documents</InlineCode>. Set its file size
                    limit to 25 MB and restrict the allowed MIME type to <InlineCode>application/pdf</InlineCode>,
                    so a stolen upload link can&apos;t be used to flood your storage with arbitrary files.
                  </li>
                  <li>Go to Project Settings &rarr; API and note the Project URL and the service-role key</li>
                </ol>
              </SubSection>

              <SubSection id="sh-step-3" title="Step 3: Generate your admin password">
                <p>
                  Open Sign has a single administrator, protected by a password hash, not a database of user
                  accounts.
                </p>
                <CodeBlock>{`npm run hash-password -- "your-password"`}</CodeBlock>
                <p>
                  This prints a bcrypt hash. Save it as <InlineCode>ADMIN_PASSWORD_HASH</InlineCode> in the next
                  step. The plain password itself never gets stored anywhere.
                </p>
              </SubSection>

              <SubSection id="sh-step-4" title="Step 4: Environment variables">
                <p>
                  Copy <InlineCode>.env.example</InlineCode> to <InlineCode>.env.local</InlineCode> for local
                  development. On Render, add the same values in the Environment tab of your web service.
                </p>
                <CodeBlock>{`# ── Supabase (your single project) ─────────────────────────
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
SUPABASE_BUCKET=documents

# ── Admin auth ──────────────────────────────────────────────
ADMIN_PASSWORD_HASH=      # from Step 3
# Random secret used to sign the admin session cookie. Generate with:
#   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
AUTH_SECRET=

# ── Email (optional) ───────────────────────────────────────
RESEND_API_KEY=
RESEND_FROM=Open Sign <onboarding@resend.dev>
NOTIFY_ALWAYS_CC=

# ── Retention cleanup (optional) ───────────────────────────
DOCUMENT_RETENTION_DAYS=
CLEANUP_SECRET=

# ── App ─────────────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=https://your-app.onrender.com
NEXT_PUBLIC_APP_NAME=Open Sign`}</CodeBlock>
                <Callout type="info">
                  Only <InlineCode>SUPABASE_URL</InlineCode>, <InlineCode>SUPABASE_SERVICE_ROLE_KEY</InlineCode>,{" "}
                  <InlineCode>ADMIN_PASSWORD_HASH</InlineCode>, and <InlineCode>AUTH_SECRET</InlineCode> are
                  required. Everything else has a sensible default or is safe to leave blank.
                </Callout>
              </SubSection>

              <SubSection id="sh-step-5" title="Step 5: Deploy">
                <p>The repo includes a <InlineCode>render.yaml</InlineCode> blueprint, so on Render this is quick:</p>
                <ol className="ml-4 list-decimal space-y-1.5">
                  <li>
                    Go to{" "}
                    <a href="https://render.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      render.com
                    </a>{" "}
                    and create a new Blueprint from your fork
                  </li>
                  <li>Fill in the environment variables from Step 4 in the dashboard</li>
                  <li>Deploy</li>
                </ol>
                <p>
                  On any other Node host, the build command is <InlineCode>npm install && npm run build</InlineCode>{" "}
                  and the start command is <InlineCode>npm start</InlineCode>.
                </p>
                <p>
                  Once it&apos;s live, open <InlineCode>/admin/login</InlineCode> on your new URL and sign in with
                  the password you hashed in Step 3.
                </p>
                <Callout type="info">
                  Render&apos;s free tier spins down after 15 minutes of inactivity, and the next request takes 30
                  to 60 seconds to wake it back up. Fine for testing, worth a paid instance (or a host that doesn&apos;t
                  sleep) once clients depend on it.
                </Callout>
              </SubSection>

              <SubSection id="sh-step-6" title="Step 6: Email notifications (optional)">
                <p>
                  Set <InlineCode>RESEND_API_KEY</InlineCode> to have the signed PDF emailed automatically the
                  moment a client signs.
                </p>
                <ol className="ml-4 list-decimal space-y-1.5">
                  <li>
                    Create a free account at{" "}
                    <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      resend.com
                    </a>{" "}
                    (3,000 emails a month, no cost)
                  </li>
                  <li>Create an API key with send permissions and set it as <InlineCode>RESEND_API_KEY</InlineCode></li>
                  <li>
                    Optionally verify your own domain in Resend and set <InlineCode>RESEND_FROM</InlineCode>; without
                    that, mail goes out from Resend&apos;s sandbox address, which works but some inboxes flag it
                  </li>
                </ol>
              </SubSection>

              <SubSection id="sh-step-7" title="Step 7: Retention cleanup (optional)">
                <p>
                  Left unset, Open Sign keeps every document forever. To auto-delete old ones, set{" "}
                  <InlineCode>DOCUMENT_RETENTION_DAYS</InlineCode> (say, 30) and{" "}
                  <InlineCode>CLEANUP_SECRET</InlineCode> to a random string, then call the cleanup endpoint on a
                  schedule.
                </p>
                <ol className="ml-4 list-decimal space-y-1.5">
                  <li>
                    Create a free account at{" "}
                    <a href="https://cron-job.org" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      cron-job.org
                    </a>
                  </li>
                  <li>
                    Set up a daily job hitting:
                    <CodeBlock>{`https://your-app.onrender.com/api/cleanup?secret=your-cleanup-secret`}</CodeBlock>
                  </li>
                </ol>
              </SubSection>
            </Section>

            <div className="border-t border-white/10" />

            {/* ── Troubleshooting ── */}
            <Section id="troubleshooting" title="Troubleshooting">
              <p className="text-sm leading-relaxed text-white/70">
                Common errors and how to fix them. If your issue isn&apos;t listed here,{" "}
                <a href="mailto:studiohappens26@gmail.com" className="text-accent hover:underline">
                  email support
                </a>{" "}
                or{" "}
                <a
                  href="https://github.com/Niranjan-M-T/open-sign/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline"
                >
                  open a GitHub issue
                </a>
                .
              </p>

              <div className="space-y-3">

                <TroubleshootItem q='"Bucket not found" when uploading a document'>
                  <p className="font-medium text-white/90">On Studio Happens hosting:</p>
                  <p>
                    This is almost always a temporary outage on the shared instance. Wait a minute and try again. If
                    it keeps happening, let us know through the{" "}
                    <Link href="/contact" className="text-accent hover:underline">Contact page</Link>.
                  </p>
                  <p className="font-medium text-white/90 mt-3">Self-hosting Open Sign:</p>
                  <p>
                    Check that <InlineCode>SUPABASE_URL</InlineCode> in your environment points at the right project
                    and uses <InlineCode>https://</InlineCode>. Then open that Supabase project &rarr; Storage and
                    confirm a private bucket named <InlineCode>documents</InlineCode> exists (or whatever you set{" "}
                    <InlineCode>SUPABASE_BUCKET</InlineCode> to). If it&apos;s missing, create it and try again.
                  </p>
                  <p className="mt-2">
                    Supabase also returns this exact message when the service-role key doesn&apos;t match the
                    project&apos;s JWT secret, not just when the bucket is genuinely missing. Copy{" "}
                    <InlineCode>SUPABASE_SERVICE_ROLE_KEY</InlineCode> again from Project Settings &rarr; API if the
                    bucket is confirmed to exist.
                  </p>
                </TroubleshootItem>

                <TroubleshootItem q='Upload fails with what looks like a CORS error ("No Access-Control-Allow-Origin")'>
                  <p>
                    The browser uploads the PDF directly to Supabase storage using a signed URL, so this request
                    never touches your own server. If something in front of Supabase, a reverse proxy, load
                    balancer, or CDN, rejects the request for an unrelated reason, its error page usually carries no
                    CORS header. The browser can&apos;t read the real status code, so it reports the generic CORS
                    message instead of telling you what actually happened.
                  </p>
                  <p className="mt-2">
                    The most common real cause on a self-hosted VPS is a request body size limit. nginx defaults to
                    about 1 MB, so any real PDF gets rejected with a <InlineCode>413</InlineCode> before it reaches
                    Supabase, and that 413 page has no CORS header. Test directly with curl to see the real status:
                  </p>
                  <CodeBlock>{`# Small body: reaches Supabase (expect 400, not a network error)
curl -i -X PUT --data "test" "<your-signed-upload-url>"

# ~2MB body: if this returns 413, your proxy is capping the body size
head -c 2000000 /dev/zero | curl -i -X PUT --data-binary @- "<your-signed-upload-url>"`}</CodeBlock>
                  <p className="mt-2">
                    If you see <InlineCode>413</InlineCode>, raise the limit in your nginx config and reload:
                  </p>
                  <CodeBlock>{`# inside the http { } block of nginx.conf
client_max_body_size 50m;`}</CodeBlock>
                  <CodeBlock>{`sudo nginx -t && sudo systemctl reload nginx`}</CodeBlock>
                  <Callout type="warn">
                    Editing the config file alone doesn&apos;t apply it. nginx keeps serving the old limit until you
                    reload.
                  </Callout>
                </TroubleshootItem>

                <TroubleshootItem q='"Connect your database first" on the dashboard'>
                  <p>
                    Your account is in bring-your-own mode with no Supabase connection saved yet. Go to Settings and
                    either paste a Supabase project URL and service-role key, or switch to Studio Happens hosting
                    from the same page.
                  </p>
                  <p className="mt-2">
                    Saving runs a test query first, so a bad key gets rejected immediately instead of failing later
                    on your first upload.
                  </p>
                </TroubleshootItem>

                <TroubleshootItem q="Email notifications not arriving after a client signs">
                  <p>Work through these in order:</p>
                  <ol className="ml-4 list-decimal space-y-1.5 mt-2">
                    <li>Go to Settings and confirm the Resend key shows as connected</li>
                    <li>Open the document and check it has at least one address in the Notify field</li>
                    <li>In your Resend dashboard, check Emails for failed sends and the reason given</li>
                    <li>
                      If you set a custom From address, confirm that domain is verified under Resend &rarr;
                      Domains; unverified domains fail quietly in some setups
                    </li>
                  </ol>
                </TroubleshootItem>

                <TroubleshootItem q='Signing link shows 404 or "document not found"'>
                  <p>
                    Either the document was deleted, by you or by the 30-day auto-cleanup, and can&apos;t be
                    recovered, or the link got cut off somewhere in copying and the signing token at the end isn&apos;t
                    complete. Copy the full URL again from the dashboard to rule out the second one.
                  </p>
                </TroubleshootItem>

                <TroubleshootItem q="Guest mode fails on upload">
                  <p>
                    Guest mode writes into a separate bucket from regular accounts. If that bucket doesn&apos;t
                    exist yet, create a private bucket named <InlineCode>guest-documents</InlineCode> in the control
                    Supabase project, confirm <InlineCode>GUEST_STORAGE_BUCKET=guest-documents</InlineCode> is set,
                    and redeploy.
                  </p>
                </TroubleshootItem>

                <TroubleshootItem q="Storage usage shows 0 MB even after uploading">
                  <p>
                    The usage meter reads the <InlineCode>file_size_bytes</InlineCode> column on the{" "}
                    <InlineCode>documents</InlineCode> table. An older database that predates this column reports
                    everything as zero. Run this once in the Supabase SQL editor:
                  </p>
                  <CodeBlock>{`alter table documents
  add column if not exists file_size_bytes bigint not null default 0;`}</CodeBlock>
                  <p className="mt-2">It&apos;s a no-op if the column is already there.</p>
                </TroubleshootItem>

                <TroubleshootItem q="Supabase project is paused">
                  <p>
                    Supabase&apos;s free tier pauses a project after a week with no database activity, and every API
                    call fails until you restore it. Open the project dashboard and click Restore project; it&apos;s
                    back within a minute or two. Hitting it with at least one request a week (a health check is
                    enough) keeps it awake, or move to a paid plan if that's a hassle.
                  </p>
                </TroubleshootItem>

                <TroubleshootItem q="Password reset email not arriving">
                  <p>Password resets go through Supabase Auth, which sends mail through your Resend key.</p>
                  <ol className="ml-4 list-decimal space-y-1.5 mt-2">
                    <li>Confirm <InlineCode>RESEND_API_KEY</InlineCode> is set at the platform level, not just per account</li>
                    <li>In Supabase &rarr; Authentication &rarr; SMTP settings, confirm Resend is wired up as the provider</li>
                    <li>Check spam, then check Resend &rarr; Emails for a failed send with a reason attached</li>
                  </ol>
                </TroubleshootItem>

                <TroubleshootItem q='Build fails with "Cannot find module" or a TypeScript error'>
                  <p>Run the type check locally to see the real error instead of a build-log summary:</p>
                  <CodeBlock>{`npx tsc --noEmit`}</CodeBlock>
                  <p className="mt-2">
                    If it points at a missing environment variable, check that every variable in{" "}
                    <InlineCode>.env.example</InlineCode> is also set in <InlineCode>.env.local</InlineCode>.
                  </p>
                </TroubleshootItem>

              </div>
            </Section>

            {/* Still need help */}
            <div className="rounded-2xl border border-accent/30 bg-accent/5 p-8 text-center">
              <h2 className="font-display text-2xl tracking-tight">Still stuck?</h2>
              <p className="mt-3 text-white/60">
                Open a GitHub issue with the exact error message and the steps you took. That makes it much faster to track down.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <a
                  href="mailto:studiohappens26@gmail.com"
                  className="rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent-deep glow-accent"
                >
                  Email support
                </a>
                <a
                  href="https://github.com/Niranjan-M-T/open-sign/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold transition hover:bg-white/10"
                >
                  Open a GitHub issue
                </a>
              </div>
            </div>

          </main>
        </div>

        {/* Footer */}
        <footer className="border-t border-white/10 bg-black/20 backdrop-blur-sm">
          <div className="mx-auto max-w-6xl px-5 py-8">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div>
                <span className="font-display text-sm tracking-tight">STUDIO HAPPENS SIGN</span>
                <p className="mt-0.5 text-xs text-white/40">Free document signing. Open source.</p>
              </div>
              <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-white/50 sm:justify-end">
                <Link href="/" className="hover:text-white">Home</Link>
                <Link href="/faq" className="hover:text-white">FAQ</Link>
                <Link href="/contact" className="hover:text-white">Contact</Link>
                <Link href="/guest" className="hover:text-white">Sign a document</Link>
                <Link href="/admin/signup" className="hover:text-white">Create account</Link>
                <a
                  href="https://github.com/Niranjan-M-T/open-sign"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  GitHub
                </a>
              </div>
            </div>
            <p className="mt-6 text-center text-xs text-white/30">
              Designed and built by{" "}
              <a
                href="https://studiohappens.tech"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white/60"
              >
                Studio Happens
              </a>
              , a creative and marketing agency.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
