import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), "utf8");

test("Chemainus gravel blog quote CTAs preselect gravel, not driveway grading", () => {
  const source = read("src/content/blog/gravel-driveway-preparation-chemainus.md");
  assert.match(source, /\/quote\?service=gravel#quote/);
  assert.equal(source.includes("service=driveway"), false);
});

test("Chemainus guide distinguishes the quote form from the photo option", () => {
  const guide = read("src/content/blog/gravel-driveway-preparation-chemainus.md");
  const formLinks = [...guide.matchAll(/\[([^\]]+)\]\(\/quote\?service=gravel#quote\)/g)];
  assert.ok(formLinks.length > 0);
  for (const [, label] of formLinks) {
    assert.doesNotMatch(label, /photos?|^\//i);
  }
  assert.match(guide, /\[quote page\]\(\/quote\?service=gravel\).*Text photos for a quote/);
});

test("Chemainus gravel location page heading stays conservative", () => {
  const source = read("src/pages/services/[serviceSlug]/[locationSlug].astro");
  assert.match(source, /isChemainusGravel/);
  assert.match(source, /Gravel Driveway Preparation Near Chemainus/);
  assert.equal(source.includes("Gravel Driveway Preparation in Chemainus"), false);
  assert.match(source, /<h1 class="section-title">\{pageHeading\}<\/h1>/);
});

test("search-opportunity titles stay specific without overpromising scope", () => {
  const source = read("src/pages/services/[serviceSlug]/[locationSlug].astro");
  assert.match(source, /Pressure & Power Washing in Victoria, BC/);
  assert.match(source, /Access Road & Driveway Grading in Cobble Hill/);
  assert.match(source, /confirm project fit and whether equipment needs affect the quote/);
  assert.match(source, /Gravel Driveway Preparation Near Chemainus/);
});

test("high-impression pages have distinct roles and descriptive internal links", () => {
  const faq = read("src/pages/driveway-faq.astro");
  const gravelGuide = read("src/content/blog/gravel-driveway-preparation-chemainus.md");
  const locationPage = read("src/pages/services/[serviceSlug]/[locationSlug].astro");

  assert.match(faq, /Driveway Grading FAQ: Puddles, Ruts & Gravel/);
  assert.match(faq, /residential driveway grading page/);
  assert.match(gravelGuide, /Gravel Driveway Preparation Near Chemainus: Repair or Refresh\?/);
  assert.match(gravelGuide, /Driveway grading near Chemainus/);
  assert.match(locationPage, /Pressure washing and power washing in Victoria/);
});

test("Chemainus gravel FAQ is conditional, not an absolute yes", () => {
  const source = read("src/pages/services/[serviceSlug]/[locationSlug].astro");
  assert.match(source, /Can you take on gravel driveway projects in Chemainus\?/);
  assert.match(source, /we may be able to/);
  assert.equal(source.includes("Do you offer gravel driveways in Chemainus?"), false);
});

test("Chemainus remains a candidate service area, not verified", () => {
  const facts = JSON.parse(read("growth/service-areas.json"));
  const chemainus = facts.areas.find((area) => area.id === "area.chemainus");
  assert.equal(chemainus.status, "candidate");
  assert.equal(chemainus.verifiedAt, null);
});

test("driveway location pages do not inject weekly booking FAQs", () => {
  const source = read("src/pages/services/[serviceSlug]/[locationSlug].astro");
  assert.match(source, /if \(!isDrivewayService\) \{/);
  assert.match(source, /How often should I book/);
  const bookingBlock = source.slice(
    source.indexOf("if (!isDrivewayService)"),
    source.indexOf("if (service.slug === \"gravel-driveway-installation\")"),
  );
  assert.doesNotMatch(bookingBlock, /weekly, bi-weekly, or seasonal schedule/);
  assert.match(bookingBlock, /preferred timing/);
});

test("quote form applies service query params on the static quote page", () => {
  const source = read("src/components/QuoteForm.astro");
  assert.match(source, /allowedQuoteServices/);
  assert.match(source, /params\.get\("service"\)/);
  assert.match(source, /serviceSelect\.value = serviceParam/);
});

test("quote feedback is not driven by query parameters", () => {
  const source = read("src/components/QuoteForm.astro");
  // The old contract selected success/error panels from ?submitted=1 /
  // ?error=1, which let any hand-typed URL fabricate a success state and a
  // lead conversion (S92-6 Part 1). S55-6A replaces it: the handler
  // redirects to a server-rendered result page keyed by an unguessable
  // reference, and the form carries a stable submission_id for retry
  // reconciliation.
  assert.equal(source.includes('id="quote-success"'), false);
  assert.equal(source.includes('id="quote-error"'), false);
  assert.equal(source.includes('feedbackParams.get("submitted")'), false);
  assert.equal(source.includes('name="submission_id"'), true);
  assert.equal(source.includes('id="quote-unconfirmed"'), true);
});

test("quote conversions require a server-verified delivered result", () => {
  const source = read("src/components/QuoteForm.astro");
  assert.match(source, /format=json/);
  assert.match(source, /result\.conversionEligible/);
  assert.match(source, /sendLeadSuccess\(ref\)/);
});

test("gravel driveway service still has no verified project evidence records", () => {
  const projectsDir = path.join(root, "growth/projects");
  const files = fs.readdirSync(projectsDir).filter((name) => name.endsWith(".json"));
  assert.deepEqual(files, []);
});

test("quote form routes optional photos to the published SMS number", () => {
  const component = read("src/components/QuoteForm.astro");
  const form = component.match(/<form\b[\s\S]*?<\/form>/)?.[0] || "";
  const submit = form.indexOf('type="submit"');
  const photos = form.indexOf('href={business.smsHref}');
  assert.ok(submit >= 0 && photos > submit, "keep the form submit action before the SMS link");
  assert.match(form, /!showInfoBox\s*&&[\s\S]*?href=\{business\.smsHref\}/);
  assert.match(form, /Photos are optional/);
  assert.match(form, /with your name and area/);
  assert.match(form, /<a\s[^>]*href=\{business\.smsHref\}[^>]*>\s*Text photos to \{business\.phone\}\s*<\/a>/);
  assert.match(form, /data-ga-label="quote_form_text_photos"/);
  assert.doesNotMatch(component, /form with your town, photos/i);
  const business = read("src/data/business.ts");
  const tel = business.match(/phoneTel:\s*"([+][0-9]+)"/)?.[1];
  const display = business.match(/phone:\s*"([^"]+)"/)?.[1];
  const sms = business.match(/smsHref:\s*"([^"]+)"/)?.[1];
  assert.ok(tel && display);
  assert.equal(sms, "sms:" + tel);
  assert.equal("+1" + display.replace(/\D/g, ""), tel);
});
