# ClientPulse Manual QA Checklist

This checklist covers the deployed, browser-local frontend MVP. It does not authorize or test the separate HubSpot server foundation or any production integration.

## Test boundaries

- Use the public GitHub Pages demo or a local build.
- Use only the illustrative sample records. Do not enter real customer, confidential, or sensitive information.
- Test in a clean browser profile or clear this demo's local storage before the first pass.
- Record browser, version, viewport, date, and result for each section.
- Mark each item **Pass**, **Fail**, or **Not tested**. Add a concise note for every failure.

## 1. Initial load and layout

- [ ] Demo loads without a blank screen or uncaught browser-console errors.
- [ ] Dashboard header, summary metrics, customer portfolio, risk summary, and activity feed render.
- [ ] No horizontal page overflow at desktop, tablet, and mobile widths.
- [ ] Text, cards, controls, and navigation remain readable at 200% zoom.

## 2. Customer portfolio interactions

- [ ] Customer cards display the expected sample names, companies, statuses, and health scores.
- [ ] Search finds a customer by name.
- [ ] Search finds a customer by company.
- [ ] Search with no match displays a clear empty state.
- [ ] Health-status filters return only matching customers.
- [ ] Clearing filters restores the full portfolio.
- [ ] Changing a customer's status updates the visible status and related health-score/summary values consistently.
- [ ] Risk summary ordering matches the displayed health scores.
- [ ] Activity feed remains clearly identified as illustrative sample content.

## 3. Browser-local persistence

- [ ] A permitted sample-record status edit survives a page refresh in the same browser.
- [ ] A clean browser profile starts with the expected sample state.
- [ ] The UI does not imply that edits sync across users or devices.
- [ ] No real customer or confidential data is entered during testing.

## 4. Keyboard and assistive technology

- [ ] All interactive controls can be reached and operated using only the keyboard.
- [ ] Focus order follows the visual and logical reading order.
- [ ] Every focused control has a clearly visible focus indicator.
- [ ] Search and filter controls have accessible names.
- [ ] Health-score progress indicators expose a meaningful label and current value.
- [ ] Decorative indicators are not announced as meaningful content.
- [ ] Screen-reader output identifies headings, controls, status values, and empty states clearly.

## 5. Visual accessibility and responsive behavior

- [ ] Secondary text is readable against its rendered background.
- [ ] Status is communicated with text and not color alone.
- [ ] Focus indicators remain visible against surrounding surfaces.
- [ ] Layout is usable at narrow mobile, tablet, and desktop viewport sizes.
- [ ] No controls overlap, become clipped, or require unintended horizontal scrolling.

## 6. Browser and runtime checks

- [ ] No uncaught errors appear in the browser console during the test flow.
- [ ] No failed network request breaks the browser-local demo.
- [ ] Refreshing the page preserves the expected browser-local sample edits.
- [ ] The demo remains clearly separate from any live HubSpot connection or server-side service.

## Results

Record the following with the completed checklist:

- Date and tester:
- Browser and version:
- Viewport sizes:
- Sections passed:
- Failures and reproduction steps:
- Items not tested:
- Follow-up issue links:

**Completion rule:** Do not describe manual QA, accessibility verification, or cross-device validation as complete until a human has performed the relevant checks and recorded the results. Automated CI does not replace this checklist.
